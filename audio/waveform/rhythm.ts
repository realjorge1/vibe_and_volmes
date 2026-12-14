import { clamp } from '../../utils/random';

/**
 * WHAT THE TAKE ACTUALLY DID, from the peak envelope.
 *
 * The scoring engine used to read a real recording through three numbers:
 * how loud it was on average, how long it ran, and the variance of its peak
 * envelope. None of those can tell singing from shouting, a verse from a
 * held note, or a take that sits on the beat from one that wanders off it —
 * and every beat in the catalogue carries a real `bpm` that nothing ever
 * compared the take against.
 *
 * This module is the missing half, and it works on what the recorder already
 * saves. We still never decode PCM (too heavy on a low-end Android, and the
 * peaks are all we persist), so there is no pitch here and this does not
 * pretend otherwise. What the envelope CAN say honestly is rhythmic:
 *
 *   - where the phrases start (onsets);
 *   - whether those starts land on the beat grid;
 *   - whether the take is phrased at all, or one undifferentiated wall.
 *
 * Pure, and deliberately forgiving: see `audio/scoring/scoreEngine.ts` for
 * the rule that a real take can only ever RAISE a song's score, never lower
 * it. These numbers decide how much it raises it by.
 */

/**
 * The envelope to read, and how fast it was sampled.
 *
 * Prefer `timing` — the envelope at the rate it was recorded at (about 11
 * samples a second). `peaks` is the same curve squeezed into the renderer's
 * 64 buckets, which over a minute-long take is nearly a second per bucket:
 * coarser than a whole beat at any tempo, so beat timing simply cannot be
 * read from it. Takes recorded before `timing` was persisted fall back to it
 * and get no beat reading, which is honest rather than wrong.
 */
export function envelopeOf(rec: {
  peaks: readonly number[];
  timing?: readonly number[];
  timingHz?: number;
  durationSec: number;
}): { values: readonly number[]; hz: number; real: boolean } {
  if (rec.timing && rec.timing.length > 8 && rec.timingHz && rec.timingHz > 0) {
    return { values: rec.timing, hz: rec.timingHz, real: true };
  }
  const hz = rec.durationSec > 0 ? rec.peaks.length / rec.durationSec : 0;
  return { values: rec.peaks, hz, real: false };
}

/**
 * The finest grid worth judging against: a take sampled this coarsely
 * relative to the beat cannot say anything about timing. Two samples per
 * half-beat is the floor, which at 11 Hz covers everything up to ~160 bpm.
 */
const MIN_SAMPLES_PER_HALF_BEAT = 1.5;

/** A bucket has to exceed this to count as sound at all. */
const VOICED_FLOOR = 0.06;
/**
 * A bucket is an onset when it rises this much above the one before it. Low
 * enough to catch a sung entry, high enough to ignore envelope wobble.
 */
const ONSET_RISE = 0.1;
/** An onset also has to clear this, so noise in a quiet passage isn't a phrase. */
const ONSET_FLOOR = 0.14;

export interface TakeShape {
  /** Bucket indices where a phrase starts. */
  onsets: number[];
  /** Share of the take that has sound in it, 0..1. */
  coverage: number;
  /** Loudest minus quietest voiced bucket, 0..1: a shout is flat, singing isn't. */
  dynamics: number;
}

/**
 * Read the shape of a take out of its normalized peak envelope: where the
 * phrases start, how much of it is voiced, and how much it moves.
 */
export function takeShape(peaks: readonly number[]): TakeShape {
  const onsets: number[] = [];
  let voiced = 0;
  let min = 1;
  let max = 0;
  for (let i = 0; i < peaks.length; i++) {
    const p = peaks[i];
    if (p > VOICED_FLOOR) {
      voiced += 1;
      if (p < min) min = p;
      if (p > max) max = p;
    }
    const prev = i > 0 ? peaks[i - 1] : 0;
    if (p >= ONSET_FLOOR && p - prev >= ONSET_RISE) onsets.push(i);
  }
  return {
    onsets,
    coverage: peaks.length > 0 ? voiced / peaks.length : 0,
    dynamics: voiced > 0 ? clamp(max - min, 0, 1) : 0,
  };
}

