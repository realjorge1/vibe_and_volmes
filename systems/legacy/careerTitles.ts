import type { CareerFacts, CareerTitleDef, TitleRarity } from '../../types/titles';
import { CAREER_TITLES } from '../../data/legacy/careerTitles';

/**
 * Career titles, pure: which ones a finished life earned, and the
 * collection across lives. The facts come from systems/legacy/careerFacts.
 */

const RANK: Record<TitleRarity, number> = { legendary: 0, rare: 1, common: 2 };

/** Every title a finished life earned, rarest first. */
export function awardTitles(f: CareerFacts, pool: readonly CareerTitleDef[] = CAREER_TITLES): CareerTitleDef[] {
  return pool
    .filter((t) => {
      try {
        return t.test(f);
      } catch {
        return false;
      }
    })
    .sort((a, b) => RANK[a.rarity] - RANK[b.rarity]);
}

export interface CollectionEntry {
  def: CareerTitleDef;
  /** Lives that earned it. */
  count: number;
}

/** The whole collection, earned first (rarest first), then the missing ones. */
export function titleCollection(
  earned: Partial<Record<string, number>>,
  pool: readonly CareerTitleDef[] = CAREER_TITLES
): { have: CollectionEntry[]; missing: CollectionEntry[] } {
  const all = pool.map((def) => ({ def, count: earned[def.id] ?? 0 }));
  const byRank = (a: CollectionEntry, b: CollectionEntry) => RANK[a.def.rarity] - RANK[b.def.rarity];
  return {
    have: all.filter((e) => e.count > 0).sort(byRank),
    missing: all.filter((e) => e.count === 0).sort(byRank),
  };
}
