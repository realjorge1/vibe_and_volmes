import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { blankSnapshot } from '../../__testing__/snapshotFixture';
import {
  CHART_FAME,
  WEEKLY_CHALLENGES,
  earnGoal,
  fanGoal,
  getWeeklyChallenge,
  newSince,
  roundGoal,
} from '../../../data/meta/weeklyChallenges';
import {
  EMPTY_STREAK,
  advanceWeekly,
  cycleOrder,
  formatTimeLeft,
  liveStreak,
  msUntilReset,
  recordWeek,
  startWeekly,
  weekStartsAt,
  weeklyChallengeAt,
  weeklyIndex,
  weeklyReward,
  weeklySteps,
} from '../weeklyChallenge';

const IONICONS = JSON.parse(
  readFileSync(join(process.cwd(), 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json'), 'utf8')
) as Record<string, number>;

test('the week turns over at Monday 00:00 UTC, the same moment for everyone', () => {
  const sunday = Date.UTC(2026, 9, 11, 23, 59, 59); // Sun 11 Oct 2026
  const monday = Date.UTC(2026, 9, 12, 0, 0, 0);
  assert.equal(weeklyIndex(monday), weeklyIndex(sunday) + 1);
  assert.equal(weekStartsAt(weeklyIndex(monday)), monday);
  assert.equal(new Date(weekStartsAt(weeklyIndex(Date.UTC(2026, 9, 14, 12)))).getUTCDay(), 1, 'weeks start on a Monday');
  assert.equal(msUntilReset(Date.UTC(2026, 9, 11, 23, 0, 0)), 3600_000);
  assert.equal(formatTimeLeft(3 * 86_400_000 + 4 * 3600_000), '3d 4h');
  assert.equal(formatTimeLeft(5 * 3600_000 + 20 * 60_000), '5h 20m');
  assert.equal(formatTimeLeft(30_000), '1m');
});

test('the pool: enough for a year, three working steps each, real icons', () => {
  assert.ok(WEEKLY_CHALLENGES.length >= 52, `only ${WEEKLY_CHALLENGES.length} challenges`);
  assert.equal(new Set(WEEKLY_CHALLENGES.map((c) => c.id)).size, WEEKLY_CHALLENGES.length, 'ids are unique');
  const base = blankSnapshot();
  for (const c of WEEKLY_CHALLENGES) {
    assert.equal(c.steps.length, 3, `${c.id} has three steps`);
    assert.ok(IONICONS[c.icon] !== undefined, `${c.id}: "${c.icon}" is not an Ionicons glyph`);
    assert.match(c.color, /^#[0-9A-F]{6}$/i, `${c.id} color`);
    const run = startWeekly(c, 1, base);
    for (const v of weeklySteps(c, run, base)) {
      assert.ok(v.label.length > 3 && !/undefined|NaN/.test(v.label), `${c.id}: label "${v.label}"`);
      assert.equal(v.have, 0, `${c.id}: "${v.label}" counts nothing before anything happens`);
      assert.ok(v.need >= 1 && Number.isFinite(v.need), `${c.id}: "${v.label}" needs ${v.need}`);
      assert.equal(v.done, false);
    }
  }
});

test('the schedule: every challenge once per pass, never the same two weeks running, same for everyone', () => {
  const n = WEEKLY_CHALLENGES.length;
  for (const cycle of [0, 1, 2, 37]) {
    const order = cycleOrder(cycle, n);
    assert.equal(new Set(order).size, n, `pass ${cycle} is a permutation`);
  }
  const start = weeklyIndex(Date.UTC(2026, 9, 12));
  let prev = '';
  const firstYear = new Set<string>();
  for (let i = 0; i < 520; i++) {
    const id = weeklyChallengeAt(start + i).id;
    assert.notEqual(id, prev, `week ${start + i} repeats last week's challenge`);
    prev = id;
    if (i < 52) firstYear.add(id);
  }
  // A pass is the whole pool, so a year never repeats while the pool has 52+.
  const passStart = Math.ceil(start / n) * n;
  const pass = new Set(Array.from({ length: n }, (_, k) => weeklyChallengeAt(passStart + k).id));
  assert.equal(pass.size, n);
  assert.equal(weeklyChallengeAt(start + 3).id, weeklyChallengeAt(start + 3).id, 'deterministic');
});

test('steps count from the start of the week, stay done, and finish the run', () => {
  const def = getWeeklyChallenge('studio-rat')!;
  const base = blankSnapshot({ releases: 7 });
  let run = startWeekly(def, 100, base);
  let r = advanceWeekly(run, def, blankSnapshot({ releases: 7 }), 1);
  assert.deepEqual(r.newlyDone, [], 'old releases do not count');
  r = advanceWeekly(run, def, blankSnapshot({ releases: 9 }), 2);
  assert.deepEqual(r.newlyDone, [0, 1]);
  assert.equal(r.completed, false);
  run = r.run;
  const views = weeklySteps(def, run, blankSnapshot({ releases: 9 }));
  assert.deepEqual(views.map((v) => `${v.have}/${v.need}`), ['1/1', '2/2', '2/3']);
  r = advanceWeekly(run, def, blankSnapshot({ releases: 10 }), 3);
  assert.deepEqual(r.newlyDone, [2]);
  assert.equal(r.completed, true);
  assert.equal(r.run.completedAt, 3);
  assert.equal(advanceWeekly(r.run, def, blankSnapshot({ releases: 12 }), 4).newlyDone.length, 0, 'a finished run stays finished');

  // Done stays done even if the number falls back (fans drop).
  const rise = getWeeklyChallenge('on-the-rise')!;
  const fanBase = blankSnapshot({ stats: { ...blankSnapshot().stats, fans: 10_000 } });
  let fanRun = startWeekly(rise, 5, fanBase);
  fanRun = advanceWeekly(fanRun, rise, blankSnapshot({ stats: { ...fanBase.stats, fans: 11_000 } }), 1).run;
  assert.equal(fanRun.done[0], true);
  const fell = weeklySteps(rise, fanRun, blankSnapshot({ stats: { ...fanBase.stats, fans: 9_000 } }));
  assert.equal(fell[0].done, true);
});

test('capped, week-stamped logs: shows, posts and charity count only what is new', () => {
  assert.equal(newSince([12, 12, 11, 10], [11, 10], 11), 2, 'two later entries');
  assert.equal(newSince([11, 11, 10], [11, 10], 11), 1, 'one more in the same week');
  assert.equal(newSince([11, 10], [11, 10], 11), 0);
  const road = getWeeklyChallenge('road-dog')!;
  const base = blankSnapshot({ week: 20, showLog: [{ week: 20, score: 60 }, { week: 18, score: 90 }] });
  const run = startWeekly(road, 1, base);
  const now = blankSnapshot({ week: 22, showLog: [{ week: 22, score: 70 }, { week: 21, score: 50 }, { week: 20, score: 60 }] });
  assert.deepEqual(weeklySteps(road, run, now).map((v) => v.done), [true, true, false]);
  const crowd = getWeeklyChallenge('crowd-pleaser')!;
  const views = weeklySteps(crowd, startWeekly(crowd, 1, base), now);
  assert.deepEqual(views.map((v) => v.done), [true, true, false], 'a 90 from before the week does not count for 85+');
});

test('goals scale with the career they started from', () => {
  assert.equal(roundGoal(1234), 1200);
  assert.equal(roundGoal(56_789), 57_000);
  assert.equal(roundGoal(7.4), 7);
  assert.equal(fanGoal(blankSnapshot({ stats: { ...blankSnapshot().stats, fans: 40 } }), 0.1, 150), 150, 'a newcomer gets the floor');
  assert.equal(fanGoal(blankSnapshot({ stats: { ...blankSnapshot().stats, fans: 12_000_000 } }), 0.1, 150), 1_200_000);
  assert.ok(earnGoal(blankSnapshot({ fameLevel: 8 }), 4) > earnGoal(blankSnapshot({ fameLevel: 1 }), 4) * 100);
  const hit = getWeeklyChallenge('hot-streak')!;
  const low = weeklySteps(hit, startWeekly(hit, 1, blankSnapshot({ fameLevel: CHART_FAME - 1 })), blankSnapshot());
  const high = weeklySteps(hit, startWeekly(hit, 1, blankSnapshot({ fameLevel: CHART_FAME })), blankSnapshot({ fameLevel: CHART_FAME }));
  assert.match(low[2].label, /fans/);
  assert.match(high[2].label, /Hot 100/);
});

test('the streak: weeks in a row, across lives, once per week', () => {
  let s = recordWeek(EMPTY_STREAK, { index: 10, id: 'a', artistName: 'A', at: 1 });
  assert.deepEqual([s.count, s.best, s.total, s.lastIndex], [1, 1, 1, 10]);
  s = recordWeek(s, { index: 11, id: 'b', artistName: 'B', at: 2 });
  assert.equal(s.count, 2);
  const again = recordWeek(s, { index: 11, id: 'b', artistName: 'C', at: 3 });
  assert.equal(again, s, 'the same week in another life counts once');
  assert.equal(liveStreak(s, 11), 2, 'alive in the week it was made');
  assert.equal(liveStreak(s, 12), 2, 'alive through the next week');
  assert.equal(liveStreak(s, 13), 0, 'a missed week breaks it');
  s = recordWeek(s, { index: 14, id: 'c', artistName: 'C', at: 4 });
  assert.deepEqual([s.count, s.best, s.total], [1, 2, 3]);
  assert.ok(weeklyReward(4).vibes > weeklyReward(1).vibes);
  assert.deepEqual(weeklyReward(50), weeklyReward(6), 'the bonus is capped');
});
