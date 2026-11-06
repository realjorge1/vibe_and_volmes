import type { RevealId } from './disclosure';

/**
 * Hints, pure: the one hint a screen shows right now, if any. Content is in
 * data/guide/hints.ts; what has been closed lives on the meta profile.
 */

export type HintScreen = 'deck' | 'studio' | 'life' | 'empire' | 'story' | 'you';

export interface HintFacts {
  week: number;
  releases: number;
  /** Decisions still open on the Deck this week. */
  pendingCount: number;
  /** Parts of the game revealed during play (not on a career that already had them). */
  newReveals: RevealId[];
}

export interface HintDef {
  id: string;
  screen: HintScreen;
  /** Ionicons glyph. */
  icon: string;
  text: string;
  /** Shown only while this holds. */
  when: (f: HintFacts) => boolean;
}

/** The first hint for this screen that applies and hasn't been closed. */
export function hintFor(screen: HintScreen, facts: HintFacts, seen: readonly string[], pool: readonly HintDef[]): HintDef | null {
  for (const h of pool) {
    if (h.screen !== screen || seen.includes(h.id)) continue;
    if (h.when(facts)) return h;
  }
  return null;
}
