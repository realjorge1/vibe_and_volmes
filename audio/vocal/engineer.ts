import type { BeatGenre } from '../../types/audio';
import { fromDb, toDb, type Phrase, type VocalFrames } from './analysis';

/**
 * The Engineer's decisions, as numbers: how loud each moment of the take
 * should be and how much to tame each "s". The audio engine has no compressor,
 * but it can follow a volume curve at native speed, so the thinking happens
 * here at 100 steps a second and the engine does the per-sample work.
 *
 * One curve does three jobs: it shuts out the room between phrases, it evens
 * out a quiet line against a loud one, and it compresses within a line.
 */

export interface EngineerCurves {
  hopSec: number;
  /** Linear gain per frame. 0 between phrases. */
  gain: Float32Array;
  /** dB for the de-esser's filter per frame. 0 or below. */
  deEssDb: Float32Array;
}

/** Where each phrase's average should land, dBFS. */
const TARGET_DB = -18;
/** How far toward the target to move: all the way sounds flat and lifeless. */
const LEVEL_AMOUNT = 0.8;
const LEVEL_MAX_CUT_DB = -12;
const LEVEL_MAX_BOOST_DB = 24;
const COMP_THRESHOLD_DB = -21;
const COMP_RATIO = 3;
const COMP_ATTACK = 0.7;
const COMP_RELEASE = 0.12;
const GATE_OPEN_FRAMES = 1;
const GATE_CLOSE_FRAMES = 4;
/** Bright-over-loud ratio above which a sound counts as sibilant. */
const SIBILANT_DB = -4;
const DE_ESS_SLOPE = 2.5;
const DE_ESS_MAX_DB = 10;

export function engineerCurves(frames: VocalFrames, phrases: Phrase[]): EngineerCurves {
  const { hopSec, rms, hf } = frames;
  const count = rms.length;
  const gain = new Float32Array(count);
  const deEssDb = new Float32Array(count);

  for (const p of phrases) {
    const from = Math.max(0, Math.round(p.startSec / hopSec));
    const to = Math.min(count, Math.round(p.endSec / hopSec));
    if (to <= from) continue;
    const leveling = Math.max(
      LEVEL_MAX_CUT_DB,
      Math.min(LEVEL_MAX_BOOST_DB, (TARGET_DB - p.levelDb) * LEVEL_AMOUNT)
    );
    let reduction = 0;
    let cut = 0;
    for (let f = from; f < to; f++) {
      // Reading one frame ahead so the first word's edge doesn't slip through.
      const ahead = f + 1 < to ? Math.max(rms[f], rms[f + 1]) : rms[f];
      const level = toDb(ahead) + leveling;
      const over = Math.max(0, level - COMP_THRESHOLD_DB);
      const wanted = over * (1 - 1 / COMP_RATIO);
      reduction += (wanted - reduction) * (wanted > reduction ? COMP_ATTACK : COMP_RELEASE);

      const edge = Math.min(
        1,
        (f - from + 1) / GATE_OPEN_FRAMES,
        (to - f) / GATE_CLOSE_FRAMES
      );
      gain[f] = fromDb(leveling - reduction) * edge;

      const bright = toDb(hf[f]) - toDb(rms[f]);
      const audible = toDb(rms[f]) > p.levelDb - 25;
      const wantedCut = audible
        ? Math.min(DE_ESS_MAX_DB, Math.max(0, (bright - SIBILANT_DB) * DE_ESS_SLOPE))
        : 0;
      cut += (wantedCut - cut) * (wantedCut > cut ? 0.6 : 0.25);
      deEssDb[f] = -cut;
    }
  }
  return { hopSec, gain, deEssDb };
}

/** The loudest sample. A stride above 1 is a fast estimate, close enough for setting a level. */
export function peakOf(samples: Float32Array, stride: number = 1): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i += stride) {
    const v = samples[i] < 0 ? -samples[i] : samples[i];
    if (v > peak) peak = v;
  }
  return peak;
}

/** The gain that brings a buffer's loudest moment to `targetDb`, capped so silence stays silent. */
export function normalizeGain(peak: number, targetDb: number = -3): number {
  if (peak <= 1e-5) return 1;
  return Math.min(16, fromDb(targetDb) / peak);
}

/** How much the master bus turns down before the safety curve, leaving room above 0 dB. */
export const CLIP_PRE_GAIN = 0.5;

/**
 * The safety on the master bus: perfectly clean up to -2 dB, then a soft
 * shoulder so a loud moment rounds off instead of cracking. Used together with
 * CLIP_PRE_GAIN so the signal comes out the same level it went in.
 */
export function softClipCurve(points: number = 2049): Float32Array {
  const curve = new Float32Array(points);
  const knee = 0.8;
  const room = 0.18;
  for (let i = 0; i < points; i++) {
    const v = ((i / (points - 1)) * 2 - 1) / CLIP_PRE_GAIN;
    const size = Math.abs(v);
    const shaped = size <= knee ? size : knee + room * Math.tanh((size - knee) / room);
    curve[i] = Math.sign(v) * shaped;
  }
  return curve;
}

