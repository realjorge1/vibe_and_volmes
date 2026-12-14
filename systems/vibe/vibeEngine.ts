/**
 * Vibe signals: the game noticing what you actually do.
 *
 * Decisions are not the only thing a player tells the game about themselves.
 * Which beat they swiped to, what they bought, how they spent a free night,
 * whether they went home — all of it is a signal, and none of it is a choice
 * the game ever asked them to make.
 *
 * Those signals are tagged and counted. Three things come of that, and the
 * order matters: the stats drift quietly, the world starts describing the
 * artist in the words their own behaviour earned, and the events that come
 * round begin to look like the life being lived.
 *
 * The drift is deliberately small and capped. This layer is meant to colour
 * a career, not to play it — a player who keeps making good decisions should
 * never be beaten by a system they cannot see.
 *
 * Pure. The counting and the store glue live in store/vibeStore.
 */

export type VibeTag =
  | 'night-owl'
  | 'grinder'
  | 'homebody'
  | 'big-spender'
  | 'careful'
  | 'generous'
  | 'petty'
  | 'flashy'
  | 'private'
  | 'loud'
  | 'romantic'
  | 'loner'
  | 'reckless'
  | 'disciplined';

export interface VibeTagInfo {
  /** How the recap names it. */
  label: string;
  /** What living this way slowly does to an artist, per month at full tilt. */
  drift: { stat: string; delta: number }[];
}

export const VIBE_TAGS: Record<VibeTag, VibeTagInfo> = {
  'night-owl': {
    label: 'Night Owl',
    drift: [
      { stat: 'creativity', delta: 1.2 },
      { stat: 'energy', delta: -1.1 },
      { stat: 'discipline', delta: -0.8 },
    ],
  },
  grinder: {
    label: 'Grinder',
    drift: [
      { stat: 'discipline', delta: 1.4 },
      { stat: 'talent', delta: 0.7 },
      { stat: 'mentalHealth', delta: -0.7 },
    ],
  },
  homebody: {
    label: 'Homebody',
    drift: [
      { stat: 'mentalHealth', delta: 1.2 },
      { stat: 'energy', delta: 0.9 },
      { stat: 'charisma', delta: -0.7 },
    ],
  },
  'big-spender': {
    label: 'Big Spender',
    drift: [
      { stat: 'charisma', delta: 1.0 },
      { stat: 'authenticity', delta: -0.9 },
    ],
  },
  careful: {
    label: 'Careful',
    drift: [
      { stat: 'discipline', delta: 1.0 },
      { stat: 'charisma', delta: -0.4 },
    ],
  },
  generous: {
    label: 'Generous',
    drift: [
      { stat: 'reputation', delta: 1.0 },
      { stat: 'fanLoyalty', delta: 0.8 },
    ],
  },
  petty: {
    label: 'Petty',
    drift: [
      { stat: 'reputation', delta: -1.0 },
      { stat: 'authenticity', delta: 0.6 },
    ],
  },
  flashy: {
    label: 'Flashy',
    drift: [
      { stat: 'charisma', delta: 1.1 },
      { stat: 'authenticity', delta: -0.8 },
    ],
  },
  private: {
    label: 'Private',
    drift: [
      { stat: 'mentalHealth', delta: 1.0 },
      { stat: 'fans', delta: 0 },
      { stat: 'authenticity', delta: 0.6 },
    ],
  },
  loud: {
    label: 'Loud Online',
    drift: [
      { stat: 'charisma', delta: 0.9 },
      { stat: 'mentalHealth', delta: -0.8 },
    ],
  },
  romantic: {
    label: 'Romantic',
    drift: [
      { stat: 'mentalHealth', delta: 1.1 },
      { stat: 'writing', delta: 0.8 },
    ],
  },
  loner: {
    label: 'Loner',
    drift: [
      { stat: 'creativity', delta: 1.0 },
      { stat: 'charisma', delta: -0.9 },
    ],
  },
  reckless: {
    label: 'Reckless',
    drift: [
      { stat: 'authenticity', delta: 1.0 },
      { stat: 'reputation', delta: -0.8 },
      { stat: 'mentalHealth', delta: -0.5 },
    ],
  },
  disciplined: {
    label: 'Disciplined',
    drift: [
      { stat: 'discipline', delta: 1.3 },
      { stat: 'creativity', delta: -0.4 },
    ],
  },
};

export type VibeCounts = Partial<Record<VibeTag, number>>;

/** Below this many signals in a month, nothing has been established. */
export const MIN_SIGNALS = 4;

/** No stat may move more than this from drift alone in one month. */
export const MAX_MONTHLY_DRIFT = 2;

/** The two tags that most describe this month, strongest first. */
export function dominantTags(counts: VibeCounts, max = 2): VibeTag[] {
  const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
  if (total < MIN_SIGNALS) return [];
  return (Object.keys(counts) as VibeTag[])
    .filter((t) => (counts[t] ?? 0) > 0)
    .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0))
    .slice(0, max);
}

/**
 * What a month of living like this does, as stat deltas. Each tag pulls in
 * proportion to its share of the month's signals, and the result is clamped
 * so no single month can be more than a nudge.
 */
export function monthlyDrift(counts: VibeCounts): { stat: string; delta: number }[] {
  const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
  if (total < MIN_SIGNALS) return [];

  const sums: Record<string, number> = {};
  for (const tag of Object.keys(counts) as VibeTag[]) {
    const n = counts[tag] ?? 0;
    if (n <= 0) continue;
    const share = n / total;
    for (const d of VIBE_TAGS[tag].drift) {
      if (!d.delta) continue;
      sums[d.stat] = (sums[d.stat] ?? 0) + d.delta * share;
    }
  }

  return Object.entries(sums)
    .map(([stat, delta]) => ({
      stat,
      delta: Math.max(-MAX_MONTHLY_DRIFT, Math.min(MAX_MONTHLY_DRIFT, Math.round(delta * 10) / 10)),
    }))
    .filter((d) => Math.abs(d.delta) >= 0.1);
}

/** "Night Owl · Big Spender" — the one line the player ever sees of this. */
export function vibeLine(tags: VibeTag[]): string | null {
  if (tags.length === 0) return null;
  return `This month you were: ${tags.map((t) => VIBE_TAGS[t].label).join(' · ')}`;
}

/**
 * How much more likely an event tagged like this is, given how the artist has
 * been living. Bounded tightly: the world leans towards you, it does not
 * corner you.
 */
export function vibeBias(eventTags: readonly string[], counts: VibeCounts): number {
  const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
  if (total < MIN_SIGNALS || eventTags.length === 0) return 1;
  let share = 0;
  for (const tag of eventTags) {
    if (tag in VIBE_TAGS) share += (counts[tag as VibeTag] ?? 0) / total;
  }
  return 1 + Math.min(0.6, share * 0.8);
}
