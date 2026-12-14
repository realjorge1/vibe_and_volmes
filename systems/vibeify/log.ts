import type { Track } from '../../types/music';
import { useMusicStore } from '../../store/musicStore';
import { usePlayerStore } from '../../store/playerStore';
import { perTrackOf, weeklyStreamsOf } from './stats';

/**
 * Banking the month. The week engine calls this at the END of the month's
 * turnover — after the charts have been recomputed AND after everything else
 * that moves the artist's numbers has run — so Vibeify's graph is a record of
 * what actually happened rather than a guess made from a snapshot taken
 * halfway through.
 *
 * It is deliberately next to `recordMonthStats` in the week engine: the two
 * are the game's only month's-numbers records and they must agree.
 */

/** Write this month's streaming into the log. */
export function logStreamingWeek(week: number, discography: readonly Track[]): void {
  const fans = usePlayerStore.getState().player?.stats.fans ?? 0;
  useMusicStore.getState().logStreamWeek({
    week,
    streams: weeklyStreamsOf(discography),
    followers: Math.max(0, Math.round(fans)),
    perTrack: perTrackOf(discography),
  });
}
