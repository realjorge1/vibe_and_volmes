import type { ChartEntry, StreamWeek, Track } from '../../types/music';
import { clamp } from '../../utils/random';

/**
 * VIBEIFY'S NUMBERS.
 *
 * Everything the streaming app says about the artist, derived from the
 * simulation and nothing else: how many plays a month really brought, how
 * many people that is, which songs are still climbing and which ones are
 * sliding. Pure — no stores, no clock, no randomness — so the graph and the
 * arrows can be tested against a known career.
 *
 * The honest part is the decline. A song's plays fade on the release curve
 * whether anyone is looking or not, so Vibeify reports the fall with the same
 * weight it reports the rise: the monthly number, the change against last
 * month, and a word for what is happening to each song.
 */

/**
 * How many months of streaming the save keeps. Two years is plenty for every
 * graph in the app and costs a few kilobytes.
 */
export const STREAM_LOG_WEEKS = 24 * 2;

/** A song the engine froze: it keeps a steady trickle, nobody is finding it. */
const FROZEN: ReadonlySet<Track['status']> = new Set(['classic']);

/**
 * A song's plays this month, as the weekly engine left them. Forgotten songs
 * are off the platform's radar; a classic keeps the steady number it settled
 * on (see systems/charts/chartEngine, which stops stepping both).
 */
export function liveWeekly(track: Pick<Track, 'status' | 'weeklyStreams'>): number {
  if (track.status === 'forgotten') return 0;
  return Math.max(0, Math.round(track.weeklyStreams));
}

/** Every song's plays this month. */
export function weeklyStreamsOf(discography: readonly Track[]): number {
  return discography.reduce((sum, t) => sum + liveWeekly(t), 0);
}

/** Per-song plays this month, for the streaming log. */
export function perTrackOf(discography: readonly Track[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of discography) {
    const n = liveWeekly(t);
    if (n > 0) out[t.id] = n;
  }
  return out;
}

export interface SeriesPoint {
  week: number;
  streams: number;
  followers: number;
  /** True when this month came from the log rather than the chart history. */
  logged: boolean;
}

/**
 * The monthly streaming graph: the log where it exists, and for the months
 * before it (a save from an older build) the chart history, which carries
 * every charting song's plays week by week. Oldest first.
 */
export function buildSeries(
  log: readonly StreamWeek[],
  chartHistory: readonly ChartEntry[],
  through: number,
  months = 12
): SeriesPoint[] {
  const logged = new Map<number, StreamWeek>();
  for (const w of log) logged.set(w.week, w);

  const derived = new Map<number, number>();
  for (const e of chartHistory) {
    if (logged.has(e.week)) continue;
    derived.set(e.week, (derived.get(e.week) ?? 0) + Math.max(0, e.streams));
  }

  const weeks = [...new Set([...logged.keys(), ...derived.keys()])]
    .filter((w) => w <= through)
    .sort((a, b) => a - b);
  if (weeks.length === 0) return [];

  const first = Math.max(weeks[0], through - months + 1);
  const out: SeriesPoint[] = [];
  let followers = 0;
  for (let week = first; week <= through; week++) {
    const entry = logged.get(week);
    if (entry) {
      followers = entry.followers;
      out.push({ week, streams: Math.max(0, entry.streams), followers, logged: true });
    } else {
      out.push({ week, streams: derived.get(week) ?? 0, followers, logged: false });
    }
  }
  return out;
}

/** A song's plays in a month of the log (0 when it was not being played). */
export function trackIn(log: readonly StreamWeek[], week: number, trackId: string): number {
  return log.find((w) => w.week === week)?.perTrack[trackId] ?? 0;
}

/**
 * How many people those plays are. One person plays a song they like more
 * than once, and a devoted fan base replays far more, so the same plays
 * mean fewer listeners the more loyal the audience is: 2.2 plays each for an
 * audience that is only passing through, up to 6 for one that lives there.
 */
export function playsPerListener(fanLoyalty: number): number {
  return 2.2 + clamp(fanLoyalty, 0, 100) / 100 * 3.8;
}

/** Monthly listeners: this month's plays, divided between real people. */
export function monthlyListeners(streams: number, fanLoyalty: number): number {
  if (streams <= 0) return 0;
  return Math.max(1, Math.round(streams / playsPerListener(fanLoyalty)));
}

/**
 * Change against last month, as a share (0.18 = up 18%). Null when there is
 * no last month to compare with, so the app can say "new" instead of "+100%".
 */
export function change(now: number, before: number | null | undefined): number | null {
  if (before === null || before === undefined) return null;
  if (before <= 0) return now > 0 ? null : 0;
  return (now - before) / before;
}

export type SongTrend = 'new' | 'climbing' | 'peak' | 'sliding' | 'catalog' | 'quiet';

export interface SongStat {
  track: Track;
  /** Plays this month. */
  streams: number;
  /** Plays last month, or null when the song is new. */
  before: number | null;
  /** Share change against last month, or null when it is new. */
  change: number | null;
  trend: SongTrend;
  /** Listeners who kept it: a share of its total plays. */
  saves: number;
  /** How hard the platform's own playlists are pushing it, 0-100. */
  playlistPush: number;
}

/** Enough of a move to be worth an arrow rather than "holding". */
const FLAT = 0.04;

