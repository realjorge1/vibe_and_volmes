/**
 * Progressive disclosure, pure: which parts of the game a career has grown
 * into. A part appears the first time it has something to offer and then
 * stays (store/guideStore keeps what has been revealed), so a new player
 * isn't shown a label they can't sign or a business they can't afford.
 */

export type RevealId = 'business' | 'mogul';

export interface DisclosureFacts {
  fans: number;
  hasContract: boolean;
  pastContracts: number;
  labelOffers: number;
  crossoverOffers: number;
  crossoverDeals: number;
  activeControversies: number;
  interviewPending: boolean;
  onTour: boolean;
  toursDone: number;
  /** Rivals with real heat (intensity over 5). */
  rivals: number;
  ownsLabel: boolean;
  ventures: number;
  /** The label passes canStartLabel (fame and the money for it). */
  canStartLabel: boolean;
  /** At least one business is open to them and affordable. */
  canStartVenture: boolean;
  /**
   * Is the late game in this build at all (`mogulEmpire`)? Passed in rather
   * than read here, so this module stays pure. False never reveals Mogul, so
   * nothing in the UI can route to it.
   */
  mogulEnabled: boolean;
}

/** Fans at which a career is a real act: tours and the business side matter. */
export const BUSINESS_FANS = 10_000;

/** Empire · Business: the label deal, tours, press, PR and rivals. */
function businessDue(f: DisclosureFacts): boolean {
  return (
    f.hasContract ||
    f.pastContracts > 0 ||
    f.labelOffers > 0 ||
    f.crossoverOffers > 0 ||
    f.crossoverDeals > 0 ||
    f.activeControversies > 0 ||
    f.interviewPending ||
    f.onTour ||
    f.toursDone > 0 ||
    f.rivals > 0 ||
    f.fans >= BUSINESS_FANS
  );
}

/** Empire · Mogul: a label of their own and businesses, once one is in reach. */
function mogulDue(f: DisclosureFacts): boolean {
  // The late game, behind its own build switch as well as its reveal.
  if (!f.mogulEnabled) return false;
  return f.ownsLabel || f.ventures > 0 || f.canStartLabel || f.canStartVenture;
}

/** Every part the career has grown into right now. */
export function revealsDue(f: DisclosureFacts): RevealId[] {
  const out: RevealId[] = [];
  if (businessDue(f)) out.push('business');
  if (mogulDue(f)) out.push('mogul');
  return out;
}
