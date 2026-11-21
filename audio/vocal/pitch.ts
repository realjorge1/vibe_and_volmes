import type { TuneLevel } from '../../types/audio';
import type { Phrase } from './analysis';

/**
 * Hearing the notes: the pitch of each moment, whether it's sung or spoken,
 * what key it's in, how far to nudge it to tune it, and how far to shift a
 * beat so it sits in the same key.
 */

export interface PitchTrack {
  hopSec: number;
  /** Pitch per frame in Hz, 0 where there's no clear pitch. */
  hz: Float32Array;
}

export interface VoiceKey {
  /** Tonic of the major scale that holds the notes, 0 = C. Relative minors share it. */
  scalePc: number;
  /** How clearly the notes point at that key, -1..1. */
  strength: number;
}

const HOP_SEC = 0.03;
const WINDOW_SEC = 0.02;
const DECIMATED_RATE = 12000;
const MIN_HZ = 75;
const MAX_HZ = 700;
const YIN_THRESHOLD = 0.15;
const YIN_FALLBACK = 0.35;

function hzToMidi(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440);
}

/** A pitch estimate for one frame (the YIN method), in decimated-sample lags. */
function yinLag(
  x: Float32Array,
  from: number,
  windowLen: number,
  minLag: number,
  maxLag: number,
  d: Float32Array
): number {
  d[0] = 1;
  let running = 0;
  let pickedLag = -1;
  let bestLag = -1;
  let bestVal = Infinity;
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0;
    // Every other sample in the window: half the work, the same answer on a voice.
    for (let j = 0; j < windowLen; j += 2) {
      const delta = x[from + j] - x[from + j + lag];
      sum += delta * delta;
    }
    running += sum;
    const norm = running > 0 ? (sum * lag) / running : 1;
    d[lag] = norm;
    if (lag >= minLag && norm < bestVal) {
      bestVal = norm;
      bestLag = lag;
    }
    if (pickedLag < 0 && lag > minLag && d[lag - 1] < YIN_THRESHOLD && d[lag] >= d[lag - 1]) {
      pickedLag = lag - 1;
      break;
    }
  }
  const lag = pickedLag >= 0 ? pickedLag : bestVal < YIN_FALLBACK ? bestLag : -1;
  if (lag <= 0) return -1;
  if (lag >= maxLag) return lag;
  // Parabola through the three points around the dip, for a finer-than-sample answer.
  const a = d[lag - 1];
  const b = d[lag];
  const c = d[lag + 1] ?? b;
  const denom = a - 2 * b + c;
  return denom > 0 ? lag + (a - c) / (2 * denom) : lag;
}

/** Pitch through the phrases only: silence needs no work and has no notes. */
export function trackPitch(samples: Float32Array, sampleRate: number, phrases: Phrase[]): PitchTrack {
  const factor = Math.max(1, Math.round(sampleRate / DECIMATED_RATE));
  const rate = sampleRate / factor;
  const totalSec = samples.length / sampleRate;
  const count = Math.max(1, Math.ceil(totalSec / HOP_SEC));
  const hz = new Float32Array(count);

  const x = new Float32Array(Math.floor(samples.length / factor));
  for (const p of phrases) {
    const from = Math.floor((p.startSec * sampleRate) / factor);
    const to = Math.min(x.length, Math.ceil((p.endSec * sampleRate) / factor));
    for (let i = from; i < to; i++) {
      let sum = 0;
      const at = i * factor;
      for (let k = 0; k < factor; k++) sum += samples[at + k];
      x[i] = sum / factor;
    }
  }

  const windowLen = Math.round(rate * WINDOW_SEC);
  const minLag = Math.floor(rate / MAX_HZ);
  const maxLag = Math.ceil(rate / MIN_HZ);
  const d = new Float32Array(maxLag + 2);
  for (const p of phrases) {
    const first = Math.ceil(p.startSec / HOP_SEC);
    const last = Math.min(count - 1, Math.floor(p.endSec / HOP_SEC));
    for (let f = first; f <= last; f++) {
      const from = Math.round(f * HOP_SEC * rate);
      if (from + windowLen + maxLag + 1 >= x.length) continue;
      const lag = yinLag(x, from, windowLen, minLag, maxLag, d);
      if (lag > 0) hz[f] = rate / lag;
    }
  }
  return { hopSec: HOP_SEC, hz };
}

/**
 * Sung or spoken. Sung notes hold still for a moment; speech slides the whole
 * time. Only singing gets a key match or tuning, because a spoken take has no
 * key to clash with and tuning it just sounds broken.
 */
export function classifyDelivery(track: PitchTrack): { sung: boolean; stableRatio: number; pitchedFrames: number } {
  const { hz } = track;
  let pitched = 0;
  let stable = 0;
  let run = 0;
  for (let f = 0; f < hz.length; f++) {
    if (hz[f] <= 0) {
      run = 0;
      continue;
    }
    pitched++;
    if (f > 0 && hz[f - 1] > 0 && Math.abs(hzToMidi(hz[f]) - hzToMidi(hz[f - 1])) < 0.35) {
      run++;
      if (run === 2) stable += 3;
      else if (run > 2) stable++;
    } else {
      run = 0;
    }
  }
  const stableRatio = pitched > 0 ? stable / pitched : 0;
  return { sung: pitched >= 20 && stableRatio >= 0.4, stableRatio, pitchedFrames: pitched };
}

