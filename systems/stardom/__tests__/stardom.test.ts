import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Track } from '../../../types/music';
import { FAN_CEILING, dampFanGain, weeklyGrowthCap } from '../../music/fanGrowth';
import { STARS_BY_LEVEL, fameStars, starGlyphs, starText } from '../../progression/fameStars';
import { FAME_LEVELS } from '../../../constants/gameConfig';
import {
  DIAMOND_UNITS,
  GOLD_UNITS,
  PLATINUM_UNITS,
  STREAMS_PER_UNIT,
  certFor,
  certLabel,
  certRank,
  newCerts,
  newClubs,
} from '../certifications';

// ─── Fan growth ───────────────────────────────────────────────────────────────

test('weekly growth cap: steep while breaking, gentle once known, never zero', () => {
  assert.equal(weeklyGrowthCap(0), 1, 'an unknown can double');
  assert.ok(weeklyGrowthCap(100_000) > weeklyGrowthCap(1_000_000));
  assert.ok(weeklyGrowthCap(1_000_000) > weeklyGrowthCap(10_000_000));
  assert.ok(weeklyGrowthCap(10_000_000) > weeklyGrowthCap(100_000_000));
  assert.ok(weeklyGrowthCap(100_000_000) >= 0.01, 'a superstar still grows');
  assert.ok(weeklyGrowthCap(5e9) >= 0.002);
});

test('dampFanGain: small gains pass almost untouched, runaway gains bend toward the cap', () => {
  const fans = 1_000_000;
  const cap = fans * weeklyGrowthCap(fans);
  assert.ok(dampFanGain(fans, 1_000) >= 950, 'a small gain barely changes');
  const huge = dampFanGain(fans, cap * 50);
  assert.ok(huge < cap, 'never past the cap');
  assert.ok(huge > cap * 0.9, 'but close to it');
  assert.equal(dampFanGain(fans, -500), -500, 'losses pass as-is');
});

test('dampFanGain: nothing grows past the world’s audience', () => {
  assert.equal(dampFanGain(FAN_CEILING, 1e9), 0);
  assert.ok(dampFanGain(FAN_CEILING * 0.9, 1e9) < dampFanGain(FAN_CEILING * 0.1, 1e9));
});

test('a career at the cap every week takes years, not weeks, to reach the top', () => {
  let fans = 200;
  let week = 0;
  while (fans < 1_000_000 && week < 2000) {
    fans += dampFanGain(fans, fans * 100);
    week += 1;
  }
  assert.ok(week > 24, `1M fans took ${week} weeks at the cap`);
  while (fans < 200_000_000 && week < 2000) {
    fans += dampFanGain(fans, fans * 100);
    week += 1;
  }
  assert.ok(week > 150, `Legend took ${week} weeks at the cap`);
  assert.ok(week < 600, 'but a standout career can get there');
});

// ─── Fame stars ───────────────────────────────────────────────────────────────

test('fame stars: one value per fame tier, rising, Legend alone at five', () => {
  assert.equal(STARS_BY_LEVEL.length, FAME_LEVELS.length);
  for (let i = 1; i < STARS_BY_LEVEL.length; i++) assert.ok(STARS_BY_LEVEL[i] > STARS_BY_LEVEL[i - 1]);
  assert.equal(fameStars(0).stars, 0);
  assert.equal(fameStars(250_000_000).stars, 5);
  assert.equal(fameStars(250_000_000).next, null);
});

test('fame stars: progress moves toward the next tier on a log scale', () => {
  const a = fameStars(1_100);
  const b = fameStars(9_000);
  assert.equal(a.level, b.level);
  assert.ok(b.progress > a.progress);
  assert.ok(a.progress >= 0 && b.progress <= 1);
});

test('star glyphs and text', () => {
  assert.deepEqual(starGlyphs(2.5), ['full', 'full', 'half', 'empty', 'empty']);
  assert.equal(starText(2.5), '★★½');
  assert.equal(starText(0), '☆');
});

// ─── Certifications ───────────────────────────────────────────────────────────

const streamsFor = (units: number) => units * STREAMS_PER_UNIT;

test('certifications: gold, platinum multiples, diamond, by units', () => {
  assert.equal(certFor(streamsFor(GOLD_UNITS - 1)), null);
  assert.equal(certFor(streamsFor(GOLD_UNITS))?.level, 'gold');
  assert.equal(certFor(streamsFor(PLATINUM_UNITS))?.level, 'platinum');
  assert.equal(certFor(streamsFor(3 * PLATINUM_UNITS + 10))?.multiple, 3);
  assert.equal(certFor(streamsFor(DIAMOND_UNITS))?.level, 'diamond');
  assert.equal(certLabel({ level: 'platinum', multiple: 1 }), 'Platinum');
  assert.equal(certLabel({ level: 'platinum', multiple: 4 }), '4× Platinum');
  assert.ok(certRank({ level: 'diamond', multiple: 1 }) > certRank({ level: 'platinum', multiple: 9 }));
});

function track(id: string, totalStreams: number, cert?: Track['cert']): Track {
  return {
    id,
    title: id,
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
    totalStreams,
    status: 'fading',
    wentViral: false,
    cert,
  };
}

test('newCerts: only songs that earned more than they hold', () => {
  const tracks = [
    track('none', 1_000),
    track('gold-now', streamsFor(GOLD_UNITS)),
    track('already-gold', streamsFor(GOLD_UNITS + 5), { level: 'gold', multiple: 1, week: 3 }),
    track('gold-to-plat', streamsFor(PLATINUM_UNITS * 2), { level: 'gold', multiple: 1, week: 3 }),
  ];
  const ids = newCerts(tracks).map((c) => c.track.id);
  assert.deepEqual(ids, ['gold-now', 'gold-to-plat']);
});

test('streaming clubs: each joined once', () => {
  assert.deepEqual(newClubs(15_000_000, []).map((c) => c.at), [1_000_000, 10_000_000]);
  assert.deepEqual(newClubs(15_000_000, [1_000_000]).map((c) => c.at), [10_000_000]);
  assert.equal(newClubs(500, []).length, 0);
});
