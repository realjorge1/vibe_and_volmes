import { FAME_LEVELS } from '../../constants/gameConfig';
import { getFameLevel } from '../../utils/statHelpers';
import { clamp } from '../../utils/random';

/**
 * FAME STARS: the one fame meter the whole world reacts to.
 *
 * The ten fame tiers (constants/gameConfig FAME_LEVELS) read as five stars in
 * half steps, the way The Sims shows celebrity: nobody knows you at zero,
 * Rising Star is two and a half, Superstar four, and Legend is the only way
 * to the fifth. Pure.
 */

/** Stars for each FAME_LEVELS index. Legend jumps to the full five. */
export const STARS_BY_LEVEL: readonly number[] = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5];

export type StarGlyph = 'full' | 'half' | 'empty';

export interface FameStarsView {
  level: number;
  stars: number;
  label: string;
  color: string;
  /** The next tier, or null at Legend. */
  next: { level: number; label: string; minFans: number; stars: number } | null;
  /** 0..1 toward the next tier, on a log scale of fans. */
  progress: number;
}

export function starsForLevel(level: number): number {
  return STARS_BY_LEVEL[clamp(Math.round(level), 0, STARS_BY_LEVEL.length - 1)];
}

export function fameStars(fans: number): FameStarsView {
  const tier = getFameLevel(fans);
  const nextTier = FAME_LEVELS[tier.level + 1];
  const lo = Math.log10(Math.max(1, tier.minFans));
  const hi = nextTier ? Math.log10(nextTier.minFans) : lo;
  const progress = nextTier ? clamp((Math.log10(Math.max(1, fans)) - lo) / (hi - lo), 0, 1) : 1;
  return {
    level: tier.level,
    stars: starsForLevel(tier.level),
    label: tier.label,
    color: tier.color,
    next: nextTier
      ? { level: nextTier.level, label: nextTier.label, minFans: nextTier.minFans, stars: starsForLevel(nextTier.level) }
      : null,
    progress,
  };
}

/** Five glyphs for `stars` (half steps). */
export function starGlyphs(stars: number): StarGlyph[] {
  return [0, 1, 2, 3, 4].map((i) => (stars >= i + 1 ? 'full' : stars >= i + 0.5 ? 'half' : 'empty'));
}

/** "★★½" style text, for notifications and the Deck. */
export function starText(stars: number): string {
  const full = Math.floor(stars);
  return `${'★'.repeat(full)}${stars - full >= 0.5 ? '½' : ''}` || '☆';
}
