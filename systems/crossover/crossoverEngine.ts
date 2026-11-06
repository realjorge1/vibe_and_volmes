import type { CrossoverOffer } from '../../types/crossover';
import type { PlayerStats } from '../../types/player';
import { BRANDS, PROJECTS, ROLE_TIERS, type BrandDef, type RoleTierDef } from '../../data/crossover/crossover';
import { clamp } from '../../utils/random';

/**
 * Crossover, as pure math: what a brand or a studio pays, how often the
 * phone rings, which offer it is, and how the critics take a performance.
 * Glue (paying, filming, the Deck) lives in crossoverTick.ts.
 */

function priced(base: number, perFan: number, cap: number, fans: number, feeMult: number): number {
  return Math.round((Math.min(cap, base + Math.max(0, fans) * perFan) * feeMult) / 100) * 100;
}

/** A brand's weekly fee for this artist. */
export function brandFee(b: BrandDef, fans: number, feeMult = 1): number {
  return priced(b.base, b.perFan, b.cap, fans, feeMult);
}

/** A role's whole fee for this artist. */
export function roleFee(t: RoleTierDef, fans: number, feeMult = 1): number {
  return priced(t.base, t.perFan, t.cap, fans, feeMult);
}

/**
 * Chance a new offer comes in this week (before the agent's multiplier).
 * Tuned with the playtest bot: a long, famous career sees a handful of
 * brand deals and roles, not one every month.
 */
export function offerChance(fameLevel: number): number {
  if (fameLevel < 4) return 0;
  return [0, 0, 0, 0, 0.02, 0.03, 0.045, 0.055, 0.065, 0.075][Math.min(9, fameLevel)];
}

export interface OfferContext {
  week: number;
  fans: number;
  fameLevel: number;
  reputation: number;
  actingCred: number;
  /** Brands the artist is already with (no double offers). */
  activeBrandIds: string[];
  /** Brands that dropped the artist (they don't call back). */
  burnedBrandIds: string[];
  filming: boolean;
  pendingKinds: string[];
  feeMult: number;
}

/** Offers stay on the table this long. */
export const OFFER_WEEKS = 2;

/**
 * The offer that comes in, if one does: a brand that fits the artist's fame
 * and image, or a role at the tier their acting credibility allows.
 */
export function pickOffer(ctx: OfferContext, rng: () => number = Math.random): CrossoverOffer | null {
  const brands = BRANDS.filter(
    (b) =>
      ctx.fameLevel >= b.minFame &&
      !ctx.activeBrandIds.includes(b.id) &&
      !ctx.burnedBrandIds.includes(b.id) &&
      // Prestige houses want a clean name.
      (!b.prestige || ctx.reputation >= 55)
  );
  const tiers = ROLE_TIERS.filter((t) => ctx.fameLevel >= t.minFame && ctx.actingCred >= t.minCred);
  const canBrand = brands.length > 0 && !ctx.pendingKinds.includes('brand');
  const canRole = tiers.length > 0 && !ctx.filming && !ctx.pendingKinds.includes('role');
  if (!canBrand && !canRole) return null;
  const kind = canBrand && (!canRole || rng() < 0.6) ? 'brand' : 'role';
  const id = `offer-${ctx.week}-${Math.floor(rng() * 1e6)}`;
  if (kind === 'brand') {
    // The biggest names that will have you are likeliest to call.
    const b = brands[Math.min(brands.length - 1, Math.floor(Math.pow(rng(), 0.6) * brands.length))];
    return { id, kind, week: ctx.week, expiresWeek: ctx.week + OFFER_WEEKS, brandId: b.id, fee: brandFee(b, ctx.fans, ctx.feeMult), weeks: b.weeks };
  }
  const t = tiers[tiers.length - 1 - (rng() < 0.35 && tiers.length > 1 ? 1 : 0)];
  const projects = PROJECTS[t.tier];
  return {
    id,
    kind,
    week: ctx.week,
    expiresWeek: ctx.week + OFFER_WEEKS,
    tier: t.tier,
    project: projects[Math.floor(rng() * projects.length)],
    fee: roleFee(t, ctx.fans, ctx.feeMult),
    weeks: t.weeks,
  };
}

export type Review = 'acclaimed' | 'solid' | 'panned';

/** 0..100: how the critics take the performance. Leads are judged harder. */
export function reviewScore(
  stats: Pick<PlayerStats, 'charisma' | 'creativity' | 'discipline'>,
  actingCred: number,
  tier: 'cameo' | 'supporting' | 'lead',
  rng: () => number = Math.random
): number {
  const base = stats.charisma * 0.35 + stats.creativity * 0.15 + stats.discipline * 0.1 + actingCred * 0.4;
  const pressure = tier === 'lead' ? 8 : tier === 'supporting' ? 3 : 0;
  return Math.round(clamp(base - pressure + (rng() - 0.5) * 34, 0, 100));
}

export function reviewOf(score: number): Review {
  return score >= 70 ? 'acclaimed' : score >= 42 ? 'solid' : 'panned';
}

/** Acting credibility a finished role earns (or costs). */
export function credGain(tier: 'cameo' | 'supporting' | 'lead', review: Review): number {
  const base = tier === 'lead' ? 18 : tier === 'supporting' ? 12 : 6;
  return review === 'acclaimed' ? base : review === 'solid' ? Math.round(base * 0.6) : -Math.round(base * 0.5);
}