// Krumhansl's key profiles: how much each note of the scale tends to be heard.
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function correlate(hist: number[], profile: number[], tonic: number): number {
  const meanH = hist.reduce((a, b) => a + b, 0) / 12;
  const meanP = profile.reduce((a, b) => a + b, 0) / 12;
  let num = 0;
  let dh = 0;
  let dp = 0;
  for (let i = 0; i < 12; i++) {
    const h = hist[(i + tonic) % 12] - meanH;
    const p = profile[i] - meanP;
    num += h * p;
    dh += h * h;
    dp += p * p;
  }
  return dh > 0 && dp > 0 ? num / Math.sqrt(dh * dp) : 0;
}

export function estimateKey(track: PitchTrack): VoiceKey {
  const hist = new Array<number>(12).fill(0);
  for (let f = 0; f < track.hz.length; f++) {
    if (track.hz[f] > 0) {
      const pc = ((Math.round(hzToMidi(track.hz[f])) % 12) + 12) % 12;
      hist[pc]++;
    }
  }
  let scalePc = 0;
  let strength = -Infinity;
  for (let tonic = 0; tonic < 12; tonic++) {
    const major = correlate(hist, MAJOR_PROFILE, tonic);
    if (major > strength) {
      strength = major;
      scalePc = tonic;
    }
    const minor = correlate(hist, MINOR_PROFILE, tonic);
    if (minor > strength) {
      strength = minor;
      scalePc = (tonic + 3) % 12;
    }
  }
  return { scalePc, strength };
}

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MAX_CENTS = 90;

/**
 * The tuning choices. How far to pull a note and how fast: slow enough stays
 * human, and instant snapping is the hard, stepped sound of modern trap.
 */
export const TUNE_LEVELS: Record<Exclude<TuneLevel, 'off'>, { label: string; strength: number; retuneSec: number }> = {
  natural: { label: 'Natural', strength: 0.5, retuneSec: 0.12 },
  polished: { label: 'Polished', strength: 0.8, retuneSec: 0.06 },
  hard: { label: 'Hard', strength: 1, retuneSec: 0.01 },
};
/**
 * Never exactly zero: the audio engine ignores a transpose of exactly 0, which
 * would leave the last correction stuck on (AudioBufferBaseSourceNode.cpp).
 */
const REST_CENTS = 0.01;

/** Cents from a pitch to the nearest note of the scale. */
export function centsToScale(hz: number, scalePc: number): number {
  const midi = hzToMidi(hz);
  let best = Infinity;
  const root = Math.round(midi);
  for (let note = root - 2; note <= root + 2; note++) {
    const pc = (((note - scalePc) % 12) + 12) % 12;
    if (MAJOR_SCALE.includes(pc) && Math.abs(note - midi) < Math.abs(best)) best = note - midi;
  }
  return best * 100;
}

/** The nudge in cents, frame by frame, that pulls the notes onto the scale. */
export function tuneCurve(
  track: PitchTrack,
  scalePc: number,
  strength: number,
  retuneSec: number = TUNE_LEVELS.polished.retuneSec
): Float32Array {
  const out = new Float32Array(track.hz.length);
  const alpha = 1 - Math.exp(-track.hopSec / retuneSec);
  let value = 0;
  for (let f = 0; f < track.hz.length; f++) {
    let target = 0;
    if (track.hz[f] > 0) {
      target = Math.max(-MAX_CENTS, Math.min(MAX_CENTS, centsToScale(track.hz[f], scalePc) * strength));
    }
    value += (target - value) * alpha;
    out[f] = Math.abs(value) < REST_CENTS ? REST_CENTS : value;
  }
  return out;
}

const NOTE_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "F# min" → the major scale holding those notes, 0 = C. Null if it can't be read. */
export function scaleOfKey(text: string): number | null {
  const m = /^([A-G])([#b]?)\s*(maj|min)/i.exec(text.trim());
  if (!m) return null;
  const base = NOTE_PC[m[1].toUpperCase()];
  const accidental = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const tonic = base + accidental;
  const scale = m[3].toLowerCase() === 'min' ? tonic + 3 : tonic;
  return ((scale % 12) + 12) % 12;
}

export interface KeyFit {
  /** Move the beat by this much. */
  semitones: number;
  /** The same move as a playback rate, the way a DJ's pitch fader does it. */
  rate: number;
}

/**
 * How far to shift a beat so it fits the voice. A beat fits its own key and
 * the two keys a fifth away (they share six of seven notes), which means it
 * never has to move more than 2 semitones. That's small enough to do with
 * playback rate alone: no pitch-shifter artifacts, no waiting, and the timing
 * plan just treats it as a slightly different tempo.
 */
export function keyFit(voiceScalePc: number, beatScalePc: number): KeyFit {
  const distance = ((voiceScalePc - beatScalePc) % 12 + 12) % 12;
  let best = 99;
  for (const neighbour of [0, 5, 7]) {
    let shift = (distance + neighbour) % 12;
    if (shift > 5) shift -= 12;
    if (Math.abs(shift) < Math.abs(best)) best = shift;
  }
  return { semitones: best, rate: Math.pow(2, best / 12) };
}
