import type { AudioBuffer, AudioContext, OfflineAudioContext } from 'react-native-audio-api';
import type { Beat, MixSettings, TakeSync, TuneLevel } from '../../types/audio';
import { detectPhrases, measureFrames, type Phrase, type VocalFrames } from './analysis';
import {
  engineerCurves,
  makeImpulse,
  normalizeGain,
  peakOf,
  softClipCurve,
  vocalSoundFor,
  type EngineerCurves,
  type VocalSound,
} from './engineer';
import {
  classifyDelivery,
  estimateKey,
  keyFit,
  scaleOfKey,
  trackPitch,
  tuneCurve,
  TUNE_LEVELS,
  type PitchTrack,
} from './pitch';
import {
  bakeEngineered,
  bakeTuned,
  bufferFrom,
  buildSongGraph,
  renderSong,
  type NewOffline,
  type SongHandle,
  type SongInput,
} from './songGraph';
import {
  bedPlan,
  duckCurve,
  placeVoice,
  planSynced,
  planTiming,
  resumePoint,
  voiceEntrySec,
  type TimingPlan,
} from './timing';

/**
 * One take, heard on any beat. This owns the audio context, the prepared voice
 * and the beat cache, and everything the Swipe does goes through it. It imports
 * nothing native directly, so its logic runs against a stand-in engine in tests.
 */

export interface SessionApi {
  AudioContext: new () => AudioContext;
  OfflineAudioContext: new (options: { numberOfChannels: number; length: number; sampleRate: number }) => OfflineAudioContext;
}

export interface SessionDeps {
  api: SessionApi;
  /** Where a bundled asset lives, for when the engine can't open it directly. */
  assetUri?: (id: number) => Promise<string | null>;
  /** Told how long each step took. */
  onTiming?: (label: string, ms: number) => void;
}

export interface SessionTake {
  id: string;
  uri: string;
  /** Set when this take was sung over a particular beat. */
  sync?: TakeSync;
}

export interface VocalSettings {
  /** Snap phrases to the beat. */
  lock: boolean;
  /** The Engineer's chain and the genre's sound. Off is the raw voice. */
  engineer: boolean;
  tune: TuneLevel;
  /** Move the beat into the voice's key. */
  keyMatch: boolean;
  mix: Partial<MixSettings> | null;
}

export interface TakeAnalysis {
  durationSec: number;
  phraseCount: number;
  floorDb: number;
  levelDb: number;
  sung: boolean;
  stableRatio: number;
  pitchedFrames: number;
  keyStrength: number;
  scalePc: number;
  tuneLagSec: number;
}

export const DEFAULT_SETTINGS: VocalSettings = {
  lock: true,
  engineer: true,
  tune: 'off',
  keyMatch: true,
  mix: null,
};

type StageListener = (label: string) => void;

/** What "Engineer off" compares against: a dry vocal straight on the beat. */
const PLAIN_SOUND: VocalSound = {
  label: 'None',
  duckDb: 0,
  vocalGain: 1,
  beatGain: 0.6,
  reverbSend: 0,
  reverbSec: 0.2,
  reverbDamping: 0.5,
  echoBeats: 1,
  echoSend: 0,
  echoFeedback: 0,
  doubleDb: null,
};

const START_LEAD_SEC = 0.06;
/** Each decoded beat is around 8 MB. */
const MAX_CACHED_BEATS = 6;
/** Longest a run-through bed plays. Comfortably past the end of the longest take. */
const BED_SEC = 130;
/** Peak-finding only sets a level, so it can skip samples. */
const LEVEL_STRIDE = 4;

interface LoadedBeat {
  beat: Beat;
  buffer: AudioBuffer;
  usedAt: number;
}

interface PreparedVoice {
  data: Float32Array;
  gain: number;
}

interface Playing {
  handle: SongHandle;
  plan: TimingPlan;
  startAt: number;
  fromSec: number;
  beatId: string;
  settings: VocalSettings;
}

function noop() {}

