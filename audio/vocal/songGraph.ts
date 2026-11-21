import type { AudioBuffer, BaseAudioContext, OfflineAudioContext } from 'react-native-audio-api';
import type { MixSettings } from '../../types/audio';
import { findLag, measureFrames } from './analysis';
import { CLIP_PRE_GAIN, driveCurve, type EngineerCurves, type VocalSound } from './engineer';
import { mixLevels } from './mixMap';
import { DUCK_HOP_SEC, type TimingPlan } from './timing';

/**
 * The song as an audio graph. The same function builds it for live playback
 * and for the final render, so the preview and the file can't disagree.
 *
 *   beat ─► intro filter ─► duck ─┬─ clean ───────────┬─► level ───────────┐
 *                                 └─ drive ► saturate ┘                    │
 *   voice ─► level ─┬──────────────────────────────────────────────────────┤
 *                   ├─► room send ─► reverb ───────────────────────────────┤
 *                   ├─► echo send ─► delay ⇄ feedback ─────────────────────┤
 *                   └─► double L/R (quiet, panned) ────────────────────────┴─► out
 *   out ─► DJ filter ─► pre-gain ─► safety curve ─► speakers
 *
 * ENGINE TRAP: anything taking a Float32Array (curves, copyToChannel) reads the
 * array's WHOLE underlying buffer and ignores a subarray's start and length
 * (AudioParamHostObject.cpp, AudioBufferHostObject.cpp). Pass only arrays that
 * own their buffer, so `.slice()` a part, never `.subarray()`.
 */

export interface SongInput {
  /** The placed vocal, or null for the beat on its own. */
  voice: AudioBuffer | null;
  beat: AudioBuffer;
  /** Playback rate of the beat: how the key match moves it. */
  beatRate: number;
  plan: TimingPlan;
  sound: VocalSound;
  /** The reverb's room. Only needed when the sound has any reverb. */
  room: AudioBuffer | null;
  clipCurve: Float32Array;
  duck: Float32Array;
  /** Brings this voice buffer to its working level. */
  voiceGain: number;
  /** The player's knobs. Null plays the sound exactly as designed. */
  mix: Partial<MixSettings> | null;
}

export interface SongHandle {
  stop: (fadeSec?: number) => void;
  /** Sweep the knobs live while it plays. */
  setMix: (mix: Partial<MixSettings>) => void;
}

const FULL_OPEN_HZ = 18000;
const INTRO_START_HZ = 500;
const RESUME_FADE_SEC = 0.015;
const DOUBLE_LEFT_SEC = 0.019;
const DOUBLE_RIGHT_SEC = 0.027;
const DOUBLE_PAN = 0.7;
const KNOB_RAMP_SEC = 0.02;

const DRIVE_CURVE = driveCurve();

