import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Track } from '../../../types/music';
import { BASE_STATS } from '../../../constants/gameConfig';
import { MAX_PROMO, PROMO_CHANNELS, VIDEO_TIERS } from '../../../data/music/promo';
import {
  bookable,
  channelCost,
  combinePromo,
  describePlan,
  planCost,
  promoteTrack,
  riskChance,
  rollPromo,
  togglePromo,
} from '../promo';

test('promo catalog: unique ids, every channel and video priced and bookable somewhere', () => {
  assert.equal(new Set(PROMO_CHANNELS.map((c) => c.id)).size, PROMO_CHANNELS.length);
  assert.equal(new Set(VIDEO_TIERS.map((v) => v.id)).size, VIDEO_TIERS.length);
  const top = bookable(9);
  assert.equal(top.channels.length, PROMO_CHANNELS.length);
  assert.equal(top.videos.length, VIDEO_TIERS.length);
  const unknown = bookable(0);
  assert.ok(unknown.channels.length >= 1, 'an unknown can still pitch playlists');
  assert.ok(!unknown.channels.includes('late-night'), 'late night waits for a name');
});

test('promo costs grow with fame and are capped', () => {
  assert.ok(channelCost('radio-tour', 5_000_000) > channelCost('radio-tour', 10_000));
  const cap = PROMO_CHANNELS.find((c) => c.id === 'radio-tour')!.cost.cap;
  assert.ok(channelCost('radio-tour', 1e12) <= cap);
  assert.equal(planCost({ promo: [], video: null }, 1_000_000), 0);
});

test('togglePromo: never more than MAX_PROMO channels', () => {
  let plan: Parameters<typeof togglePromo>[0] = [];
  for (const c of PROMO_CHANNELS) plan = togglePromo(plan, c.id);
  assert.equal(plan.length, MAX_PROMO);
  assert.equal(togglePromo(plan, plan[0]).length, MAX_PROMO - 1, 'tapping again drops it');
});

test('combinePromo: points capped at 100, multipliers multiply', () => {
  const all = combinePromo({ promo: ['toktalk-push', 'late-night', 'magazine-cover'], video: 'big-budget' });
  assert.ok(all.buzz <= 100);
  assert.ok(all.streamsMult > 1.3);
  assert.equal(combinePromo({ promo: [], video: null }).streamsMult, 1);
});

test('risk: weaker singers fail live TV more, and the team cuts every backfire', () => {
  const live = PROMO_CHANNELS.find((c) => c.id === 'late-night')!.risk!;
  const weak = riskChance(live, { ...BASE_STATS, vocalSkill: 20 });
  const strong = riskChance(live, { ...BASE_STATS, vocalSkill: 90 });
  assert.ok(weak > strong);

  const plan = { promo: ['toktalk-push', 'podcast-circuit', 'magazine-cover'] as const, video: 'big-budget' as const };
  const alwaysBad = () => 0;
  const noTeam = rollPromo({ promo: [...plan.promo], video: plan.video }, BASE_STATS, alwaysBad, 1);
  assert.ok(noTeam.every((o) => o.kind === 'backfire'));
  const team = rollPromo({ promo: [...plan.promo], video: plan.video }, BASE_STATS, () => 0.25, () => 0.01);
  assert.ok(team.every((o) => o.kind !== 'backfire'), 'a great team keeps it clean');
});

test('promoteTrack: longer run, a shot at catching fire, the plan stamped on the song', () => {
  const t: Track = {
    id: 't',
    title: 'Song',
    type: 'single',
    genre: 'pop',
    releasedAtWeek: 1,
    quality: 60,
    replayValue: 60,
    originality: 60,
    mainstreamAppeal: 60,
    peakChartPosition: null,
    peakFans: 0,
    weeklyStreams: 1000,
    totalStreams: 1000,
    status: 'charting',
    wentViral: false,
    momentum: { growth: 1.2, buildWeeks: 2, fade: 0.55, fansPerStream: 0.01, audienceFans: 1000, breakoutChance: 0 },
  };
  const plan = { promo: ['radio-tour' as const, 'toktalk-push' as const], video: 'indie-video' as const };
  const out = promoteTrack(t, combinePromo(plan), plan);
  assert.ok(out.momentum!.fade > 0.55);
  assert.ok(out.momentum!.breakoutChance > 0);
  assert.deepEqual(out.promo, plan.promo);
  assert.equal(out.video, 'indie-video');
  assert.match(describePlan(plan), /radio tour, toktalk push and music video/);
});
