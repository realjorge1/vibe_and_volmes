import { resetFakeDb } from '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { usePlayerStore } from '../../../store/playerStore';
import { useGameStore } from '../../../store/gameStore';
import { useLiveStore } from '../../../store/liveStore';
import { useIdentityStore } from '../../../store/identityStore';
import { useMetaStore } from '../../../store/metaStore';
import { useCeremonyStore } from '../../../store/ceremonyStore';
import { initializeFirstWeek } from '../../weekEngine';
import { retireCareer } from '../../legacy/retirement';
import { checkWeeklyNow, setWeeklyChallengeLive } from '../../identity/identityTick';
import { releaseQuickTrack } from '../../music/quickRelease';
import { WEEKLY_CHALLENGES } from '../../../data/meta/weeklyChallenges';
import { weeklyChallengeAt, weeklyIndex, weekStartsAt } from '../weeklyChallenge';
import { CAREER_TITLES } from '../../../data/legacy/careerTitles';

function start(name: string): void {
  if (usePlayerStore.getState().player) retireCareer();
  usePlayerStore.getState().createPlayer({
    artistName: name,
    realName: name,
    gender: 'female',
    genre: 'pop',
    city: 'atlanta',
    archetype: 'rich-kid',
    startAge: 24,
  });
  useGameStore.getState().startGame();
  initializeFirstWeek();
  useLiveStore.getState().setEnergyUpdatedAt(Date.now());
  usePlayerStore.getState().setStatDirect('energy', 100);
}

/** A real week whose challenge is Studio Rat (three releases), found from the schedule. */
function studioRatWeek(): number {
  const from = weeklyIndex(Date.UTC(2026, 9, 12));
  for (let i = from; i < from + WEEKLY_CHALLENGES.length * 2; i++) if (weeklyChallengeAt(i).id === 'studio-rat') return i;
  throw new Error('studio-rat never runs');
}

test('the weekly challenge runs in the career: starts on first look, counts from there, pays and streaks once', () => {
  resetFakeDb();
  // Off in headless runs; the app turns it on at boot.
  setWeeklyChallengeLive(true);
  start('Week One');
  const index = studioRatWeek();
  const now = weekStartsAt(index) + 3600_000;
  // Every check inside the game reads the clock: pin it inside that week.
  const realNow = Date.now;
  Date.now = () => now;
  try {
    checkWeeklyNow(now);
    const run = useIdentityStore.getState().weekly!;
    assert.equal(run.id, 'studio-rat');
    assert.equal(run.index, index);
    assert.deepEqual(run.done, [false, false, false], 'nothing done yet');

    for (let i = 0; i < 3; i++) {
      usePlayerStore.getState().setStatDirect('energy', 100);
      assert.ok(releaseQuickTrack(), 'released');
      checkWeeklyNow(now + i);
    }
    const done = useIdentityStore.getState().weekly!;
    assert.ok(done.completedAt !== null, 'three releases finish it');
    assert.equal(useMetaStore.getState().weekly.count, 1);
    assert.equal(useMetaStore.getState().weekly.lastIndex, index);
    assert.ok(useCeremonyStore.getState().queue.some((c) => c.kind === 'challenge'), 'a moment on screen');
    assert.ok(
      useGameStore.getState().historyLog.some((e) => /challenge done: Studio Rat/.test(e.flavorText)),
      'the Deck heard about it'
    );

    // A new life in the same real week: already counted, so no double streak.
    start('Week One Again');
    checkWeeklyNow(now + 10);
    assert.ok(useIdentityStore.getState().weekly!.completedAt !== null, 'shown as done this week');
    assert.equal(useMetaStore.getState().weekly.count, 1);
    assert.equal(useMetaStore.getState().weekly.total, 1);
  } finally {
    Date.now = realNow;
    setWeeklyChallengeLive(false);
  }
});

test('headless runs (tests, the bot) never touch the weekly challenge', () => {
  resetFakeDb();
  start('Headless');
  checkWeeklyNow();
  assert.equal(useIdentityStore.getState().weekly, null);
});

test('retiring mints career titles into the collection', () => {
  resetFakeDb();
  start('Title Holder');
  const before = { ...useMetaStore.getState().titlesEarned };
  // A career that never got anywhere: under 1,000 fans at its peak.
  const result = retireCareer();
  assert.ok(Array.isArray(result.titles));
  for (const id of result.titles) assert.ok(CAREER_TITLES.some((t) => t.id === id), `${id} is a real title`);
  assert.ok(result.titles.includes('bedroom-artist'), 'nobody knew their name yet');
  const after = useMetaStore.getState().titlesEarned;
  assert.equal(after['bedroom-artist'], (before['bedroom-artist'] ?? 0) + 1);
  assert.ok(useMetaStore.getState().titleLog.some((r) => r.artistName === 'Title Holder'));
});