export function buildSongGraph(
  ctx: BaseAudioContext,
  input: SongInput,
  startAt: number,
  fromSec: number = 0
): SongHandle {
  const { plan, sound } = input;
  const levels = mixLevels(input.mix, sound);

  // Everything made here, so stopping can let all of it go. The echo's feedback
  // loop would otherwise hold itself in the engine's graph.
  const made: { disconnect: () => void }[] = [];
  const keep = <T extends { disconnect: () => void }>(node: T): T => {
    made.push(node);
    return node;
  };

  // ENGINE TRAP: a param's first ramp starts from its DEFAULT, not from a value
  // set with `.value`, so the first touch of a knob would jump (the filter to
  // 350 Hz). Anything a knob moves starts from an event instead.
  const hold = (param: { value: number; setValueAtTime: (v: number, t: number) => unknown }, value: number) => {
    param.value = value;
    param.setValueAtTime(value, startAt);
  };

  // Output: everything meets here, goes through the DJ filter, then the safety curve.
  const out = keep(ctx.createGain());
  const djFilter = keep(ctx.createBiquadFilter());
  djFilter.type = levels.filter.type;
  hold(djFilter.frequency, levels.filter.hz);
  hold(djFilter.Q, levels.filter.q);
  const preGain = keep(ctx.createGain());
  preGain.gain.value = CLIP_PRE_GAIN;
  const shaper = keep(ctx.createWaveShaper());
  shaper.curve = input.clipCurve;
  out.connect(djFilter);
  djFilter.connect(preGain);
  preGain.connect(shaper);
  shaper.connect(ctx.destination);

  // Beat.
  const beatSrc = ctx.createBufferSource();
  beatSrc.buffer = input.beat;
  beatSrc.loop = true;
  beatSrc.playbackRate.value = input.beatRate;
  const introFilter = keep(ctx.createBiquadFilter());
  introFilter.type = 'lowpass';
  introFilter.Q.value = 0.7;
  const duck = keep(ctx.createGain());
  const driveDry = keep(ctx.createGain());
  hold(driveDry.gain, levels.driveDry);
  const drivePre = keep(ctx.createGain());
  hold(drivePre.gain, levels.drivePre);
  const driveShaper = keep(ctx.createWaveShaper());
  driveShaper.curve = DRIVE_CURVE;
  const drivePost = keep(ctx.createGain());
  hold(drivePost.gain, levels.drivePost);
  const driveWet = keep(ctx.createGain());
  hold(driveWet.gain, levels.driveWet);
  const beatLevel = keep(ctx.createGain());
  hold(beatLevel.gain, levels.beat);
  beatSrc.connect(introFilter);
  introFilter.connect(duck);
  duck.connect(driveDry);
  driveDry.connect(beatLevel);
  duck.connect(drivePre);
  drivePre.connect(driveShaper);
  driveShaper.connect(drivePost);
  drivePost.connect(driveWet);
  driveWet.connect(beatLevel);
  beatLevel.connect(out);

  // Voice.
  const voiceSrc = input.voice ? ctx.createBufferSource() : null;
  const voiceLevel = keep(ctx.createGain());
  hold(voiceLevel.gain, levels.voice * input.voiceGain);
  if (voiceSrc && input.voice) {
    voiceSrc.buffer = input.voice;
    voiceSrc.connect(voiceLevel);
  }
  voiceLevel.connect(out);

  // Room.
  let reverbSend: ReturnType<BaseAudioContext['createGain']> | null = null;
  if (sound.reverbSend > 0 && input.room) {
    reverbSend = keep(ctx.createGain());
    hold(reverbSend.gain, levels.reverbSend);
    const convolver = keep(ctx.createConvolver());
    convolver.normalize = true;
    convolver.buffer = input.room;
    voiceLevel.connect(reverbSend);
    reverbSend.connect(convolver);
    convolver.connect(out);
  }

  // Echo, in time with the beat.
  let echoSend: ReturnType<BaseAudioContext['createGain']> | null = null;
  if (sound.echoSend > 0) {
    echoSend = keep(ctx.createGain());
    hold(echoSend.gain, levels.echoSend);
    const delay = keep(ctx.createDelay(2));
    delay.delayTime.value = Math.min(1.9, plan.beatSec * sound.echoBeats);
    const feedback = keep(ctx.createGain());
    feedback.gain.value = sound.echoFeedback;
    voiceLevel.connect(echoSend);
    echoSend.connect(delay);
    delay.connect(out);
    delay.connect(feedback);
    feedback.connect(delay);
  }

  // Two quiet copies, left and right, so one take sounds like a stack.
  if (sound.doubleDb !== null) {
    const level = Math.pow(10, sound.doubleDb / 20);
    const side = (delaySec: number, pan: number) => {
      const delay = keep(ctx.createDelay(0.1));
      delay.delayTime.value = delaySec;
      const panner = keep(ctx.createStereoPanner());
      panner.pan.value = pan;
      const gain = keep(ctx.createGain());
      gain.gain.value = level;
      voiceLevel.connect(delay);
      delay.connect(panner);
      panner.connect(gain);
      gain.connect(out);
    };
    side(DOUBLE_LEFT_SEC, -DOUBLE_PAN);
    side(DOUBLE_RIGHT_SEC, DOUBLE_PAN);
  }

  // The beat opens up over the intro, then the voice arrives over all of it.
  if (fromSec < plan.introSec) {
    const progress = plan.introSec > 0 ? fromSec / plan.introSec : 1;
    const startHz = INTRO_START_HZ * Math.pow(FULL_OPEN_HZ / INTRO_START_HZ, progress);
    introFilter.frequency.setValueAtTime(startHz, startAt);
    introFilter.frequency.exponentialRampToValueAtTime(FULL_OPEN_HZ, startAt + (plan.introSec - fromSec));
  } else {
    introFilter.frequency.value = FULL_OPEN_HZ;
  }

  // The beat leaning back under the voice, from where we start.
  const duckFrom = Math.floor(fromSec / DUCK_HOP_SEC);
  if (input.duck.length - duckFrom >= 2) {
    const curve = input.duck.slice(duckFrom);
    duck.gain.setValueCurveAtTime(curve, startAt, (curve.length - 1) * DUCK_HOP_SEC);
  }

  // A resume fades in, and the song fades out over its last bar.
  if (fromSec > 0) {
    out.gain.setValueAtTime(0, startAt);
    out.gain.linearRampToValueAtTime(1, startAt + RESUME_FADE_SEC);
  }
  const fadeAt = plan.songSec - plan.barSec;
  if (fromSec < fadeAt) {
    out.gain.setValueAtTime(1, startAt + (fadeAt - fromSec));
    out.gain.linearRampToValueAtTime(0, startAt + (plan.songSec - fromSec));
  }

  // The beat's own clock runs at its rate, so a move in song time is a bigger or smaller move in the file.
  const beatOffset = (fromSec * input.beatRate) % input.beat.duration;
  beatSrc.start(startAt, beatOffset);
  if (voiceSrc && input.voice && fromSec < input.voice.duration) voiceSrc.start(startAt, fromSec);

  const ramp = (param: { setTargetAtTime: (v: number, t: number, tc: number) => unknown }, value: number) => {
    try {
      param.setTargetAtTime(value, ctx.currentTime, KNOB_RAMP_SEC);
    } catch {
      // A knob that misses one update catches the next.
    }
  };

  let stopped = false;
  return {
    setMix(mix) {
      if (stopped) return;
      const next = mixLevels(mix, sound);
      ramp(voiceLevel.gain, next.voice * input.voiceGain);
      ramp(beatLevel.gain, next.beat);
      if (reverbSend) ramp(reverbSend.gain, next.reverbSend);
      if (echoSend) ramp(echoSend.gain, next.echoSend);
      ramp(driveDry.gain, next.driveDry);
      ramp(driveWet.gain, next.driveWet);
      ramp(drivePre.gain, next.drivePre);
      ramp(drivePost.gain, next.drivePost);
      djFilter.type = next.filter.type;
      ramp(djFilter.frequency, next.filter.hz);
      ramp(djFilter.Q, next.filter.q);
    },
    stop(fadeSec = 0.03) {
      if (stopped) return;
      stopped = true;
      try {
        const now = ctx.currentTime;
        out.gain.cancelScheduledValues(now);
        out.gain.setValueAtTime(out.gain.value, now);
        out.gain.linearRampToValueAtTime(0, now + fadeSec);
      } catch {
        // The fade is a nicety; the sources still stop below.
      }
      setTimeout(() => {
        for (const src of [beatSrc, voiceSrc]) {
          if (!src) continue;
          try {
            src.stop();
          } catch {
            // A source that never started, or already ended.
          }
          try {
            src.disconnect();
            // Each source holds its own full copy of its audio until this. Without
            // it, every swipe holds on to tens of MB until the garbage collector runs.
            src.buffer = null;
          } catch {
            // Already gone with its context.
          }
        }
        for (const node of made) {
          try {
            node.disconnect();
          } catch {
            // Already gone with its context.
          }
        }
      }, fadeSec * 1000 + 20);
    },
  };
}

