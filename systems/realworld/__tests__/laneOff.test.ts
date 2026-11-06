import '../../__testing__/nativeMocks';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { isEnabled, resetFlagsForTests, setFlagForTests } from '../../../constants/featureFlags';
import { isRealWorldOn, useSettingsStore } from '../../../store/settingsStore';
import { useRealWorldStore } from '../../../store/realWorldStore';
import { feedsFor, realRegion, realTopicsNow, refreshRealWorld } from '../refresh';
import { realPosts, realTimeline, realTrends } from '../posts';
import { everydayPosts, everydayTimeline, realShare } from '../../social/everyday';
import type { RealTopic } from '../../../types/realworld';
import type { NpcAccount } from '../../../types/social';

/**
 * THE NEWS LANE IS OFF FOR LAUNCH.
 *
 * With `realWorldLane` off there must be no request to Google and no real
 * story, outlet, account or trend anywhere in the game's internet — whatever
 * a save from an older build says. This is the test that would catch a new
 * caller that reads the feeds without going through the lane's switch.
 *
 * The lane's code and its own tests stay (realworld.test.ts covers the
 * parsing, screening and post-building with topics passed in); this file
 * covers the switch.
 */

/** A story that would absolutely surface if the lane were on. */
const TOPIC: RealTopic = {
  id: 'rw-test-1',
  name: 'Ravens vs Chiefs',
  trend: 'Ravens',
  category: 'sports',
  region: 'US',
  traffic: 50_000,
  evergreen: false,
  related: [
    { title: 'Overtime thriller in Baltimore', url: 'https://news.example/y', source: 'Example Sports', at: Date.now() },
  ],
  headline: { title: 'Ravens stun Chiefs in overtime', url: 'https://news.example/x', source: 'Example Sports', at: Date.now() },
  at: Date.now(),
};

/** A news page's account, as the phone hands one to the feed engines. */
const NEWS_ACCOUNT: NpcAccount = {
  id: 'vibenews-general',
  username: 'VibeNews',
  handle: 'vibenews',
  accountType: 'news',
  followers: 1_000_000,
  isVerified: true,
  preferredPlatforms: ['vibestream'],
};

function stubFetch<T>(body: () => T): { result: T; calls: string[] } {
  const calls: string[] = [];
  const g = globalThis as { fetch?: unknown };
  const original = g.fetch;
  g.fetch = (input: unknown) => {
    calls.push(String(input));
    return Promise.reject(new Error('the news lane must not fetch with the flag off'));
  };
  try {
    return { result: body(), calls };
  } finally {
    if (original === undefined) delete g.fetch;
    else g.fetch = original;
  }
}

beforeEach(() => {
  resetFlagsForTests();
  useSettingsStore.getState().reset();
  useRealWorldStore.getState().setTopics([], 0, 'US');
});

test('the lane ships off, and the setting ships off with it', () => {
  assert.equal(isEnabled('realWorldLane'), false);
  assert.equal(useSettingsStore.getState().realWorld, false);
  assert.equal(isRealWorldOn(), false);
});

test('a save that says realWorld: true cannot turn the lane back on', () => {
  // What an older save looks like: the setting persisted as true.
  useSettingsStore.setState({ realWorld: true });
  useSettingsStore.getState().save();
  useSettingsStore.getState().load();
  assert.equal(useSettingsStore.getState().realWorld, false, 'the flag has the last word on load');
  assert.equal(isRealWorldOn(), false);

  // And the UI path cannot set it either.
  useSettingsStore.getState().setRealWorld(true);
  assert.equal(useSettingsStore.getState().realWorld, false, 'a build without the lane refuses the toggle');
});

test('refreshing makes no network call at all', async () => {
  const { result, calls } = stubFetch(() => Promise.all([refreshRealWorld(), refreshRealWorld(true)]));
  assert.deepEqual(await result, [false, false], 'every refresh reports "nothing new"');
  assert.deepEqual(calls, [], `no request may be made, got: ${calls.join(', ')}`);
});

test('even with stories cached from an older build, nothing surfaces', () => {
  // A save from when the lane was on still has its last fetch in it.
  useRealWorldStore.getState().setTopics([TOPIC], Date.now(), 'US');

  assert.deepEqual(realTopicsNow(), [], 'no topic is handed to anything');
  assert.deepEqual(realTrends(realTopicsNow(), realRegion()), [], 'no real trend on the board');
  assert.equal(realShare('vibestream', realTopicsNow()), 0, 'no share of the feed goes to real stories');
});

test('no real story, outlet or account reaches a feed', () => {
  useRealWorldStore.getState().setTopics([TOPIC], Date.now(), 'US');
  const real = realTopicsNow();

  const posts = everydayPosts({
    week: 12,
    count: 120,
    idPrefix: 'laneoff',
    baseYear: 2024,
    city: 'Atlanta',
    real,
  });
  assert.ok(posts.length > 0, 'the made-up internet still posts');

  const text = JSON.stringify(posts);
  assert.ok(!posts.some((p) => p.world), 'no post is tagged as a real-world story');
  assert.ok(!text.includes(TOPIC.headline.title), 'no real headline in the feed');
  assert.ok(!text.includes('news.example'), 'no outbound article link in the feed');
  assert.ok(!text.includes('Example Sports'), 'no real outlet credited in the feed');

  // A news page's own profile has nothing real to show either.
  const timeline = everydayTimeline(NEWS_ACCOUNT, 'vibestream', { week: 12, baseYear: 2024, city: 'Atlanta', real }, 9);
  assert.ok(!JSON.stringify(timeline).includes(TOPIC.headline.title));
});

test('with the flag on, the lane works exactly as before', async () => {
  // Proof that the switch is a switch and not a removal: the engines are
  // untouched, so turning the flag and the setting on brings the lane back.
  setFlagForTests('realWorldLane', true);
  useSettingsStore.getState().setRealWorld(true);
  assert.equal(isRealWorldOn(), true);

  useRealWorldStore.getState().setTopics([TOPIC], Date.now(), 'US');
  assert.equal(realTopicsNow().length >= 1, true, 'the cached story is available again');
  assert.ok(realTrends(realTopicsNow(), 'US').length > 0, 'and it trends again');

  const made = realPosts([TOPIC], 3, { week: 12, idPrefix: 'on', city: 'Atlanta' });
  assert.ok(made.length > 0 && made.every((p) => p.world), 'real posts are built again');
  assert.equal(
    realTimeline(NEWS_ACCOUNT, 'vibestream', [TOPIC], { week: 12, idPrefix: 'on', city: 'Atlanta' }).length,
    0,
    'an account with no real-world sections still shows nothing'
  );

  // It would fetch now — the URLs it would read are the public Google feeds.
  assert.ok(feedsFor('US').every((f) => f.url.startsWith('https://')));
  const { result, calls } = stubFetch(() => refreshRealWorld(true));
  assert.equal(await result, false, 'the stubbed fetch rejects, so nothing lands');
  assert.ok(calls.length > 0, 'but with the lane on, requests ARE made');
});
