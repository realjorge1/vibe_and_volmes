import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Track } from '../../../types/music';
import {
  streamScore,
  computeChartScore,
  chartPositionFromScore,
  getChartPosition,
  updateWeeklyCharts,
  type ChartContext,
} from '../chartEngine';

// chartEngine is pure (types + clamp only), so it's safe under the node runner.

const ZERO = {
  socialBuzz: 0,
  playlistSupport: 0,
  trendAlignment: 0,
  labelBacking: 0,
  reputation: 0,
};

test('streamScore: monotonic and bounded 0-100', () => {
  assert.equal(streamScore(0), 0);
  assert.ok(streamScore(1_000) < streamScore(1_000_000));
  assert.ok(streamScore(200_000_000) <= 100);
  assert.ok(streamScore(100_000_000) >= 99); // saturates at a superstar's week
});

test('computeChartScore: bounded, and streams are the dominant factor', () => {
  const none = computeChartScore({ weeklyStreams: 0, ...ZERO }).score;
  assert.equal(none, 0);

  const all = computeChartScore({
    weeklyStreams: 50_000_000,
    socialBuzz: 100,
    playlistSupport: 100,
    trendAlignment: 100,
    labelBacking: 100,
    reputation: 100,
  }).score;
  assert.ok(all > 95 && all <= 100);

  // Maxing streams alone must move the score more than maxing any other single
  // factor — streams carry the largest weight.
  const streamsOnly = computeChartScore({ weeklyStreams: 50_000_000, ...ZERO })
    .score;
  const buzzOnly = computeChartScore({
    weeklyStreams: 0,
    ...ZERO,
    socialBuzz: 100,
  }).score;
  assert.ok(streamsOnly > buzzOnly);
});

test('computeChartScore: support factors cannot chart a song nobody streams', () => {
  const maxed = {
    socialBuzz: 100,
    playlistSupport: 100,
    trendAlignment: 100,
    labelBacking: 100,
    reputation: 100,
  };
  const tiny = computeChartScore({ weeklyStreams: 800, ...maxed }).score;
  assert.equal(chartPositionFromScore(tiny), null, 'hype alone does not chart');
  const big = computeChartScore({ weeklyStreams: 2_000_000, ...maxed }).score;
  const bigBare = computeChartScore({ weeklyStreams: 2_000_000, ...ZERO }).score;
  assert.ok(big - bigBare > 40, 'full support once people are really streaming');
});

test('computeChartScore: factors breakdown is normalized 0-100', () => {
  const { factors } = computeChartScore({
    weeklyStreams: 500_000,
    socialBuzz: 60,
    playlistSupport: 40,
    trendAlignment: 55,
    labelBacking: 30,
    reputation: 70,
  });
  for (const v of Object.values(factors)) {
    assert.ok(v >= 0 && v <= 100);
  }
  assert.equal(factors.socialBuzz, 60);
});

test('chartPositionFromScore: off-chart below threshold, better with higher score', () => {
  assert.equal(chartPositionFromScore(10), null);
  assert.equal(chartPositionFromScore(85), 1);

  let prev = Infinity;
  for (const s of [30, 40, 50, 60, 70, 80, 90]) {
    const pos = chartPositionFromScore(s);
    assert.ok(pos !== null);
    assert.ok((pos as number) <= prev); // higher score → equal-or-better rank
    prev = pos as number;
  }
});

function makeTrack(over: Partial<Track> = {}): Track {
  return {
    id: 't1',
    title: 'Test',
    type: 'single',
    genre: 'pop',
    releasedAtWeek: 1,
    quality: 70,
    replayValue: 60,
    originality: 60,
    mainstreamAppeal: 60,
    peakChartPosition: null,
    peakFans: 0,
    weeklyStreams: 1_000_000,
    totalStreams: 1_000_000,
    status: 'charting',
    wentViral: false,
    ...over,
  };
}

test('updateWeeklyCharts: decays streams and accumulates totals', () => {
  const t = makeTrack();
  const { tracks } = updateWeeklyCharts([t], 2);
  assert.equal(tracks.length, 1);
  assert.ok(tracks[0].weeklyStreams < t.weeklyStreams); // decayed
  assert.ok(tracks[0].totalStreams > t.totalStreams); // accumulated
});

test('updateWeeklyCharts: leaves classic/forgotten tracks untouched', () => {
  const classic = makeTrack({ id: 'c', status: 'classic', weeklyStreams: 5 });
  const { tracks } = updateWeeklyCharts([classic], 5);
  assert.deepEqual(tracks[0], classic);
});