/** Let the screen paint between long steps: all of this runs on the JS thread. */
function breathe(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 16));
}

export class VocalSession {
  private readonly ctx: AudioContext;
  private readonly newOffline: NewOffline;
  private readonly clipCurve = softClipCurve();
  private readonly beats = new Map<string, LoadedBeat>();
  private readonly loading = new Map<string, Promise<LoadedBeat>>();
  private readonly rooms = new Map<string, AudioBuffer>();
  private readonly tuneBakes = new Map<string, Promise<void>>();
  private readonly voices = new Map<string, PreparedVoice>();

  private take: SessionTake | null = null;
  private preparing: { id: string; run: Promise<void> } | null = null;
  private prepareToken = 0;
  private takeBuffer: AudioBuffer | null = null;
  private frames: VocalFrames | null = null;
  private curves: EngineerCurves | null = null;
  private track: PitchTrack | null = null;
  private phrases: Phrase[] = [];
  private facts: TakeAnalysis | null = null;
  private voiceScalePc = 0;
  private sung = false;
  private playing: Playing | null = null;
  private swapToken = 0;
  private clock = 0;
  /** One array and one engine buffer, rewritten on every swipe. A song is tens of MB. */
  private placed: Float32Array | null = null;
  private placedBuffer: AudioBuffer | null = null;

  constructor(private readonly deps: SessionDeps) {
    const { api } = deps;
    this.ctx = new api.AudioContext();
    this.newOffline = (numberOfChannels, length, sampleRate) =>
      new api.OfflineAudioContext({ numberOfChannels, length, sampleRate });
  }

  get sampleRate(): number {
    return this.ctx.sampleRate;
  }

  get analysis(): TakeAnalysis | null {
    return this.facts;
  }

  /** The take these results belong to. */
  get preparedTakeId(): string | null {
    return this.facts ? (this.take?.id ?? null) : null;
  }

  private async step<T>(label: string, onStage: StageListener, run: () => T | Promise<T>): Promise<T> {
    onStage(label);
    await breathe();
    const started = Date.now();
    const result = await run();
    this.deps.onTiming?.(label, Math.round(Date.now() - started));
    return result;
  }

  private async decode(input: number | string): Promise<AudioBuffer> {
    try {
      return await this.ctx.decodeAudioData(input);
    } catch (err) {
      if (typeof input === 'number' && this.deps.assetUri) {
        const uri = await this.deps.assetUri(input);
        if (uri) return await this.ctx.decodeAudioData(uri);
      }
      throw err;
    }
  }

  /** Listen to a take and clean it up. Asking again for the same take does nothing. */
  prepare(take: SessionTake, onStage: StageListener = noop): Promise<void> {
    if (this.preparing?.id === take.id) return this.preparing.run;
    if (this.preparedTakeId === take.id) return Promise.resolve();
    const run = this.runPrepare(take, onStage).finally(() => {
      if (this.preparing?.run === run) this.preparing = null;
    });
    this.preparing = { id: take.id, run };
    return run;
  }

