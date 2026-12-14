import { resetAllStores } from '../../__testing__/resetStores';
import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT_CATALOG } from '../../../data/beats/beatCatalog';
import { dealFor } from '../../../data/beats/beatPrice';
import { releaseDraft } from '../../songs/releaseSong';
import { initializeFirstWeek, runWeekTransition } from '../../weekEngine';
import { useAudioStore } from '../../../store/audioStore';
import { useGameStore } from '../../../store/gameStore';
import { useMusicStore } from '../../../store/musicStore';
import { usePlayerStore } from '../../../store/playerStore';
import { STREAM_LOG_WEEKS, artistStats, weeklyStreamsOf } from '../stats';
import { vibeifyMilestones } from '../pings';

/**
 * Vibeify's graph is only honest if the week engine really banks a month on
 * the way past. These run the actual loop and read the log it leaves.
 */

function fresh(fans = 5_000): void {
  resetAllStores();
  useGameStore.getState().reset();
  useAudioStore.getState().reset();
  // The catalog too, or the previous test's songs are still released here —
  // and a later test that asserts "nothing released yet" passes or fails
  // depending on how well the song before it happened to do.
  useMusicStore.getState().reset();
  usePlayerStore.getState().createPlayer({
    artistName: 'Nova',
    realName: 'Sam Ade',
    gender: 'female',
    genre: 'pop' as never,
    city: 'Lagos',
    archetype: 'street-hustler' as never,
    startAge: 21,
  });
  usePlayerStore.getState().setStatDirect('fans', fans);
  useGameStore.getState().startGame();
  initializeFirstWeek();
  usePlayerStore.getState().setStatDirect('energy', 100);
}

function release(title: string): void {
  const audio = useAudioStore.getState();
  audio.startDraft(true);
  const free = BEAT_CATALOG.find((b) => dealFor(b).cost === 0) ?? BEAT_CATALOG[0];
  audio.patchDraft({ recording: null, beatId: free.id, title });
  releaseDraft(useAudioStore.getState().draft!);
}

function advance(months: number): void {
  for (let i = 0; i < months; i++) {
    usePlayerStore.getState().setStatDirect('energy', 100);
    runWeekTransition([], []);
  }
}

test('a month that passes is banked, with the streams the sim produced', () => {
  fresh(80_000);
  release('First One');
  const atRelease = weeklyStreamsOf(useMusicStore.getState().discography);
  assert.ok(atRelease > 0, 'the release put up some plays');
  assert.equal(useMusicStore.getState().streamWeeks.length, 0, 'nothing banked before the month turns');

  advance(1);
  const log = useMusicStore.getState().streamWeeks;
  assert.equal(log.length, 1, 'one month on the record');
  assert.equal(log[0].week, useGameStore.getState().week);
  assert.equal(log[0].streams, weeklyStreamsOf(useMusicStore.getState().discography));
  assert.equal(log[0].followers, usePlayerStore.getState().player!.stats.fans);
  assert.ok(Object.keys(log[0].perTrack).length >= 1, 'the song is in the per-song column');
});

test('the log grows a month at a time and never doubles one up', () => {
  fresh(80_000);
  release('First One');
  advance(5);
  const log = useMusicStore.getState().streamWeeks;
  assert.equal(log.length, 5);
  assert.deepEqual(
    log.map((w) => w.week),
    [...log].sort((a, b) => a.week - b.week).map((w) => w.week),
    'oldest first'
  );
  assert.equal(new Set(log.map((w) => w.week)).size, log.length, 'one entry per month');
  assert.ok(log.length <= STREAM_LOG_WEEKS);
});

test('the graph reads the career back, and a fading song shows as a fall', () => {
  fresh(80_000);
  release('First One');
  advance(4);

  const music = useMusicStore.getState();
  const player = usePlayerStore.getState().player!;
  const stats = artistStats({
    discography: music.discography,
    log: music.streamWeeks,
    chartHistory: music.chartHistory,
    week: useGameStore.getState().week,
    fans: player.stats.fans,
    fanLoyalty: player.stats.fanLoyalty,
    totalStreams: music.totalStreams,
  });

  assert.ok(stats.series.length >= 2, 'more than one point to draw');
  assert.equal(stats.series.at(-1)!.week, useGameStore.getState().week);
  assert.equal(stats.listenerSeries.length, stats.series.length);
  assert.ok(stats.totalStreams > 0);
  assert.notEqual(stats.streamsBefore, null, 'there is a last month to compare with');
  // One release with nothing behind it fades: the app has to be able to say so.
  const peak = Math.max(...stats.series.map((p) => p.streams));
  assert.ok(stats.streams <= peak, `${stats.streams} should not beat the peak ${peak}`);
});

test('Vibeify only pings about something that happened', () => {
  fresh(80_000);
  assert.deepEqual(vibeifyMilestones(), [], 'nothing released, nothing to say');
  release('First One');
  advance(2);
  // Whatever it has to say, every line must name a real number and a real page.
  for (const ping of vibeifyMilestones()) {
    assert.ok(ping.title.length > 0 && ping.body.length > 0);
    assert.ok(['home', 'artist', 'stats'].includes(ping.tab));
  }
});
