import type { Nomination } from '../../types/calendar';

/**
 * WHO IS WALKING IN TONIGHT.
 *
 * Award night used to start at the artist's own red carpet, alone. A real
 * night starts with the arrivals — everyone who is up for something — and
 * what makes that more than a guest list is knowing which of them you are
 * actually up against, and for what.
 *
 * Pure: the year's nominations and the world's fan counts in, the arrivals
 * out, the artist's competition first.
 */

export interface Arrival {
  name: string;
  npcId?: string;
  fans: number;
  /** Categories this artist is nominated in tonight. */
  categories: string[];
  /** The categories they share with the artist: who you are up against. */
  against: string[];
}

export interface ArrivalsSummary {
  /** Everyone else on the carpet: competition first, then by reach. */
  arrivals: Arrival[];
  /** How many categories the show hands out tonight. */
  categories: number;
  /** The artist's own nominations. */
  yours: string[];
}

export function arrivals(
  nominations: readonly Nomination[],
  fansOf: (npcId: string | undefined, name: string) => number
): ArrivalsSummary {
  const yours = nominations.filter((n) => n.nominees.some((x) => x.isPlayer)).map((n) => n.label);
  const mine = new Set(yours);
  const by = new Map<string, Arrival>();
  for (const n of nominations) {
    for (const x of n.nominees) {
      if (x.isPlayer) continue;
      const at = by.get(x.name) ?? { name: x.name, npcId: x.npcId, fans: fansOf(x.npcId, x.name), categories: [], against: [] };
      if (!at.categories.includes(n.label)) at.categories.push(n.label);
      if (mine.has(n.label) && !at.against.includes(n.label)) at.against.push(n.label);
      by.set(x.name, at);
    }
  }
  const list = [...by.values()].sort(
    (a, b) => b.against.length - a.against.length || b.fans - a.fans || a.name.localeCompare(b.name)
  );
  return { arrivals: list, categories: nominations.length, yours };
}