  private async runPrepare(take: SessionTake, onStage: StageListener): Promise<void> {
    const token = ++this.prepareToken;
    const replaced = () => token !== this.prepareToken;
    this.stop();
    this.take = take;
    this.facts = null;
    this.voices.clear();
    this.tuneBakes.clear();

    const rate = this.ctx.sampleRate;
    // A release build reads a path with no file:// as a bundled asset.
    const uri = take.uri.startsWith('file://') ? take.uri : `file://${take.uri}`;
    const buffer = await this.step('Opening your take', onStage, () => this.decode(uri));
    if (replaced()) return;
    const samples = buffer.getChannelData(0);
    this.takeBuffer = buffer;

    const frames = await this.step('Measuring your levels', onStage, () => measureFrames(samples, rate));
    const found = await this.step('Finding your phrases', onStage, () => detectPhrases(frames));
    if (replaced()) return;
    this.frames = frames;
    this.phrases = found.phrases;

    const track = await this.step('Listening for the notes', onStage, () => trackPitch(samples, rate, this.phrases));
    if (replaced()) return;
    const delivery = classifyDelivery(track);
    const key = estimateKey(track);
    this.track = track;
    this.sung = delivery.sung;
    this.voiceScalePc = key.scalePc;

    const curves = await this.step('Planning the mix', onStage, () => engineerCurves(frames, this.phrases));
    this.curves = curves;

    this.voices.set('raw', { data: samples, gain: normalizeGain(peakOf(samples, LEVEL_STRIDE)) });

    const engineered = await this.step('Cleaning up your voice', onStage, () =>
      bakeEngineered(this.newOffline, buffer, curves)
    );
    if (replaced()) return;
    const engineeredData = engineered.getChannelData(0);
    this.voices.set('engineered', { data: engineeredData, gain: normalizeGain(peakOf(engineeredData, LEVEL_STRIDE)) });

    this.facts = {
      durationSec: buffer.duration,
      phraseCount: this.phrases.length,
      floorDb: found.floorDb,
      levelDb: found.levelDb,
      sung: delivery.sung,
      stableRatio: delivery.stableRatio,
      pitchedFrames: delivery.pitchedFrames,
      keyStrength: key.strength,
      scalePc: key.scalePc,
      tuneLagSec: 0,
    };
  }

  /** Bake a tuning level, once. Until it's ready the untuned voice keeps playing. */
  ensureTune(level: TuneLevel, onStage: StageListener = noop): Promise<void> {
    if (level === 'off') return Promise.resolve();
    const existing = this.tuneBakes.get(level);
    if (existing) return existing;
    const run = this.bakeTune(level, onStage).catch((err) => {
      this.tuneBakes.delete(level);
      throw err;
    });
    this.tuneBakes.set(level, run);
    return run;
  }

  private async bakeTune(level: Exclude<TuneLevel, 'off'>, onStage: StageListener): Promise<void> {
    const { takeBuffer, track, curves } = this;
    if (!takeBuffer || !track || !curves) throw new Error('The take has not been prepared.');
    const token = this.prepareToken;
    const { strength, retuneSec } = TUNE_LEVELS[level];
    const curve = tuneCurve(track, this.voiceScalePc, strength, retuneSec);
    const result = await this.step('Tuning your notes', onStage, () =>
      bakeTuned(this.newOffline, takeBuffer, curve, track.hopSec)
    );
    if (token !== this.prepareToken) return;
    const tunedData = result.tuned.getChannelData(0);
    this.voices.set(`raw:${level}`, { data: tunedData, gain: normalizeGain(peakOf(tunedData, LEVEL_STRIDE)) });
    if (this.facts) this.facts.tuneLagSec = result.lagSec;

    const both = await this.step('Cleaning up the tuned take', onStage, () =>
      bakeEngineered(this.newOffline, result.tuned, curves)
    );
    if (token !== this.prepareToken) return;
    const bothData = both.getChannelData(0);
    this.voices.set(`engineered:${level}`, { data: bothData, gain: normalizeGain(peakOf(bothData, LEVEL_STRIDE)) });
  }

  /** Open a beat, once. Old ones fall out, but never the one that's playing. */
  loadBeat(beat: Beat): Promise<LoadedBeat> {
    const ready = this.beats.get(beat.id);
    if (ready) {
      ready.usedAt = ++this.clock;
      return Promise.resolve(ready);
    }
    const inFlight = this.loading.get(beat.id);
    if (inFlight) return inFlight;
    if (beat.asset == null) return Promise.reject(new Error(`${beat.title} has no audio file.`));
    const run = this.decode(beat.asset)
      .then((buffer) => {
        const entry: LoadedBeat = { beat, buffer, usedAt: ++this.clock };
        this.beats.set(beat.id, entry);
        this.evictBeats();
        return entry;
      })
      .finally(() => this.loading.delete(beat.id));
    this.loading.set(beat.id, run);
    return run;
  }

