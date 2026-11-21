import type { Phrase } from './analysis';

/**
 * Phrase lock: laying a take recorded with no beat onto any beat.
 *
 * The plan is only a list of where each phrase goes, so changing beats means
 * recalculating some numbers. The voice itself is then laid into one buffer
 * for that beat (`placeVoice`). That one buffer plays in the preview and in
 * the final render, which is why what you hear is what comes out. It also
 * keeps the audio graph small: the engine's change queue holds 1024 entries
 * and spins forever if it fills before an offline render, so scheduling every
 * phrase as its own source is exactly what this avoids.
 */

export interface PlacedPhrase {
  sourceStartSec: number;
  sourceEndSec: number;
  /** Where the slice starts in the song. */
  songStartSec: number;
}

export interface TimingPlan {
  beatSec: number;
  barSec: number;
  /** The spacing phrases snap to. */
  gridSec: number;
  /** The beat alone before the voice comes in. */
  introSec: number;
  songSec: number;
  phrases: PlacedPhrase[];
  locked: boolean;
}

/** At least this much beat before the voice comes in. */
const MIN_INTRO_SEC = 5;
/** Bars of beat after the last word. */
const OUTRO_BARS = 2;
/** Breathing room if a phrase has to wait for the next grid line. */
const MIN_GAP_SEC = 0.02;
const FADE_SEC = 0.005;

/**
 * The beat, halved until it's a comfortable size to snap to. Too wide and a
 * phrase moves noticeably far; too narrow and it isn't really on anything.
 */
export function gridFor(beatSec: number): number {
  let grid = beatSec;
  while (grid > 0.6) grid /= 2;
  return grid;
}

/** Whole bars of beat before the voice, an even number so it lands where a section would. */
function introBarsFor(barSec: number): number {
  const bars = Math.ceil(MIN_INTRO_SEC / barSec);
  return bars > 1 && bars % 2 === 1 ? bars + 1 : bars;
}

export function planTiming(
  phrases: Phrase[],
  opts: { beatSec: number; beatsPerBar?: number; lock: boolean }
): TimingPlan {
  const { beatSec, lock } = opts;
  const barSec = beatSec * (opts.beatsPerBar ?? 4);
  const gridSec = gridFor(beatSec);

  const introBars = introBarsFor(barSec);
  const introSec = introBars * barSec;

  const placed: PlacedPhrase[] = [];
  let prevEnd = 0;
  const firstAnchor = phrases[0]?.anchorSec ?? 0;

  for (const p of phrases) {
    const preRoll = p.anchorSec - p.startSec;
    // Measured from the take's own timing, not the last placement, so waiting
    // for a grid line once never pushes every later phrase back.
    const natural = introSec + (p.anchorSec - firstAnchor);
    let at = lock ? Math.round(natural / gridSec) * gridSec : natural;
    if (lock) {
      while (at - preRoll < prevEnd + MIN_GAP_SEC) at += gridSec;
    }
    const songStartSec = Math.max(0, at - preRoll);
    placed.push({ sourceStartSec: p.startSec, sourceEndSec: p.endSec, songStartSec });
    prevEnd = songStartSec + (p.endSec - p.startSec);
  }

  const lastBar = placed.length > 0 ? Math.ceil(prevEnd / barSec) : introBars + 2;
  return {
    beatSec,
    barSec,
    gridSec,
    introSec,
    songSec: (lastBar + OUTRO_BARS) * barSec,
    phrases: placed,
    locked: lock,
  };
}

/** How far back a take can sit: headphones and Bluetooth only ever add delay, so mostly behind. */
const FIT_EARLIEST_SEC = -0.45;
const FIT_LATEST_SEC = 0.1;
const FIT_STEP_SEC = 0.005;
/** Between two equally good fits, the smaller correction is the likely one. */
const FIT_DISTANCE_PENALTY = 0.25;

/**
 * For a take sung over a beat: the single shift that best lines the whole take
 * up with the grid. It cancels mic and headphone delay without touching the
 * singer's phrasing, because every phrase moves by the same amount.
 */
export function fitOffset(anchors: readonly number[], gridSec: number): number {
  if (anchors.length === 0) return 0;
  let best = 0;
  let bestScore = -Infinity;
  for (let offset = FIT_EARLIEST_SEC; offset <= FIT_LATEST_SEC + 1e-9; offset += FIT_STEP_SEC) {
    let sum = 0;
    for (const anchor of anchors) sum += Math.cos((2 * Math.PI * (anchor + offset)) / gridSec);
    const score = sum / anchors.length - (FIT_DISTANCE_PENALTY * Math.abs(offset)) / -FIT_EARLIEST_SEC;
    if (score > bestScore) {
      bestScore = score;
      best = offset;
    }
  }
  return best;
}

/**
 * A take sung over this very beat: keep the phrasing exactly as sung and slide
 * it all into place. `leadSec` is how long the mic ran before the beat started.
 */
