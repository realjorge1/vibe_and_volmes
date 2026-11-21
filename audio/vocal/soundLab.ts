import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { getBeat } from '../../data/beats/beatCatalog';
import { toDb } from './analysis';
import { createVocalSession } from './activeSession';
import { peakOf } from './engineer';
import { TUNE_LEVELS } from './pitch';
import { DEFAULT_SETTINGS, type VocalSession, type VocalSettings } from './vocalSession';
import { encodeWav } from './wav';

export { MAX_TAKE_SEC } from '../../constants/audioConfig';
export { loadAudioApi } from './engine';
export { TakeRecorder as LabRecorder } from './takeRecorder';

/**
 * The sound test behind the hidden Sound Lab screen: does voice-first work on a
 * real phone? It drives the same VocalSession the Swipe uses and times each part,
 * so the numbers it reports decide whether the plan holds or the audio work has
 * to move into native code. Nothing here touches the player's save.
 */

/** One slow, one middle, one fast, in three different vocal sounds. */
export const LAB_BEAT_IDS = ['rnb-2am-text', 'pop-neon-rush', 'trap-midnight-bloom'] as const;
const LAB_TUNE = 'polished';

export interface LabToggles {
  lock: boolean;
  engineer: boolean;
  tune: boolean;
  keyMatch: boolean;
}

export const DEFAULT_TOGGLES: LabToggles = { lock: true, engineer: true, tune: false, keyMatch: true };

/** One line of the report. */
export interface LabMetric {
  label: string;
  value: string;
}

// ─── If the app dies mid-test, the next launch can say where ────────────────

function stageFile(): File {
  return new File(Paths.cache, 'sound-lab-stage.txt');
}

function markStage(stage: string | null) {
  try {
    const file = stageFile();
    if (stage === null) {
      if (file.exists) file.delete();
      return;
    }
    if (!file.exists) file.create();
    file.write(stage);
  } catch {
    // Only a diagnostic.
  }
}

/** The step the last run died in, if it did. */
export function lastCrashedStage(): string | null {
  try {
    const file = stageFile();
    return file.exists ? file.textSync() : null;
  } catch {
    return null;
  }
}

export function clearCrashedStage() {
  markStage(null);
}

function settingsFrom(toggles: LabToggles): VocalSettings {
  return {
    ...DEFAULT_SETTINGS,
    lock: toggles.lock,
    engineer: toggles.engineer,
    keyMatch: toggles.keyMatch,
    tune: toggles.tune ? LAB_TUNE : 'off',
  };
}

function labBeat(id: string) {
  const beat = getBeat(id);
  if (!beat?.asset) throw new Error(`Beat ${id} has no audio file.`);
  return beat;
}

export class SoundLab {
  private readonly session: VocalSession;
  private swapTimes: number[] = [];
  private timings: LabMetric[] = [];
  private facts: LabMetric[] = [];
  private renderReport: LabMetric[] = [];

  constructor() {
    const session = createVocalSession({
      onTiming: (label, ms) => this.timings.push({ label, value: `${ms} ms` }),
    });
    if (!session) throw new Error('This build has no audio engine.');
    this.session = session;
  }

  get phraseCount(): number {
    return this.session.analysis?.phraseCount ?? 0;
  }

  /** Everything between the take ending and the first beat being ready. */
  async prepare(takePath: string, onStage: (label: string) => void): Promise<void> {
    this.timings = [];
    this.facts = [];
    this.renderReport = [];
    const overall = Date.now();
    const staged = (label: string) => {
      onStage(label);
      markStage(label);
    };

    await this.session.prepare({ id: `lab-${overall}`, uri: takePath }, staged);
    await this.session.ensureTune(LAB_TUNE, staged);

    staged('Opening the 3 beats');
    const beatsStarted = Date.now();
    for (const id of LAB_BEAT_IDS) await this.session.loadBeat(labBeat(id));
    this.timings.push({ label: 'Opening the 3 beats', value: `${Date.now() - beatsStarted} ms` });

    markStage(null);
    this.timings.push({ label: 'TOTAL wait after the take', value: `${Date.now() - overall} ms` });
    const a = this.session.analysis;
    if (a) {
      this.facts = [
        { label: 'Take length', value: `${a.durationSec.toFixed(1)} s` },
        { label: 'Phrases found', value: String(a.phraseCount) },
        { label: 'Room noise', value: `${a.floorDb.toFixed(0)} dB` },
        { label: 'Voice level', value: `${a.levelDb.toFixed(0)} dB` },
        { label: 'Heard as', value: a.sung ? 'singing' : 'speech or rap' },
        { label: 'Held-note ratio', value: `${Math.round(a.stableRatio * 100)}% of ${a.pitchedFrames} frames` },
        { label: 'Key strength', value: a.keyStrength.toFixed(2) },
        { label: 'Tuning delay removed', value: `${Math.round(a.tuneLagSec * 1000)} ms` },
      ];
    }
  }