  private evictBeats() {
    while (this.beats.size > MAX_CACHED_BEATS) {
      let oldest: LoadedBeat | null = null;
      for (const entry of this.beats.values()) {
        if (entry.beat.id === this.playing?.beatId) continue;
        if (!oldest || entry.usedAt < oldest.usedAt) oldest = entry;
      }
      if (!oldest) return;
      this.beats.delete(oldest.beat.id);
    }
  }

  private room(sound: VocalSound): AudioBuffer | null {
    if (sound.reverbSend <= 0) return null;
    const existing = this.rooms.get(sound.label);
    if (existing) return existing;
    const rate = this.ctx.sampleRate;
    const room = bufferFrom(this.ctx, makeImpulse(rate, sound.reverbSec, sound.reverbDamping), rate);
    this.rooms.set(sound.label, room);
    return room;
  }

  /** A take sung over this very beat keeps the rate it was sung at. */
  private fitFor(beat: Beat, settings: VocalSettings): { rate: number; semitones: number } {
    const sync = this.take?.sync;
    if (sync?.beatId === beat.id) {
      return { rate: sync.beatRate, semitones: Math.round(12 * Math.log2(sync.beatRate)) };
    }
    const scalePc = scaleOfKey(beat.musicalKey);
    if (!settings.keyMatch || !this.sung || scalePc === null) return { rate: 1, semitones: 0 };
    return keyFit(this.voiceScalePc, scalePc);
  }

  private planFor(entry: LoadedBeat, settings: VocalSettings): TimingPlan {
    const { rate } = this.fitFor(entry.beat, settings);
    const beatSec = 60 / (entry.beat.bpm * rate);
    const sync = this.take?.sync;
    if (sync?.beatId === entry.beat.id) {
      return planSynced(this.phrases, { beatSec, leadSec: sync.leadSec });
    }
    return planTiming(this.phrases, { beatSec, lock: settings.lock });
  }

  private voiceFor(settings: VocalSettings): PreparedVoice {
    const chain = settings.engineer ? 'engineered' : 'raw';
    const tuned = settings.tune === 'off' ? undefined : this.voices.get(`${chain}:${settings.tune}`);
    const chosen = tuned ?? this.voices.get(chain);
    if (!chosen) throw new Error('The take has not been prepared.');
    return chosen;
  }

  /** Lay the voice out for this plan, into the one buffer kept for that. */
  private placedVoice(voice: PreparedVoice, plan: TimingPlan): AudioBuffer {
    const rate = this.ctx.sampleRate;
    const needed = Math.ceil(plan.songSec * rate);
    if (!this.placed || !this.placedBuffer || this.placed.length < needed) {
      this.placed = new Float32Array(needed);
      this.placedBuffer = this.ctx.createBuffer(1, needed, rate);
    }
    placeVoice(voice.data, rate, plan, this.placed);
    this.placedBuffer.copyToChannel(this.placed, 0);
    return this.placedBuffer;
  }

  private songInput(entry: LoadedBeat, settings: VocalSettings, plan: TimingPlan): SongInput {
    const sound = settings.engineer ? vocalSoundFor(entry.beat.genre) : PLAIN_SOUND;
    const voice = this.voiceFor(settings);
    return {
      voice: this.placedVoice(voice, plan),
      beat: entry.buffer,
      beatRate: this.fitFor(entry.beat, settings).rate,
      plan,
      sound,
      room: this.room(sound),
      clipCurve: this.clipCurve,
      duck: duckCurve(plan, sound.duckDb),
      voiceGain: voice.gain,
      mix: settings.engineer ? settings.mix : null,
    };
  }

  private startPlaying(entry: LoadedBeat, settings: VocalSettings, plan: TimingPlan, fromSec: number) {
    const input = this.songInput(entry, settings, plan);
    this.playing?.handle.stop();
    void this.ctx.resume();
    const startAt = this.ctx.currentTime + START_LEAD_SEC;
    const handle = buildSongGraph(this.ctx, input, startAt, fromSec);
    this.playing = { handle, plan, startAt, fromSec, beatId: entry.beat.id, settings };
  }

