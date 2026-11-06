import type { RoleTier } from '../data/crossover/crossover';

/**
 * The career outside music: offers waiting on an answer, brand deals
 * running, a role being filmed, the credits so far, and the halftime show.
 */

export type CrossoverOfferKind = 'brand' | 'role' | 'halftime';

export interface CrossoverOffer {
  id: string;
  kind: CrossoverOfferKind;
  /** Week it came in. */
  week: number;
  /** Last week it can be accepted. */
  expiresWeek: number;
  /** Brand offers: data/crossover BRANDS id. */
  brandId?: string;
  /** Role offers: the tier and the project. */
  tier?: RoleTier;
  project?: string;
  /** Brand: weekly fee. Role: the whole fee. Halftime: none (it's the stage). */
  fee: number;
  /** How long it runs (deal weeks, filming weeks). */
  weeks: number;
}

export interface BrandDeal {
  id: string;
  brandId: string;
  startWeek: number;
  endWeek: number;
  weeklyFee: number;
  /** Ended early by the morality clause. */
  dropped?: boolean;
}

export interface FilmingRole {
  id: string;
  tier: RoleTier;
  project: string;
  startWeek: number;
  wrapWeek: number;
  fee: number;
}

export interface ActingCredit {
  tier: RoleTier;
  project: string;
  week: number;
  /** 0..100: how the critics took it. */
  review: number;
}

export interface HalftimeBooking {
  /** The week of the game. */
  week: number;
  played: boolean;
}
