import type { ReleaseResult } from '../../types/music';

/**
 * Seams for the playtest bot: how it releases a song, and extra numbers it
 * tracks each week and at the end of a career. Kept apart from the bot so
 * new systems can plug in their own behavior and counters.
 */
export const botHooks: {
  /** Put a song out the way a player would. Defaults to a quick drop. */
  release?: () => ReleaseResult | null;
  /** Called once a week after the bot's business; add counters to `extra`. */
  week?: (extra: Record<string, number>) => void;
  /** Called when a career ends; add final counters to `extra`. */
  end?: (extra: Record<string, number>) => void;
} = {};