/** Warm saturation for the beat when the drive knob comes up. */
export function driveCurve(points: number = 1025): Float32Array {
  const curve = new Float32Array(points);
  const k = 2.5;
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * 2 - 1;
    curve[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return curve;
}

/** A room: two channels of decaying noise, darkening as it fades like real air does. */
export function makeImpulse(sampleRate: number, seconds: number, damping: number): [Float32Array, Float32Array] {
  const length = Math.max(1, Math.floor(sampleRate * seconds));
  const predelay = Math.floor(sampleRate * 0.012);
  const channel = () => {
    const data = new Float32Array(length);
    let low = 0;
    for (let i = predelay; i < length; i++) {
      const t = (i - predelay) / (length - predelay);
      const noise = Math.random() * 2 - 1;
      const smooth = 0.05 + (1 - damping) * 0.9 * (1 - t);
      low += (noise - low) * smooth;
      data[i] = low * Math.pow(1 - t, 2.6);
    }
    return data;
  };
  return [channel(), channel()];
}

/** How a genre wants the voice to sound. Each is a whole sound, not a row of knobs. */
export interface VocalSound {
  label: string;
  /** How far the beat leans back under the voice. */
  duckDb: number;
  vocalGain: number;
  beatGain: number;
  reverbSend: number;
  reverbSec: number;
  /** 0 bright room .. 1 dark room. */
  reverbDamping: number;
  /** Echo length in beats. */
  echoBeats: number;
  echoSend: number;
  echoFeedback: number;
  /** Quiet copies of the voice, left and right, that make it sound doubled. Null for a single voice. */
  doubleDb: number | null;
}

const DEFAULT_SOUND: VocalSound = {
  label: 'Studio',
  duckDb: 3,
  vocalGain: 1,
  beatGain: 0.62,
  reverbSend: 0.18,
  reverbSec: 1.4,
  reverbDamping: 0.5,
  echoBeats: 0.75,
  echoSend: 0.08,
  echoFeedback: 0.28,
  doubleDb: null,
};

const SOUNDS: Partial<Record<BeatGenre, VocalSound>> = {
  'r&b': {
    label: 'Silk',
    duckDb: 3,
    vocalGain: 1,
    beatGain: 0.6,
    reverbSend: 0.26,
    reverbSec: 1.9,
    reverbDamping: 0.6,
    echoBeats: 1,
    echoSend: 0.1,
    echoFeedback: 0.3,
    doubleDb: -13,
  },
  pop: {
    label: 'Bright',
    duckDb: 3.5,
    vocalGain: 1,
    beatGain: 0.6,
    reverbSend: 0.2,
    reverbSec: 1.5,
    reverbDamping: 0.3,
    echoBeats: 0.5,
    echoSend: 0.08,
    echoFeedback: 0.22,
    doubleDb: -10,
  },
  trap: {
    label: 'Tight',
    duckDb: 4,
    vocalGain: 1.05,
    beatGain: 0.58,
    reverbSend: 0.1,
    reverbSec: 0.8,
    reverbDamping: 0.55,
    echoBeats: 0.5,
    echoSend: 0.15,
    echoFeedback: 0.34,
    doubleDb: null,
  },
  drill: {
    label: 'Cold',
    duckDb: 4,
    vocalGain: 1.05,
    beatGain: 0.58,
    reverbSend: 0.07,
    reverbSec: 0.7,
    reverbDamping: 0.7,
    echoBeats: 0.75,
    echoSend: 0.1,
    echoFeedback: 0.26,
    doubleDb: null,
  },
  afrobeats: {
    label: 'Sun',
    duckDb: 3,
    vocalGain: 1,
    beatGain: 0.62,
    reverbSend: 0.2,
    reverbSec: 1.3,
    reverbDamping: 0.4,
    echoBeats: 0.75,
    echoSend: 0.12,
    echoFeedback: 0.3,
    doubleDb: -12,
  },
  indie: {
    label: 'Tape',
    duckDb: 2.5,
    vocalGain: 1,
    beatGain: 0.64,
    reverbSend: 0.22,
    reverbSec: 1.1,
    reverbDamping: 0.75,
    echoBeats: 0.25,
    echoSend: 0.12,
    echoFeedback: 0.12,
    doubleDb: null,
  },
  hyperpop: {
    label: 'Neon',
    duckDb: 4,
    vocalGain: 1.05,
    beatGain: 0.56,
    reverbSend: 0.16,
    reverbSec: 1,
    reverbDamping: 0.2,
    echoBeats: 0.5,
    echoSend: 0.14,
    echoFeedback: 0.3,
    doubleDb: -9,
  },
};

export function vocalSoundFor(genre: BeatGenre): VocalSound {
  return SOUNDS[genre] ?? DEFAULT_SOUND;
}
