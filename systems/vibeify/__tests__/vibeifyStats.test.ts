import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ChartEntry, StreamWeek, Track } from '../../../types/music';
import {
  artistStats,
  buildSeries,
  change,
  liveWeekly,
  monthlyListeners,
  perTrackOf,
  playsPerListener,
  popular,
  savesOf,
  songStats,
  topCities,
  weeklyStreamsOf,
} from '../stats';
import { episodeNotes, episodeTitle, showNameOf, showsFrom, latestEpisodes } from '../shows';

// stats.ts and shows.ts are pure (types + a hash + clamp), so they run under
// the node runner with no React Native or store in sight.

function track(p: Partial<Track> & { id: string }): Track {
  return {
    title: p.id,
    type: 'single',
    genre: 'pop',
    releasedAtWeek: 1,
    quality: 60,
    replayValue: 60,
    originality: 60,
    mainstreamAppeal: 60,
    peakChartPosition: null,
    peakFans: 0,
    weeklyStreams: 0,
    totalStreams: 0,
    status: 'charting',
    wentViral: false,
    ...p,
  } as Track;
}

// ── A song's monthly plays ─────────────────────────────────────────────────

test('liveWeekly: a forgotten song is off the platform, a classic keeps its trickle', () => {
  assert.equal(liveWeekly({ status: 'forgotten', weeklyStreams: 90_000 }), 0);
  assert.equal(liveWeekly({ status: 'classic', weeklyStreams: 4_000 }), 4_000);
  assert.equal(liveWeekly({ status: 'charting', weeklyStreams: 4_000 }), 4_000);
  assert.equal(liveWeekly({ status: 'fading', weeklyStreams: -5 }), 0);
});

test('weeklyStreamsOf / perTrackOf: the month is the sum of what is still being played', () => {
  const disc = [
    track({ id: 'a', weeklyStreams: 10_000 }),
    track({ id: 'b', weeklyStreams: 2_500, status: 'fading' }),
    track({ id: 'gone', weeklyStreams: 999_999, status: 'forgotten' }),
  ];
  assert.equal(weeklyStreamsOf(disc), 12_500);
  assert.deepEqual(perTrackOf(disc), { a: 10_000, b: 2_500 });
});

// ── Listeners ──────────────────────────────────────────────────────────────

test('monthlyListeners: the same plays mean fewer people the more loyal they are', () => {
  const casual = monthlyListeners(100_000, 0);
  const devoted = monthlyListeners(100_000, 100);
  assert.ok(casual > devoted, `${casual} should beat ${devoted}`);
  assert.ok(playsPerListener(0) >= 2 && playsPerListener(100) <= 6.1);
  assert.equal(monthlyListeners(0, 50), 0);
  // Never fewer than one person when the song was played at all.
  assert.equal(monthlyListeners(1, 100), 1);
});

// ── Growth and decline ─────────────────────────────────────────────────────

test('change: reports a fall as plainly as a rise, and refuses to invent one', () => {
  assert.equal(change(120, 100), 0.2);
  assert.equal(change(80, 100), -0.2);
  assert.equal(change(100, 100), 0);
  assert.equal(change(100, null), null, 'no last month = nothing to compare');
  assert.equal(change(100, 0), null, 'from nothing is not growth, it is a debut');
  assert.equal(change(0, 0), 0);
});

function logWeek(week: number, perTrack: Record<string, number>, followers = 0): StreamWeek {
  return {
    week,
    streams: Object.values(perTrack).reduce((a, b) => a + b, 0),
    followers,
    perTrack,
  };
}

test('buildSeries: the log is authoritative and the months come back in order', () => {
  const log = [logWeek(5, { a: 100 }, 10), logWeek(6, { a: 300 }, 40), logWeek(7, { a: 200 }, 55)];
  const series = buildSeries(log, [], 7, 12);
  assert.deepEqual(
    series.map((p) => [p.week, p.streams]),
    [
      [5, 100],
      [6, 300],
      [7, 200],
    ]
  );
  assert.ok(series.every((p) => p.logged));
  assert.equal(series[2].followers, 55);
});

test('buildSeries: a month with nothing logged is a zero, not a gap', () => {
  const series = buildSeries([logWeek(3, { a: 100 }), logWeek(6, { a: 50 })], [], 6, 12);
  assert.deepEqual(
    series.map((p) => [p.week, p.streams]),
    [
      [3, 100],
      [4, 0],
      [5, 0],
      [6, 50],
    ]
  );
});