export type NewOffline = (channels: number, length: number, sampleRate: number) => OfflineAudioContext;

export function renderSong(newOffline: NewOffline, input: SongInput, sampleRate: number): Promise<AudioBuffer> {
  const off = newOffline(2, Math.ceil(input.plan.songSec * sampleRate), sampleRate);
  buildSongGraph(off, input, 0, 0);
  return off.startRendering();
}

/** The Engineer's chain, run once over the whole take at native speed. */
export function bakeEngineered(
  newOffline: NewOffline,
  take: AudioBuffer,
  curves: EngineerCurves
): Promise<AudioBuffer> {
  const off = newOffline(1, take.length, take.sampleRate);
  const src = off.createBufferSource();
  src.buffer = take;

  const rumble = off.createBiquadFilter();
  rumble.type = 'highpass';
  rumble.frequency.value = 90;
  rumble.Q.value = 0.7;

  const mud = off.createBiquadFilter();
  mud.type = 'peaking';
  mud.frequency.value = 280;
  mud.Q.value = 1;
  mud.gain.value = -2.5;

  const presence = off.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 3200;
  presence.Q.value = 0.9;
  presence.gain.value = 3;

  const air = off.createBiquadFilter();
  air.type = 'highshelf';
  air.frequency.value = 10000;
  air.gain.value = 2.5;

  const deEss = off.createBiquadFilter();
  deEss.type = 'peaking';
  deEss.frequency.value = 6500;
  deEss.Q.value = 2;

  const level = off.createGain();

  if (curves.gain.length >= 2) {
    const span = (curves.gain.length - 1) * curves.hopSec;
    level.gain.setValueCurveAtTime(curves.gain, 0, span);
    deEss.gain.setValueCurveAtTime(curves.deEssDb, 0, span);
  }

  src.connect(rumble);
  rumble.connect(mud);
  mud.connect(presence);
  presence.connect(air);
  air.connect(deEss);
  deEss.connect(level);
  level.connect(off.destination);
  src.start(0);
  return off.startRendering();
}

