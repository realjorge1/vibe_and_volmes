export type LuxuryCategory =
  | 'fashion'
  | 'jewelry'
  | 'watch'
  | 'car'
  | 'property'
  | 'jet'
  | 'party'
  | 'cosmetic'
  | 'security'
  | 'art';

/**
 * How loud the purchase is. Drives the fan-perception split:
 * the same chain reads as "finally made it" to stans and "money
 * changed them" to everyone else, weighted by the player's authenticity.
 */
export type FlexTone = 'tasteful' | 'flashy' | 'iconic';

export interface LuxuryItem {
  id: string;
  name: string;
  category: LuxuryCategory;
  cost: number;
  /** Raw status points contributed while owned. */
  statusValue: number;
  /** Career level required to buy. */
  levelReq: number;
  tone: FlexTone;
  /** First-person brag posted to the feed on purchase. */
  flexLine: string;
  /** Weekly cost of owning it: insurance, staff, storage, fuel. */
  upkeep: number;
  /** Clothes: what the piece does for the artist's look (systems/look/style). */
  wardrobe?: WardrobeInfo;
}

/**
 * An outfit in the wardrobe. Style is cosmetic and story only: it decides
 * best- or worst-dressed talk and what the posts say the artist wore,
 * never money or fans on its own.
 */
export interface WardrobeInfo {
  /** 0..10: how much it lifts the artist's style (a styling team is 0 but helps every look). */
  style: number;
  /** How the copy names it, after "in": "a rhinestone western set". */
  piece: string | { man: string; woman: string };
  /** Era looks it belongs to (data/eras/eraStyles): wearing it in that era reads as intentional. */
  vibes: readonly string[];
  /** Built for a red carpet (gowns, tuxes, couture). */
  carpet?: boolean;
  /** 0..1: daring pieces swing harder, best dressed or a meme. */
  risk?: number;
  /** A styling team: lifts every look instead of being worn. */
  stylist?: boolean;
}

export interface OwnedLuxury {
  itemId: string;
  boughtAtWeek: number;
  boughtAtCost: number;
}

// ─── Home ────────────────────────────────────────────────────────────────

export type HomeId =
  | 'childhood-bedroom'
  | 'shared-apartment'
  | 'own-place'
  | 'penthouse'
  | 'mansion';

export interface HomeDef {
  id: HomeId;
  label: string;
  /** How the story refers to it, lowercase: "your penthouse". */
  title: string;
  blurb: string;
  /**
   * The economy's lifestyle tier while living here, which sets the weekly
   * lifestyle burn (rent, bills, living). Moving home is how that tier moves.
   */
  lifestyleTier: number;
  /** Applied every week the artist lives here. */
  weekly: { mentalHealth: number; energy: number; isolation?: number };
  /** Owning any of these luxury items is the deed. */
  requiresItem?: string[];
  /** Written into the Deck on moving in. */
  moveInLine: string;
}

export interface StatusTier {
  min: number;
  label: string;
  color: string;
}

export interface PurchaseResult {
  ok: boolean;
  reason?: 'funds' | 'level' | 'owned' | 'missing';
  item?: LuxuryItem;
  /** Net status after the buy. */
  statusAfter?: number;
  /** Public verdict the internet rendered. */
  verdict?: 'made-it' | 'humble' | 'changed' | 'plant' | 'iconic';
}
