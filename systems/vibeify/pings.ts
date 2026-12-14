import type { Track } from '../../types/music';
import { useMusicStore } from '../../store/musicStore';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { artistStats, playlistPush, songStats } from './stats';

/**
 * WHAT VIBEIFY PINGS ABOUT.
 *
 * Only the artist's own music, and only when a number actually crossed a
 * line this month: a plays milestone on a song, a listener milestone, a
 * playlist picking something up, or the month turning around after a slide.
 * Pure read of the stores; the notification layer decides whether to deliver.
 *
 * Every line is written from a number the simulation produced, so Vibeify
 * never congratulates the artist for something that did not happen — and it
 * says plainly when a month went the other way.
 */

export interface VibeifyPing {
  title: string;
  body: string;
  tab: 'home' | 'artist' | 'stats';
  trackId?: string;
}

/** The plays a song gets a ping for crossing. */
const PLAY_MARKS: readonly number[] = [
  1_000, 10_000, 100_000, 500_000, 1_000_000, 5_000_000, 10_000_000, 50_000_000, 100_000_000, 1_000_000_000,
];

/** The monthly-listener counts worth a ping. */
const LISTENER_MARKS: readonly number[] = [
  100, 1_000, 10_000, 50_000, 100_000, 500_000, 1_000_000, 5_000_000, 10_000_000,
];

function marked(now: number, before: number, marks: readonly number[]): number | null {
  for (let i = marks.length - 1; i >= 0; i--) {
    if (now >= marks[i] && before < marks[i]) return marks[i];
  }
  return null;
}

function pretty(n: number): string {
  if (n >= 1_000_000_000) return `${n / 1_000_000_000} billion`;
  if (n >= 1_000_000) return `${n / 1_000_000} million`;
  if (n >= 1_000) return `${n / 1_000}K`;
  return String(n);
}

/** A song's total plays before this month, from the log. */
function playsBefore(track: Track, thisMonth: number): number {
  return Math.max(0, track.totalStreams - thisMonth);
}

/**
 * Everything Vibeify could ping about right now, most worth saying first.
 * The notification layer takes the top one.
 */
export function vibeifyMilestones(): VibeifyPing[] {
  const player = usePlayerStore.getState().player;
  if (!player) return [];
  const music = useMusicStore.getState();
  const week = useGameStore.getState().week;
  if (music.discography.length === 0) return [];

  const stats = artistStats({
    discography: music.discography,
    log: music.streamWeeks,
    chartHistory: music.chartHistory,
    week,
    fans: player.stats.fans,
    fanLoyalty: player.stats.fanLoyalty,
    totalStreams: music.totalStreams,
  });
  const rows = songStats(music.discography, music.streamWeeks, week);
  const out: VibeifyPing[] = [];

  // A song crossing a plays milestone is the loudest thing the app can say.
  for (const row of rows) {
    const mark = marked(row.track.totalStreams, playsBefore(row.track, row.streams), PLAY_MARKS);
    if (mark !== null) {
      out.push({
        title: `${pretty(mark)} plays`,
        body: `"${row.track.title}" just passed ${pretty(mark)} plays on Vibeify.`,
        tab: 'stats',
        trackId: row.track.id,
      });
    }
  }

  // Monthly listeners crossing one.
  if (stats.listenersBefore !== null) {
    const mark = marked(stats.listeners, stats.listenersBefore, LISTENER_MARKS);
    if (mark !== null) {
      out.push({
        title: `${pretty(mark)} monthly listeners`,
        body: `${player.artistName} is being played by more people than ever. See where they are.`,
        tab: 'stats',
      });
    }
  }

  // A playlist getting behind a new song.
  const pushed = rows.find((r) => r.trend === 'new' && r.playlistPush >= 55);
  if (pushed) {
    out.push({
      title: 'Added to a playlist',
      body: `"${pushed.track.title}" is on Fresh Drop this month.`,
      tab: 'artist',
      trackId: pushed.track.id,
    });
  }

  // The month turning around, or sliding. Both are worth knowing.
  if (stats.streamsChange !== null && Math.abs(stats.streamsChange) >= 0.25 && rows.some((r) => r.streams > 0)) {
    const up = stats.streamsChange > 0;
    out.push({
      title: up ? 'Your streams are up' : 'Your streams are down',
      body: up
        ? `${Math.round(stats.streamsChange * 100)}% more plays than last month.`
        : `${Math.round(Math.abs(stats.streamsChange) * 100)}% fewer plays than last month. See which songs are sliding.`,
      tab: 'stats',
    });
  }

  return out;
}

/** True when any playlist is behind this song hard enough to say so. */
export function onPlaylist(track: Track): boolean {
  return playlistPush(track) >= 55;
}