  /**
   * Put a beat on. If something is playing, the same phrase comes in on the new
   * beat. If not, it starts a bar before the voice. Only the latest call counts,
   * so a fast run of swipes settles on the last beat. Returns how long the change
   * took, or null if a newer one replaced it.
   */
  async swapTo(beat: Beat, settings: VocalSettings, fromSec?: number): Promise<number | null> {
    const token = ++this.swapToken;
    const started = Date.now();
    const entry = await this.loadBeat(beat);
    if (token !== this.swapToken) return null;
    const plan = this.planFor(entry, settings);
    const current = this.playing;
    const at =
      fromSec !== undefined
        ? fromSec
        : current
          ? resumePoint(current.plan, plan, this.positionSec())
          : voiceEntrySec(plan);
    this.startPlaying(entry, settings, plan, at);
    return Math.round(Date.now() - started);
  }

  /** Back to just before the voice, for looping the try-on. */
  restart() {
    const p = this.playing;
    if (!p) return;
    const entry = this.beats.get(p.beatId);
    if (entry) this.startPlaying(entry, p.settings, p.plan, voiceEntrySec(p.plan));
  }

  /** Sweep the knobs on whatever is playing. */
  setMix(mix: Partial<MixSettings>) {
    const p = this.playing;
    if (!p) return;
    p.settings = { ...p.settings, mix };
    p.handle.setMix(mix);
  }

  /**
   * The beat on its own, for singing over. Returns the wall-clock moment it
   * starts, so the take can be lined up against it afterwards.
   */
  startBed(entry: LoadedBeat, rate: number): number {
    this.swapToken++;
    const plan = bedPlan(60 / (entry.beat.bpm * rate), BED_SEC);
    const sound = PLAIN_SOUND;
    this.playing?.handle.stop();
    void this.ctx.resume();
    const startAt = this.ctx.currentTime + START_LEAD_SEC;
    const handle = buildSongGraph(
      this.ctx,
      {
        voice: null,
        beat: entry.buffer,
        beatRate: rate,
        plan,
        sound,
        room: null,
        clipCurve: this.clipCurve,
        duck: duckCurve(plan, 0),
        voiceGain: 1,
        mix: null,
      },
      startAt,
      0
    );
    this.playing = {
      handle,
      plan,
      startAt,
      fromSec: 0,
      beatId: entry.beat.id,
      settings: { ...DEFAULT_SETTINGS },
    };
    return Date.now() + START_LEAD_SEC * 1000;
  }

  stop() {
    this.swapToken++;
    this.playing?.handle.stop();
    this.playing = null;
  }

  isPlaying(): boolean {
    return this.playing !== null;
  }

  positionSec(): number {
    const p = this.playing;
    if (!p) return 0;
    return Math.max(0, this.ctx.currentTime - p.startAt + p.fromSec);
  }

  songSec(): number {
    return this.playing?.plan.songSec ?? 0;
  }

  /** What a beat will be moved to and how fast it will run, for the screen. */
  describeFit(beat: Beat, settings: VocalSettings): { bpm: number; semitones: number; rate: number } {
    const { rate, semitones } = this.fitFor(beat, settings);
    return { bpm: Math.round(beat.bpm * rate), semitones, rate };
  }

  /** The finished song, rendered faster than real time with the same graph as the preview. */
  async render(beat: Beat, settings: VocalSettings): Promise<{ song: AudioBuffer; plan: TimingPlan }> {
    this.stop();
    const entry = await this.loadBeat(beat);
    const plan = this.planFor(entry, settings);
    const song = await renderSong(this.newOffline, this.songInput(entry, settings, plan), this.ctx.sampleRate);
    return { song, plan };
  }

  dispose() {
    this.stop();
    try {
      void this.ctx.close();
    } catch {
      // Already closed.
    }
  }
}