test('buildSeries: an old save with no log still graphs, from the chart history', () => {
  const history: ChartEntry[] = [
    { week: 2, trackId: 'a', trackTitle: 'A', position: 40, streams: 7_000 },
    { week: 2, trackId: 'b', trackTitle: 'B', position: 71, streams: 3_000 },
    { week: 3, trackId: 'a', trackTitle: 'A', position: 33, streams: 9_000 },
  ];
  const series = buildSeries([], history, 3, 12);
  assert.deepEqual(
    series.map((p) => [p.week, p.streams, p.logged]),
    [
      [2, 10_000, false],
      [3, 9_000, false],
    ]
  );
});

test('buildSeries: the window never runs longer than it was asked for', () => {
  const log = Array.from({ length: 30 }, (_, i) => logWeek(i + 1, { a: 10 * (i + 1) }));
  assert.equal(buildSeries(log, [], 30, 12).length, 12);
  assert.equal(buildSeries(log, [], 30, 12)[0].week, 19);
});

// ── Per-song ───────────────────────────────────────────────────────────────

test('songStats: every direction a song can move gets its own word', () => {
  const disc = [
    track({ id: 'up', weeklyStreams: 20_000, totalStreams: 50_000 }),
    track({ id: 'down', weeklyStreams: 5_000, totalStreams: 90_000 }),
    track({ id: 'flat', weeklyStreams: 10_000, totalStreams: 80_000 }),
    track({ id: 'old', weeklyStreams: 900, totalStreams: 400_000, status: 'classic' }),
    track({ id: 'fresh', weeklyStreams: 70_000, totalStreams: 70_000, releasedAtWeek: 9 }),
    track({ id: 'dead', weeklyStreams: 0, totalStreams: 120_000, status: 'forgotten' }),
  ];
  const log = [logWeek(8, { up: 10_000, down: 20_000, flat: 10_000, old: 900 })];
  const rows = songStats(disc, log, 9);
  const trendOf = (id: string) => rows.find((r) => r.track.id === id)?.trend;
  assert.equal(trendOf('up'), 'climbing');
  assert.equal(trendOf('down'), 'sliding');
  assert.equal(trendOf('flat'), 'peak');
  assert.equal(trendOf('old'), 'catalog');
  assert.equal(trendOf('fresh'), 'new', 'released this month, nothing to compare');
  assert.equal(trendOf('dead'), 'quiet');
  // Biggest month first.
  assert.equal(rows[0].track.id, 'fresh');
});

test('songStats: with no last month on record nothing claims a direction', () => {
  const rows = songStats([track({ id: 'a', weeklyStreams: 5_000 })], [], 4);
  assert.equal(rows[0].before, null);
  assert.equal(rows[0].change, null);
  assert.equal(rows[0].trend, 'new');
});

test('savesOf: a few percent of the plays, and better songs are kept more', () => {
  const weak = savesOf({ totalStreams: 1_000_000, quality: 20 });
  const strong = savesOf({ totalStreams: 1_000_000, quality: 95 });
  assert.ok(strong > weak);
  assert.ok(weak > 0 && strong < 1_000_000 * 0.03, `${strong} should stay a small share`);
  assert.equal(savesOf({ totalStreams: 0, quality: 90 }), 0);
});

test('popular: the artist page orders by all-time plays', () => {
  const disc = [
    track({ id: 'mid', totalStreams: 500 }),
    track({ id: 'big', totalStreams: 9_000 }),
    track({ id: 'small', totalStreams: 10 }),
  ];
  assert.deepEqual(popular(disc, 2).map((t) => t.id), ['big', 'mid']);
});

// ── Cities ─────────────────────────────────────────────────────────────────

test('topCities: home leads, the shares add up, and the same career repeats', () => {
  const a = topCities('Lagos', 100_000, 7);
  const b = topCities('Lagos', 100_000, 7);
  assert.deepEqual(a, b, 'deterministic');
  assert.equal(a[0].city, 'Lagos');
  assert.ok(a.length > 1 && a.length <= 5);
  assert.ok(new Set(a.map((c) => c.city)).size === a.length, 'no city twice');
  const total = a.reduce((s, c) => s + c.listeners, 0);
  assert.ok(Math.abs(total - 100_000) <= a.length, `shares should spend the listeners, got ${total}`);
  assert.deepEqual(topCities('Lagos', 0, 7), []);
});

test('topCities: a bigger artist is less concentrated at home', () => {
  const small = topCities('Lagos', 2_000, 3);
  const huge = topCities('Lagos', 40_000_000, 3);
  assert.ok(small[0].listeners / 2_000 > huge[0].listeners / 40_000_000);
});