/**
 * Is this a performance, or is it a held note?
 *
 * A take with no phrase starts is somebody holding one sound — which under
 * the old envelope-variance reading could score as well as a verse, because
 * a steady wall has tidy variance. Rewards phrases in a human range (roughly
 * one every half-second to every two seconds) and a voice that moves.
 */
export function phrasing(envelope: readonly number[], hz: number): number {
  const shape = takeShape(envelope);
  const durationSec = hz > 0 ? envelope.length / hz : 0;
  if (durationSec <= 0 || shape.coverage <= 0) return 0;
  // The take starting is not a phrase; what matters is how it is broken up.
  const perSec = Math.max(0, shape.onsets.length - 1) / durationSec;
  // Under ~0.5/s is a drone; over ~4/s is stuttering or noise.
  const rate =
    perSec <= 0
      ? 0
      : perSec < 0.5
        ? perSec / 0.5
        : perSec <= 2
          ? 1
          : clamp(1 - (perSec - 2) / 3, 0.25, 1);
  return clamp(
    Math.round((rate * 0.55 + Math.min(1, shape.coverage / 0.75) * 0.25 + Math.min(1, shape.dynamics / 0.45) * 0.2) * 100),
    0,
    100
  );
}

export interface BeatGrid {
  /** The beat's tempo, as published in the catalogue. */
  bpm: number;
  /** Playback rate the beat actually ran at, so the grid matches what was heard. */
  beatRate?: number;
  /** Seconds the mic was running before the beat started. */
  leadSec?: number;
}

/**
 * HOW TIGHT THE TAKE IS TO THE BEAT, 0..100.
 *
 * Each phrase start is placed in seconds, the lead-in is subtracted so time
 * zero is the beat's first downbeat, and the distance to the nearest half-beat
 * is measured. Dead on the grid is 100; landing consistently between the
 * beats falls away towards 0.
 *
 * Half-beats, not beats, because singing behind or ahead of the pulse on the
 * off-beat is a real and deliberate thing an artist does; what this is
 * looking for is whether the take is locked to the music at all.
 *
 * Returns null when there is nothing to judge — no beat, no tempo, or too few
 * phrases to be anything but a guess. The caller must treat null as "no
 * opinion" rather than as a bad score.
 */
export function beatTightness(
  envelope: readonly number[],
  hz: number,
  grid: BeatGrid | null
): number | null {
  if (!grid || !Number.isFinite(grid.bpm) || grid.bpm <= 0) return null;
  if (!Number.isFinite(hz) || hz <= 0 || envelope.length === 0) return null;

  const rate = grid.beatRate && grid.beatRate > 0 ? grid.beatRate : 1;
  const halfBeatSec = 30 / (grid.bpm * rate);
  if (!Number.isFinite(halfBeatSec) || halfBeatSec <= 0) return null;
  // Too coarse to say anything: refuse rather than invent a number.
  if (halfBeatSec * hz < MIN_SAMPLES_PER_HALF_BEAT) return null;

  const { onsets } = takeShape(envelope);
  if (onsets.length < 4) return null;

  const secPerSample = 1 / hz;
  const lead = grid.leadSec ?? 0;
  let offBy = 0;
  let counted = 0;
  for (const i of onsets) {
    // Mid-sample is the best estimate of when inside it the sound started.
    const at = (i + 0.5) * secPerSample - lead;
    if (at < 0) continue;
    const intoHalfBeat = at % halfBeatSec;
    // Distance to the nearest grid line, forwards or back.
    offBy += Math.min(intoHalfBeat, halfBeatSec - intoHalfBeat);
    counted += 1;
  }
  if (counted < 4) return null;
  // Average error, as a share of the furthest you can be from the grid. A
  // sample is a quantum of uncertainty, so it is forgiven before scoring.
  const worst = halfBeatSec / 2;
  const mean = Math.max(0, offBy / counted - secPerSample / 2);
  return clamp(Math.round((1 - mean / worst) * 100), 0, 100);
}