/** Extra room at the end of the tuning pass, for the shifter's fixed delay. */
const TUNE_TAIL_SEC = 0.6;

/**
 * The take, pulled onto the notes. The pitch shifter delays everything by a
 * fixed amount, measured here and removed, so a tuned phrase is exactly where
 * the untuned one was.
 */
export async function bakeTuned(
  newOffline: NewOffline,
  take: AudioBuffer,
  curve: Float32Array,
  hopSec: number
): Promise<{ tuned: AudioBuffer; lagSec: number }> {
  const rate = take.sampleRate;
  const off = newOffline(1, take.length + Math.ceil(TUNE_TAIL_SEC * rate), rate);
  const src = off.createBufferSource({ pitchCorrection: true });
  src.buffer = take;
  if (curve.length >= 2) src.detune.setValueCurveAtTime(curve, 0, (curve.length - 1) * hopSec);
  src.connect(off.destination);
  src.start(0);
  const wet = await off.startRendering();

  const wetData = wet.getChannelData(0);
  const dry = measureFrames(take.getChannelData(0), rate);
  const moved = measureFrames(wetData, rate);
  const lagFrames = findLag(dry.rms, moved.rms, Math.round(TUNE_TAIL_SEC / dry.hopSec));
  const lagSamples = Math.round(lagFrames * dry.hopSec * rate);

  const tuned = off.createBuffer(1, take.length, rate);
  tuned.copyToChannel(wetData.slice(lagSamples, lagSamples + take.length), 0);
  return { tuned, lagSec: lagSamples / rate };
}

/** An engine buffer from plain arrays. */
export function bufferFrom(ctx: BaseAudioContext, channels: Float32Array[], sampleRate: number): AudioBuffer {
  const buffer = ctx.createBuffer(channels.length, channels[0].length, sampleRate);
  channels.forEach((data, i) => buffer.copyToChannel(data, i));
  return buffer;
}