// ── The whole artist page ──────────────────────────────────────────────────

test('artistStats: this month is live state, last month comes off the log', () => {
  const disc = [track({ id: 'a', weeklyStreams: 40_000, totalStreams: 140_000 })];
  const log = [logWeek(1, { a: 10_000 }, 50), logWeek(2, { a: 20_000 }, 300)];
  const s = artistStats({
    discography: disc,
    log,
    chartHistory: [],
    week: 3,
    fans: 900,
    fanLoyalty: 50,
    totalStreams: 140_000,
  });
  assert.equal(s.streams, 40_000);
  assert.equal(s.streamsBefore, 20_000);
  assert.equal(s.streamsChange, 1);
  assert.equal(s.followers, 900);
  assert.equal(s.listeners, monthlyListeners(40_000, 50));
  assert.equal(s.series.at(-1)?.week, 3, 'the graph ends on this month');
  assert.equal(s.series.at(-1)?.streams, 40_000);
  assert.equal(s.listenerSeries.length, s.series.length);
});

test('artistStats: a falling month reports a fall', () => {
  const s = artistStats({
    discography: [track({ id: 'a', weeklyStreams: 5_000, totalStreams: 105_000 })],
    log: [logWeek(1, { a: 100_000 })],
    chartHistory: [],
    week: 2,
    fans: 4_000,
    fanLoyalty: 60,
    totalStreams: 105_000,
  });
  assert.ok(s.streamsChange !== null && s.streamsChange < -0.9, `${s.streamsChange}`);
  assert.ok(s.listenersChange !== null && s.listenersChange < 0);
});

test('artistStats: a first month claims no growth at all', () => {
  const s = artistStats({
    discography: [track({ id: 'a', weeklyStreams: 3_000, totalStreams: 3_000 })],
    log: [],
    chartHistory: [],
    week: 1,
    fans: 20,
    fanLoyalty: 40,
    totalStreams: 3_000,
  });
  assert.equal(s.streamsBefore, null);
  assert.equal(s.streamsChange, null);
  assert.equal(s.listenersChange, null);
});

test('artistStats: nothing released is all zeroes, not a crash', () => {
  const s = artistStats({
    discography: [],
    log: [],
    chartHistory: [],
    week: 5,
    fans: 0,
    fanLoyalty: 0,
    totalStreams: 0,
  });
  assert.equal(s.streams, 0);
  assert.equal(s.listeners, 0);
  assert.equal(s.series.length, 1);
});

// ── Podcasts: the news lane did not get dropped ────────────────────────────

function post(id: string, accountId: string, username: string, content: string, week = 3) {
  return {
    id,
    platform: 'vibestream' as const,
    account: { id: accountId, username, handle: username.toLowerCase(), accountType: 'news', followers: 10, isVerified: true, preferredPlatforms: ['vibestream'] },
    content,
    sentiment: 'news' as const,
    likes: 0,
    reposts: 0,
    replies: 0,
    week,
  } as never;
}

test('episodeTitle: the news voice, without the feed tics', () => {
  assert.equal(episodeTitle(post('p1', 'news-1', 'Rap Daily', 'BREAKING: the deal is signed \u{1F525}')), 'the deal is signed');
});

test('showsFrom: one show per outlet, busiest first, no episode twice', () => {
  const shows = showsFrom([
    post('a', 'news-1', 'Rap Daily', 'one'),
    post('b', 'news-1', 'Rap Daily', 'two'),
    post('a', 'news-1', 'Rap Daily', 'one again, same id'),
    post('c', 'news-2', 'Pop Wire', 'three'),
  ]);
  assert.equal(shows.length, 2);
  assert.equal(shows[0].id, 'news-1');
  assert.equal(shows[0].episodes.length, 2, 'the repeated id is dropped');
  assert.equal(shows[0].name, showNameOf('news-1', 'Rap Daily'));
  assert.ok(shows[1].blurb.length > 0);
});

test('episodeNotes: always something to read, even with no article behind it', () => {
  const notes = episodeNotes(post('p2', 'news-3', 'Music Now', 'the label moved first'));
  assert.ok(notes.length >= 1);
  assert.equal(notes[0], 'the label moved first');
});

test('latestEpisodes: newest month on top, across every show', () => {
  const shows = showsFrom([
    post('old', 'news-1', 'Rap Daily', 'old one', 1),
    post('new', 'news-2', 'Pop Wire', 'new one', 9),
  ]);
  const latest = latestEpisodes(shows, 5);
  assert.equal(latest[0].episode.id, 'new');
  assert.equal(latest.length, 2);
});