export function planSynced(
  phrases: Phrase[],
  opts: { beatSec: number; beatsPerBar?: number; leadSec: number }
): TimingPlan {
  const { beatSec, leadSec } = opts;
  const barSec = beatSec * (opts.beatsPerBar ?? 4);
  const gridSec = gridFor(beatSec);
  const offset = fitOffset(phrases.map((p) => p.anchorSec - leadSec), gridSec) - leadSec;
  const placed: PlacedPhrase[] = phrases.map((p) => ({
    sourceStartSec: p.startSec,
    sourceEndSec: p.endSec,
    songStartSec: Math.max(0, p.startSec + offset),
  }));
  const last = placed[placed.length - 1];
  const end = last ? last.songStartSec + (last.sourceEndSec - last.sourceStartSec) : 0;
  const introBars = introBarsFor(barSec);
  const lastBar = last ? Math.ceil(end / barSec) : introBars + 2;
  return {
    beatSec,
    barSec,
    gridSec,
    introSec: introBars * barSec,
    songSec: (lastBar + OUTRO_BARS) * barSec,
    phrases: placed,
    locked: false,
  };
}

/** The beat on its own for this long: what plays in the headphones during a run-through. */
export function bedPlan(beatSec: number, durationSec: number, beatsPerBar: number = 4): TimingPlan {
  const barSec = beatSec * beatsPerBar;
  const introSec = introBarsFor(barSec) * barSec;
  return {
    beatSec,
    barSec,
    gridSec: gridFor(beatSec),
    introSec,
    songSec: Math.ceil(durationSec / barSec) * barSec,
    phrases: [],
    locked: false,
  };
}

/** Where to start hearing a song: a bar before the voice, so nobody waits through the intro. */
export function voiceEntrySec(plan: TimingPlan): number {
  const first = plan.phrases[0];
  return first ? Math.max(0, first.songStartSec - plan.barSec) : 0;
}

/**
 * The whole vocal for one beat, laid out sample by sample. Passing `into` reuses
 * that array, which matters: this runs on every swipe and a song is tens of MB.
 */
export function placeVoice(
  source: Float32Array,
  sampleRate: number,
  plan: TimingPlan,
  into?: Float32Array
): Float32Array {
  const needed = Math.ceil(plan.songSec * sampleRate);
  const out = into && into.length >= needed ? into.fill(0) : new Float32Array(needed);
  const fadeMax = Math.round(sampleRate * FADE_SEC);
  for (const p of plan.phrases) {
    const from = Math.round(p.sourceStartSec * sampleRate);
    const to = Math.min(source.length, Math.round(p.sourceEndSec * sampleRate));
    const at = Math.round(p.songStartSec * sampleRate);
    const len = Math.min(to - from, out.length - at);
    if (len <= 0) continue;
    out.set(source.subarray(from, from + len), at);
    // A hair of fade at each edge so a raw, un-gated slice can't click.
    const fade = Math.min(fadeMax, Math.floor(len / 2));
    for (let i = 0; i < fade; i++) {
      const g = i / fade;
      out[at + i] *= g;
      out[at + len - 1 - i] *= g;
    }
  }
  return out;
}

export const DUCK_HOP_SEC = 0.02;
const DUCK_ATTACK_SEC = 0.05;
const DUCK_RELEASE_SEC = 0.2;

/** The beat's level over the song: it leans back while the voice is on it. */
export function duckCurve(plan: TimingPlan, depthDb: number): Float32Array {
  const count = Math.ceil(plan.songSec / DUCK_HOP_SEC) + 1;
  const target = new Float32Array(count).fill(1);
  const down = Math.pow(10, -Math.abs(depthDb) / 20);
  for (const p of plan.phrases) {
    const from = Math.max(0, Math.floor((p.songStartSec - 0.03) / DUCK_HOP_SEC));
    const len = p.sourceEndSec - p.sourceStartSec;
    const to = Math.min(count, Math.ceil((p.songStartSec + len) / DUCK_HOP_SEC));
    for (let i = from; i < to; i++) target[i] = down;
  }
  const attack = 1 - Math.exp(-DUCK_HOP_SEC / DUCK_ATTACK_SEC);
  const release = 1 - Math.exp(-DUCK_HOP_SEC / DUCK_RELEASE_SEC);
  const out = new Float32Array(count);
  let value = 1;
  for (let i = 0; i < count; i++) {
    value += (target[i] - value) * (target[i] < value ? attack : release);
    out[i] = value;
  }
  return out;
}

/**
 * Where to pick the song back up after changing beats: the same phrase on the
 * new beat, one beat early so it comes in on time. Before the voice starts,
 * the same point in the intro.
 */
export function resumePoint(from: TimingPlan, to: TimingPlan, positionSec: number): number {
  if (from.phrases.length === 0 || to.phrases.length === 0) return 0;
  let index = -1;
  for (let i = 0; i < from.phrases.length; i++) {
    if (from.phrases[i].songStartSec <= positionSec) index = i;
    else break;
  }
  if (index < 0) return Math.min(positionSec, to.introSec);
  return Math.max(0, to.phrases[index].songStartSec - to.beatSec);
}
