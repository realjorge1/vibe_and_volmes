/**
 * Reading a take: how loud it is moment to moment, and where the phrases are.
 *
 * Pure maths over raw samples, so it runs under the node test runner and the
 * numbers on a phone come from exactly this code. Everything downstream (the
 * timing plan, the engineer's curves) works from these frames, so nothing has
 * to walk the full-rate samples twice.
 */

export interface VocalFrames {
  /** Seconds per frame. */
  hopSec: number;
  /** Loudness of each frame, linear. */
  rms: Float32Array;
  /** Energy of the sample-to-sample difference: rises on bright sounds like "s". */
  hf: Float32Array;
}

export interface Phrase {
  /** Where the slice starts, including a little room before the voice. */
  startSec: number;
  /** Where the slice ends, including the tail of the last word. */
  endSec: number;
  /** Where the voice actually comes in. This is the moment that lands on the beat. */
  anchorSec: number;
  /** Average loudness of the phrase, dBFS. */
  levelDb: number;
}

export interface PhraseResult {
  phrases: Phrase[];
  /** Room noise estimate, dBFS. */
  floorDb: number;
  /** Loud-voice estimate, dBFS. */
  levelDb: number;
}

export const DEFAULT_HOP_SEC = 0.01;
/** Pauses shorter than this are inside a phrase, not between two. */
const MIN_GAP_SEC = 0.18;
/** Anything shorter is a click or a bump on the mic, not a word. */
const MIN_PHRASE_SEC = 0.12;
const PRE_ROLL_SEC = 0.04;
const POST_ROLL_SEC = 0.1;
/** Quieter than this overall and there is nobody on the mic. */
const SILENT_TAKE_DB = -55;

export function toDb(linear: number): number {
  return 20 * Math.log10(Math.max(linear, 1e-6));
}

export function fromDb(db: number): number {
  return Math.pow(10, db / 20);
}

export function measureFrames(
  samples: Float32Array,
  sampleRate: number,
  hopSec: number = DEFAULT_HOP_SEC
): VocalFrames {
  const hop = Math.max(1, Math.round(sampleRate * hopSec));
  const count = Math.floor(samples.length / hop);
  const rms = new Float32Array(count);
  const hf = new Float32Array(count);
  // Every other sample is plenty at phone sample rates and halves the work;
  // the difference still sees everything a voice has up to 12 kHz.
  const stride = sampleRate > 30000 ? 2 : 1;
  for (let f = 0; f < count; f++) {
    const from = f * hop;
    const to = from + hop;
    let energy = 0;
    let diff = 0;
    let n = 0;
    let prev = from >= stride ? samples[from - stride] : 0;
    for (let i = from; i < to; i += stride) {
      const x = samples[i];
      const d = x - prev;
      energy += x * x;
      diff += d * d;
      prev = x;
      n++;
    }
    rms[f] = Math.sqrt(energy / n);
    hf[f] = Math.sqrt(diff / n);
  }
  return { hopSec: hop / sampleRate, rms, hf };
}

/**
 * Find the phrases: the runs of voice between the silences. Moving a phrase
 * only ever cuts in those silences, which is why it can be done without
 * touching how the words themselves sound.
 */
export function detectPhrases(frames: VocalFrames): PhraseResult {
  const { rms, hopSec } = frames;
  const count = rms.length;
  if (count === 0) return { phrases: [], floorDb: -120, levelDb: -120 };

  const db = new Float32Array(count);
  for (let f = 0; f < count; f++) db[f] = toDb(rms[f]);
  const sorted = Float32Array.from(db).sort();
  const floorDb = sorted[Math.floor(count * 0.1)];
  const levelDb = sorted[Math.floor(count * 0.95)];
  if (levelDb < SILENT_TAKE_DB || levelDb - floorDb < 6) {
    return { phrases: [], floorDb, levelDb };
  }

  // Two thresholds, so a word hovering around one doesn't chatter open and shut.
  const open = Math.max(floorDb + 10, levelDb - 28);
  const close = open - 4;

  const runs: [number, number][] = [];
  let start = -1;
  for (let f = 0; f < count; f++) {
    if (start < 0) {
      if (db[f] >= open) start = f;
    } else if (db[f] < close) {
      runs.push([start, f]);
      start = -1;
    }
  }
  if (start >= 0) runs.push([start, count]);

  const minGap = Math.round(MIN_GAP_SEC / hopSec);
  const merged: [number, number][] = [];
  for (const run of runs) {
    const last = merged[merged.length - 1];
    if (last && run[0] - last[1] <= minGap) last[1] = run[1];
    else merged.push([run[0], run[1]]);
  }

  const minFrames = Math.round(MIN_PHRASE_SEC / hopSec);
  const kept = merged.filter(([a, b]) => b - a >= minFrames);
  const totalSec = count * hopSec;

  const phrases: Phrase[] = kept.map(([a, b], i) => {
    let energy = 0;
    for (let f = a; f < b; f++) energy += rms[f] * rms[f];
    const anchorSec = a * hopSec;
    const nextAnchor = i + 1 < kept.length ? kept[i + 1][0] * hopSec : totalSec;
    return {
      startSec: Math.max(0, anchorSec - PRE_ROLL_SEC),
      // The tail stops short of the next phrase's own room, so slices never overlap.
      endSec: Math.min(b * hopSec + POST_ROLL_SEC, nextAnchor - PRE_ROLL_SEC, totalSec),
      anchorSec,
      levelDb: toDb(Math.sqrt(energy / (b - a))),
    };
  });
  return { phrases, floorDb, levelDb };
}

/**
 * How many frames `delayed` lags behind `reference`, from their loudness
 * shapes. The pitch shifter delays what passes through it by a fixed amount
 * this measures, so a tuned take can be slid back into place exactly.
 */
export function findLag(reference: Float32Array, delayed: Float32Array, maxLag: number): number {
  const n = Math.min(reference.length, delayed.length) - maxLag;
  if (n <= 0) return 0;
  let best = 0;
  let bestScore = -Infinity;
  for (let lag = 0; lag <= maxLag; lag++) {
    let score = 0;
    for (let f = 0; f < n; f++) score += reference[f] * delayed[f + lag];
    if (score > bestScore) {
      bestScore = score;
      best = lag;
    }
  }
  return best;
}
