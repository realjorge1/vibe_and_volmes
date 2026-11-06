import type { IdentitySnapshot } from './identity';
import type { EndingDef, EndingId } from './life';

type EndingKind = EndingDef['kind'];
import type { IdentityLabel, LegacyTier } from './legacy';

/**
 * CAREER TITLES: BitLife-style ribbons, several per life. When a life ends,
 * every title its real history earned is awarded and kept forever on the
 * meta profile, so the collection (and the gaps in it) carries across lives.
 */

/** Everything a title can look at: the life as it ended. */
export interface CareerFacts {
  /** The career at its last week. */
  life: IdentitySnapshot;
  ending: { id: EndingId; kind: EndingKind };
  identity: IdentityLabel;
  legacyTier: LegacyTier;
  legacyTotal: number;
  /** 1 for a fresh start, 2 for a child of a past life, and so on. */
  generation: number;
  startAge: number;
  firstReleaseWeek: number | null;
  firstSignedWeek: number | null;
  /** Age when the first top-10 song came out. */
  firstTop10Age: number | null;
  firstNumber1Age: number | null;
  diamonds: number;
  /** Average critics' score over every release, when there were any. */
  avgCritics: number | null;
  leadRoles: number;
  halftime: boolean;
}

export type TitleRarity = 'common' | 'rare' | 'legendary';

export interface CareerTitleDef {
  id: string;
  label: string;
  /** What the title says about this life. */
  blurb: string;
  /** How to earn it, shown while it's still missing. */
  hint: string;
  /** Ionicons glyph. */
  icon: string;
  color: string;
  rarity: TitleRarity;
  test: (f: CareerFacts) => boolean;
}