test('updateWeeklyCharts: ctx makes label/trend/reputation lift the position', () => {
  const t = makeTrack({ producerReputation: 80, marketingSeed: 80 });
  const strongCtx: ChartContext = {
    reputation: 90,
    labelBacking: 90,
    trendAlignment: 90,
    buzzForTrack: () => 90,
  };
  const weakCtx: ChartContext = {
    reputation: 0,
    labelBacking: 0,
    trendAlignment: 0,
    buzzForTrack: () => 0,
  };
  const strong = updateWeeklyCharts([t], 2, strongCtx);
  const weak = updateWeeklyCharts([t], 2, weakCtx);
  const sPos = strong.entries[0]?.position ?? 101;
  const wPos = weak.entries[0]?.position ?? 101;
  assert.ok(sPos <= wPos); // more support → equal-or-better chart position
});

// ── The chart as a contest, and as a real 1-100 scale ──────────────────────

test('chartPositionFromScore: the curve is continuous, not ten buckets', () => {
  // Walk the whole chart-worthy range and collect every position it can
  // produce. The old step function could only ever return ten values, so a
  // song peaked at 5 or 10 and never at 7.
  const seen = new Set<number>();
  for (let s = 26; s <= 100; s += 0.25) {
    const pos = chartPositionFromScore(s);
    if (pos !== null) seen.add(pos);
  }
  assert.ok(seen.size > 40, `expected a real scale, got ${seen.size} distinct positions`);
  // And the in-between places a staircase could never reach are reachable.
  for (const wanted of [3, 7, 14, 27, 43, 68]) {
    assert.ok(seen.has(wanted), `position ${wanted} should be reachable`);
  }
});

test('chartPositionFromScore: monotonic across the whole range', () => {
  let prev = Infinity;
  for (let s = 26; s <= 100; s += 0.5) {
    const pos = chartPositionFromScore(s);
    assert.ok(pos !== null);
    assert.ok((pos as number) <= prev, `score ${s} ranked worse than a lower score`);
    prev = pos as number;
  }
});

test('chartPositionFromScore: the field is a real contest', () => {
  // Same record, two different months. Against a quiet field it is number
  // one; against three monsters it is fourth. That is the whole point: the
  // world can push the artist down.
  const quiet = [40, 38, 20];
  const loaded = [97, 95, 92, 40, 38];
  assert.equal(chartPositionFromScore(90, quiet), 1);
  assert.equal(chartPositionFromScore(90, loaded), 4);

  // One rival dropping something huge costs exactly one place.
  assert.equal(chartPositionFromScore(90, [95, 40]), 2);
  assert.equal(chartPositionFromScore(90, [95, 93, 40]), 3);
});

test('chartPositionFromScore: a quiet chart is not an achievement', () => {
  // A thin record in an empty world does NOT back into a number one — its
  // own curve still caps how high it deserves to go.
  const curveOnly = chartPositionFromScore(35);
  assert.equal(chartPositionFromScore(35, []), curveOnly);
  assert.equal(chartPositionFromScore(35, [10, 12]), curveOnly);
  assert.ok((curveOnly as number) > 50, 'a 35 should be a lower-half record');
});

test('chartPositionFromScore: ranked off the chart falls off it', () => {
  // Outscored by more than a hundred records → not on a hundred-place chart.
  const field = Array.from({ length: 140 }, () => 95);
  assert.equal(chartPositionFromScore(60, field), null);
});

test('getChartPosition: streams map continuously too', () => {
  const seen = new Set<number>();
  for (let s = 5_000; s <= 8_000_000; s = Math.round(s * 1.03)) {
    const pos = getChartPosition(s);
    if (pos !== null) seen.add(pos);
  }
  assert.ok(seen.size > 40, `expected a real scale, got ${seen.size} distinct positions`);
  assert.equal(getChartPosition(4_999), null);
  assert.equal(getChartPosition(20_000_000), 1);
});

test('a chart entry records why it landed there', () => {
  // The golden path says the player can see why a song charted where it did.
  // That is only possible if the reading survives the week it was computed in.
  const track = makeTrack({ weeklyStreams: 900_000, releasedAtWeek: 9 });
  const ctx: ChartContext = {
    reputation: 70,
    labelBacking: 60,
    trendAlignment: 55,
    buzzForTrack: () => 48,
    fans: 500_000,
    field: [95, 90, 88, 40, 30],
  };
  const { entries } = updateWeeklyCharts([track], 10, ctx);
  assert.equal(entries.length, 1);
  const entry = entries[0];
  assert.ok(Number.isFinite(entry.score), `score should be a real number, got ${entry.score}`);
  assert.ok(entry.factors, 'the six factors travel with the entry');
  for (const [key, value] of Object.entries(entry.factors ?? {})) {
    assert.ok(Number.isFinite(value), `factor ${key} should be a real number, got ${value}`);
  }
  assert.ok(Number.isFinite(entry.beatenBy), 'the contest is recorded too');
  // beatenBy has to agree with the position the entry was given: you cannot
  // be out-played by more records than there are places above you.
  assert.ok((entry.beatenBy as number) <= entry.position - 1);
});
