/**
 * The artist's condition: how they are right now, said in one word and one
 * line, and shown on their portrait as light. Tired, broke or burnt out
 * reads cooler, greyer and dimmer; a hit or a big month reads warmer and
 * brighter. The photos can't change pose or expression, so the light does
 * the acting.
 *
 * Pure: the store glue lives in hooks/useCondition.
 */

export type ConditionKey =
  | 'locked-up'
  | 'on-the-run'
  | 'burnt-out'
  | 'running-on-empty'
  | 'broke'
  | 'number-one'
  | 'on-fire'
  | 'going-viral'
  | 'under-fire'
  | 'superstar'
  | 'a-list'
  | 'full-tank'
  | 'on-the-rise'
  | 'unknown';

export type ConditionTone = 'good' | 'bad' | 'neutral';

/** A light on the portrait: 1/1/0 is the photo as it is. */
export interface Grade {
  /** 0 = black and white, 1 = as shot, >1 = richer. */
  saturation: number;
  /** Multiplier on every channel: <1 dims, >1 lifts. */
  brightness: number;
  /** −1 cold blue … 0 as shot … +1 warm gold. */
  warmth: number;
}

export interface Condition {
  key: ConditionKey;
  /** The status, display caps. */
  word: string;
  /** One line of what it means. */
  line: string;
  tone: ConditionTone;
  grade: Grade;
}

export interface ConditionInput {
  energy: number;
  mentalHealth: number;
  money: number;
  /** Behind on rent or upkeep. */
  behind: boolean;
  /** Fame stars, 0–5 in half steps. */
  stars: number;
  /** In jail (with the sentence so far) or on the run. */
  legal: { stage: 'jailed'; served: number; total: number } | { stage: 'fugitive' } | null;
  /** Unanswered controversies. */
  controversies: number;
  /** The artist's best position on this month's chart, if any. */
  bestChart: number | null;
  /** A song of theirs went viral in the last couple of months. */
  viral: boolean;
}

export const NEUTRAL_GRADE: Grade = { saturation: 1, brightness: 1, warmth: 0 };

function c(key: ConditionKey, word: string, line: string, tone: ConditionTone, grade: Grade): Condition {
  return { key, word, line, tone, grade };
}

/**
 * The condition that matters most right now. Trouble the player must deal
 * with comes first, then the highs, then the everyday.
 */
export function conditionOf(i: ConditionInput): Condition {
  if (i.legal?.stage === 'jailed') {
    return c('locked-up', 'LOCKED UP', `Month ${i.legal.served} of ${i.legal.total} inside.`, 'bad', { saturation: 0.08, brightness: 0.8, warmth: -0.15 });
  }
  if (i.legal?.stage === 'fugitive') {
    return c('on-the-run', 'ON THE RUN', 'Every month, they might find you.', 'bad', { saturation: 0.5, brightness: 0.82, warmth: -0.4 });
  }
  if (i.mentalHealth < 25) {
    return c('burnt-out', 'BURNT OUT', 'Your head needs a break more than the music needs you.', 'bad', { saturation: 0.45, brightness: 0.84, warmth: -0.35 });
  }
  if (i.energy < 15) {
    return c('running-on-empty', 'RUNNING ON EMPTY', 'Rest up. Energy comes back while you’re away.', 'bad', { saturation: 0.55, brightness: 0.86, warmth: -0.25 });
  }
  if (i.money < 0 || i.behind) {
    return c('broke', 'BROKE', 'The bills are winning this month.', 'bad', { saturation: 0.5, brightness: 0.9, warmth: -0.1 });
  }
  if (i.bestChart === 1) {
    return c('number-one', 'NUMBER ONE', 'The top of the chart has your name on it.', 'good', { saturation: 1.16, brightness: 1.06, warmth: 0.4 });
  }
  if (i.bestChart !== null && i.bestChart <= 10) {
    return c('on-fire', 'ON FIRE', `#${i.bestChart} on the chart. Everyone’s playing it.`, 'good', { saturation: 1.12, brightness: 1.05, warmth: 0.3 });
  }
  if (i.viral) {
    return c('going-viral', 'GOING VIRAL', 'The internet found you this month.', 'good', { saturation: 1.12, brightness: 1.04, warmth: 0.25 });
  }
  if (i.controversies > 0) {
    return c('under-fire', 'UNDER FIRE', 'The internet has opinions. It’s waiting on yours.', 'bad', { saturation: 0.8, brightness: 0.94, warmth: -0.2 });
  }
  if (i.stars >= 5) {
    return c('superstar', 'SUPERSTAR', 'Everyone knows the name.', 'good', { saturation: 1.08, brightness: 1.03, warmth: 0.22 });
  }
  if (i.stars >= 4) {
    return c('a-list', 'A-LIST', 'Rooms go quiet when you walk in.', 'good', { saturation: 1.05, brightness: 1.02, warmth: 0.15 });
  }
  if (i.energy >= 80 && i.mentalHealth >= 60) {
    return c('full-tank', 'FULL TANK', 'Rested and ready. Go make something.', 'good', { saturation: 1.05, brightness: 1.02, warmth: 0.08 });
  }
  if (i.stars >= 1) {
    return c('on-the-rise', 'ON THE RISE', 'People are starting to know the name.', 'neutral', NEUTRAL_GRADE);
  }
  return c('unknown', 'UNKNOWN', 'Nobody knows you yet. That’s the fun part.', 'neutral', NEUTRAL_GRADE);
}

/**
 * The light actually put on the portrait. A real photo of the player never
 * gets the dark grades (nothing negative on a real face, ever): it shows the
 * highs, and stays as shot otherwise. The word and line still say how they are.
 */
export function portraitGrade(condition: Condition, realPhoto: boolean): Grade {
  if (realPhoto && condition.tone === 'bad') return NEUTRAL_GRADE;
  return condition.grade;
}

/**
 * The 4×5 color matrix (row-major, no offsets) for a grade: saturation
 * around Rec. 709 luminance, then warmth (red up and blue down, or the
 * reverse), then brightness.
 */
export function gradeMatrix(saturation: number, brightness: number, warmth: number): number[] {
  'worklet';
  const lr = 0.2126;
  const lg = 0.7152;
  const lb = 0.0722;
  const s = saturation;
  const sr = (1 - s) * lr;
  const sg = (1 - s) * lg;
  const sb = (1 - s) * lb;
  const kr = brightness * (1 + 0.09 * warmth);
  const kg = brightness * (1 + 0.02 * warmth);
  const kb = brightness * (1 - 0.1 * warmth);
  return [
    (sr + s) * kr, sg * kr, sb * kr, 0, 0,
    sr * kg, (sg + s) * kg, sb * kg, 0, 0,
    sr * kb, sg * kb, (sb + s) * kb, 0, 0,
    0, 0, 0, 1, 0,
  ];
}
