import type { IdentitySnapshot } from './identity';

/**
 * THE WEEKLY CHALLENGE.
 *
 * One challenge per real-world week (Monday 00:00 UTC to the next), the same
 * for every player and picked offline from a fixed schedule. It runs inside
 * whatever life the player is living: progress counts from the moment the
 * week began for this artist, so a newcomer and a superstar can both finish
 * it in a normal week of play. Finishing weeks in a row builds a streak that
 * survives retirement (it lives on the meta profile).
 */

/** How far a step has come: `have` out of `need`. */
export interface StepProgress {
  have: number;
  need: number;
}

export interface WeeklyStep {
  /** What to do. A function when the target scales with the career. */
  label: string | ((base: IdentitySnapshot) => string);
  /**
   * Progress against `base`, the career as it stood when the week began for
   * this artist. Targets can scale with it (fame, money).
   */
  progress: (now: IdentitySnapshot, base: IdentitySnapshot) => StepProgress;
}

export type WeeklyTheme = 'music' | 'live' | 'life' | 'social' | 'money' | 'people' | 'identity' | 'mixed';

export interface WeeklyChallengeDef {
  id: string;
  title: string;
  /** One line of flavor. */
  blurb: string;
  /** Ionicons glyph. */
  icon: string;
  color: string;
  theme: WeeklyTheme;
  /** Three steps, easiest first. */
  steps: WeeklyStep[];
}

/** This life's run at the current week's challenge. */
export interface WeeklyRun {
  /** Real-world week index (weeks since a Monday, UTC). */
  index: number;
  id: string;
  /** The career when the week began for this artist. */
  base: IdentitySnapshot;
  /** Steps stay done once done. */
  done: boolean[];
  /** The game week it started in. */
  startedWeek: number;
  /** Real time it was finished, or null. */
  completedAt: number | null;
}

/** One finished week, kept on the meta profile. */
export interface WeeklyRecord {
  index: number;
  id: string;
  artistName: string;
  at: number;
}

/** Account-wide: weeks finished in a row, across every life. */
export interface WeeklyStreak {
  /** Weeks in a row, ending with `lastIndex`. */
  count: number;
  best: number;
  /** The last real week finished, or null. */
  lastIndex: number | null;
  /** Weekly challenges finished, ever. */
  total: number;
  /** The most recent finished weeks, newest first. */
  history: WeeklyRecord[];
}
