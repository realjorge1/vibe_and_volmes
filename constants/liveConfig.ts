/**
 * Real-time "living world" tuning. The weekly sim is unchanged; this layer
 * runs on a wall clock the moment the app regains focus.
 */
export const LIVE_CONFIG = {
  /** Full 0→100 energy recharge time. ~5 hours, per the brief. */
  ENERGY_FULL_RECHARGE_MS: 5 * 60 * 60 * 1000,
  ENERGY_MAX: 100,

  /**
   * Only narrate "while you were away" once the player has actually been
   * gone a meaningful beat. Below this it's just an app re-focus.
   */
  AWAY_REPORT_MIN_MS: 12 * 60 * 1000, // 12 minutes

  /**
   * The world keeps moving while you're gone, but it doesn't run away
   * from you — passive drift is capped at this much elapsed time.
   */
  AWAY_SIM_CAP_MS: 18 * 60 * 60 * 1000, // 18 hours of effective drift

  /** Ambient posts injected at the top of the feed per away report. */
  AWAY_AMBIENT_POSTS_MIN: 3,
  AWAY_AMBIENT_POSTS_MAX: 6,

  /**
   * The *living world* (NPC life engine) keeps simulating while you're gone.
   * This much real time maps to one in-world week of idle catch-up, so coming
   * back after a while genuinely moves rivals, relationships and trends.
   */
  AWAY_WORLD_WEEK_MS: 6 * 60 * 60 * 1000, // ~6h away ≈ one world week
  /**
   * Cap on how many weeks the world advances per return: a long absence should
   * evolve the world meaningfully without making it unrecognizable.
   */
  AWAY_WORLD_WEEKS_MAX: 8,

  /** Passive fan drift the world generates, per effective hour away. */
  PASSIVE_FAN_PER_HOUR_BASE: 14,

  /** Toasts auto-expire after this long on screen. */
  NOTIFICATION_TTL_MS: 6500,
  /** Hard cap on the visible toast stack. */
  NOTIFICATION_MAX: 6,
} as const;

/**
 * ENERGY: what paces a life, Duolingo style. Every month and every big move
 * spends from one bar, the bar refills on the real clock, and at zero the
 * calendar waits for you. Reading, answering your inbox, the phone and your
 * story never cost anything, so running out ends a session rather than
 * locking you out of your own game.
 *
 * At these numbers a full bar is ten months of just tapping, or about three
 * to four months played properly (a song, a couple of activities). The bar
 * refills in five hours, so the fastest a 60-year life can possibly go is a
 * few weeks, and a normal one takes a few months.
 */
export const ENERGY_COST = {
  /** Moving to the next month, once the ramp below has run its course. */
  advance: 10,
  /** The first in-game year costs nothing to move through, so a first sitting has room to hook. */
  freeMonths: 12,
  /**
   * Months over which the cost of a month climbs from nothing to `advance`.
   *
   * It used to step straight from 0 to the full cost the moment the free year
   * ended, which is the worst possible moment for it: the player has just got
   * invested, and the game goes from "one tap a month" to "ten taps then come
   * back in five hours" between one month and the next. Ramping it over the
   * second year means the pace arrives gradually enough to be a rhythm rather
   * than a wall.
   */
  rampMonths: 12,
  /** A one-tap song. Dearer than a real one on purpose. */
  quickDrop: 30,
  /** A song you actually recorded: you did the work already. */
  song: 10,
  /** A song finished without a vocal take. */
  songNoTake: 25,
} as const;

/**
 * What moving on from `week` costs: nothing for the first year, then climbing
 * to the full price across the second, then flat for the rest of the life.
 */
export function advanceEnergyCost(week: number): number {
  const { freeMonths, rampMonths, advance } = ENERGY_COST;
  if (week <= freeMonths) return 0;
  const into = week - freeMonths;
  if (into >= rampMonths) return advance;
  // Round up so the first paid month still costs something.
  return Math.max(1, Math.ceil((advance * into) / rampMonths));
}