  async play(beatId: string, toggles: LabToggles) {
    await this.session.swapTo(labBeat(beatId), settingsFrom(toggles), 0);
  }

  /** Change beat or settings mid-song. Returns the time it took. */
  async change(beatId: string, toggles: LabToggles): Promise<number> {
    const took = (await this.session.swapTo(labBeat(beatId), settingsFrom(toggles))) ?? 0;
    this.swapTimes.push(took);
    return took;
  }

  stop() {
    this.session.stop();
  }

  positionSec(): number {
    return this.session.positionSec();
  }

  songSec(): number {
    return this.session.songSec();
  }

  /** What the key match did to this beat, for the screen. */
  describeBeat(beatId: string, toggles: LabToggles): string {
    const beat = getBeat(beatId);
    if (!beat) return '';
    const { bpm, semitones } = this.session.describeFit(beat, settingsFrom(toggles));
    const move = semitones === 0 ? 'key untouched' : `moved ${semitones > 0 ? '+' : ''}${semitones} semitones`;
    return `${beat.title} · ${TUNE_LEVELS[LAB_TUNE].label} tune · ${bpm} BPM · ${move}`;
  }

  /** The final song, as a file. Returns its uri. */
  async render(beatId: string, toggles: LabToggles, onStage: (label: string) => void): Promise<string> {
    const rate = this.session.sampleRate;

    onStage('Rendering the song');
    markStage('Rendering the song');
    const renderStart = Date.now();
    const { song, plan } = await this.session.render(labBeat(beatId), settingsFrom(toggles));
    const renderMs = Date.now() - renderStart;

    const left = song.getChannelData(0);
    const right = song.getChannelData(1);

    onStage('Writing the file');
    markStage('Writing the file');
    await new Promise((resolve) => setTimeout(resolve, 16));
    const encodeStart = Date.now();
    const bytes = encodeWav([left, right], rate);
    const encodeMs = Date.now() - encodeStart;

    const writeStart = Date.now();
    const file = new File(Paths.cache, 'sound-lab-song.wav');
    if (file.exists) file.delete();
    file.create();
    file.write(bytes);
    const writeMs = Date.now() - writeStart;
    markStage(null);

    const peak = Math.max(peakOf(left), peakOf(right));
    let energy = 0;
    for (let i = 0; i < left.length; i += 8) energy += left[i] * left[i];
    const rms = Math.sqrt(energy / Math.max(1, Math.floor(left.length / 8)));

    const speed = renderMs > 0 ? (plan.songSec * 1000) / renderMs : 0;
    this.renderReport = [
      { label: 'Song length', value: `${plan.songSec.toFixed(1)} s` },
      { label: 'Render', value: `${renderMs} ms (${speed.toFixed(1)}x real time)` },
      { label: 'Make WAV bytes', value: `${encodeMs} ms` },
      { label: 'Write file', value: `${writeMs} ms, ${(bytes.length / 1048576).toFixed(1)} MB` },
      { label: 'Song peak', value: `${toDb(peak).toFixed(1)} dB` },
      { label: 'Song loudness', value: `${toDb(rms).toFixed(1)} dB` },
    ];
    return file.uri;
  }

  /** Everything measured so far, for the screen and for sending back. */
  report(): { heading: string; lines: LabMetric[] }[] {
    const swaps = this.swapTimes;
    const swapLines: LabMetric[] =
      swaps.length === 0
        ? []
        : [
            { label: 'Changes tried', value: String(swaps.length) },
            { label: 'Fastest', value: `${Math.min(...swaps)} ms` },
            { label: 'Slowest', value: `${Math.max(...swaps)} ms` },
          ];
    const buildType = typeof __DEV__ !== 'undefined' && __DEV__ ? 'DEBUG (numbers run slow)' : 'release';
    const device = Platform.constants as { Model?: string; Release?: string } | undefined;
    return [
      {
        heading: 'This phone',
        lines: [
          { label: 'Build', value: buildType },
          { label: 'Device', value: `${device?.Model ?? 'unknown'}, Android ${device?.Release ?? Platform.Version}` },
          { label: 'Sample rate', value: `${this.session.sampleRate} Hz` },
        ],
      },
      { heading: 'The take', lines: this.facts },
      { heading: 'Getting ready', lines: this.timings },
      { heading: 'Changing beats', lines: swapLines },
      { heading: 'The render', lines: this.renderReport },
    ].filter((section) => section.lines.length > 0);
  }

  dispose() {
    this.session.dispose();
  }
}

export function reportAsText(report: ReturnType<SoundLab['report']>): string {
  return report
    .map((section) => [section.heading.toUpperCase(), ...section.lines.map((l) => `${l.label}: ${l.value}`)].join('\n'))
    .join('\n\n');
}