function trendOf(track: Track, streams: number, before: number | null, week: number): SongTrend {
  if (streams <= 0) return 'quiet';
  const weeksOut = week - track.releasedAtWeek;
  if (weeksOut <= 0 || before === null) return 'new';
  if (track.status === 'classic') return 'catalog';
  const delta = change(streams, before);
  if (delta === null) return 'new';
  if (delta > FLAT) return 'climbing';
  if (delta < -FLAT) return 'sliding';
  return 'peak';
}

/**
 * How many listeners kept a song. Between 0.6% and 2.4% of its plays, on how
 * good it is — the same thing playlist support reads, seen from the listener's
 * side.
 */
export function savesOf(track: Pick<Track, 'totalStreams' | 'quality'>): number {
  const rate = 0.006 + clamp(track.quality, 0, 100) / 100 * 0.018;
  return Math.round(Math.max(0, track.totalStreams) * rate);
}

/**
 * 0-100: how hard Vibeify's own playlists are behind a song — the chart
 * engine's playlist support, without the label read it cannot see.
 */
export function playlistPush(track: Track): number {
  return clamp(
    (track.producerReputation ?? 0) * 0.45 + (track.marketingSeed ?? 0) * 0.4 + (track.quality - 50) * 0.8,
    0,
    100
  );
}

/** Every song with this month's numbers against last month's, biggest first. */
export function songStats(
  discography: readonly Track[],
  log: readonly StreamWeek[],
  week: number
): SongStat[] {
  const last = log.find((w) => w.week === week - 1) ?? null;
  return discography
    .map((track) => {
      const streams = liveWeekly(track);
      const before = last ? (last.perTrack[track.id] ?? 0) : null;
      return {
        track,
        streams,
        before,
        change: change(streams, before),
        trend: trendOf(track, streams, before, week),
        saves: savesOf(track),
        playlistPush: playlistPush(track),
      };
    })
    .sort((a, b) => b.streams - a.streams || b.track.totalStreams - a.track.totalStreams);
}

/** The artist's most-played songs, the way an artist page orders them. */
export function popular(discography: readonly Track[], n = 5): Track[] {
  return [...discography].sort((a, b) => b.totalStreams - a.totalStreams).slice(0, n);
}

export interface CityListeners {
  city: string;
  listeners: number;
}

/**
 * Where the listeners are. Home first, always — a career starts in one place
 * — then the cities the audience spreads to as it grows, each taking a
 * smaller share. Deterministic: the same career always shows the same five.
 */
const SPREAD: readonly string[] = [
  'Los Angeles', 'London', 'New York', 'Toronto', 'Atlanta', 'Lagos', 'Berlin', 'Paris',
  'Sydney', 'Mexico City', 'Sao Paulo', 'Amsterdam', 'Chicago', 'Manila', 'Stockholm',
];

export function topCities(home: string, listeners: number, seed: number, n = 5): CityListeners[] {
  if (listeners <= 0) return [];
  // An unknown artist is almost all home; a global one is spread thin.
  const homeShare = clamp(0.62 - Math.log10(Math.max(10, listeners)) * 0.06, 0.12, 0.6);
  const rest = SPREAD.filter((c) => c.toLowerCase() !== home.trim().toLowerCase());
  const picked = [home.trim() || 'Home'];
  for (let i = 0; picked.length < n && i < rest.length * 2; i++) {
    const city = rest[(seed + i * 7) % rest.length];
    if (!picked.includes(city)) picked.push(city);
  }
  const shares = picked.map((_, i) => (i === 0 ? homeShare : homeShare * Math.pow(0.62, i)));
  const total = shares.reduce((a, b) => a + b, 0);
  return picked
    .map((city, i) => ({ city, listeners: Math.round(listeners * (shares[i] / total)) }))
    .filter((c) => c.listeners > 0);
}

export interface ArtistStats {
  /** Plays this month. */
  streams: number;
  /** Plays last month, or null when this is the first month on the platform. */
  streamsBefore: number | null;
  streamsChange: number | null;
  listeners: number;
  listenersBefore: number | null;
  listenersChange: number | null;
  followers: number;
  totalStreams: number;
  /** The monthly graph, oldest first. */
  series: SeriesPoint[];
  /** Listener counts per month, matching `series`. */
  listenerSeries: number[];
}

/** Everything the artist's own page and the For Artists screen print. */
export function artistStats(input: {
  discography: readonly Track[];
  log: readonly StreamWeek[];
  chartHistory: readonly ChartEntry[];
  week: number;
  fans: number;
  fanLoyalty: number;
  totalStreams: number;
  months?: number;
}): ArtistStats {
  const { discography, log, chartHistory, week, fans, fanLoyalty, totalStreams } = input;
  const streams = weeklyStreamsOf(discography);
  const series = buildSeries(log, chartHistory, week, input.months ?? 12);
  // This month is live state; the log only has it after the month is banked.
  const past = series.filter((p) => p.week < week);
  const streamsBefore = past.length > 0 ? past[past.length - 1].streams : null;
  const listeners = monthlyListeners(streams, fanLoyalty);
  const listenersBefore = streamsBefore === null ? null : monthlyListeners(streamsBefore, fanLoyalty);
  const full: SeriesPoint[] = [...past, { week, streams, followers: fans, logged: true }];
  return {
    streams,
    streamsBefore,
    streamsChange: change(streams, streamsBefore),
    listeners,
    listenersBefore,
    listenersChange: change(listeners, listenersBefore),
    followers: Math.max(0, Math.round(fans)),
    totalStreams: Math.max(0, Math.round(totalStreams)),
    series: full,
    listenerSeries: full.map((p) => monthlyListeners(p.streams, fanLoyalty)),
  };
}
