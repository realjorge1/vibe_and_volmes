import { resetFakeDb } from '../../__testing__/nativeMocks';
import test from 'node:test';
import assert from 'node:assert/strict';
import type { CareerPhase } from '../../../types/industry';
import { usePlayerStore } from '../../../store/playerStore';
import { useCareerStore } from '../../../store/careerStore';
import { emptyBundle } from '../../simulation/influenceGraph';
import { weeklyArc } from '../careerArcEngine';
import { fanErosion, AUDIENCE_PATIENCE } from '../../music/fanGrowth';

/**
 * THE CAREER ARC HAS TO BE ABLE TO HAPPEN.
 *
 * Every phase past `come-up` used to be unreachable: momentum was measured
 * from `bundle.fansDelta`, which leaves out everything the chart engine adds,
 * so a twenty-year career sat in `come-up` for all 240 months with momentum
 * never passing 16 (breakthrough needs more than 20). And nothing took fans
 * back at scale, so a fall could not be detected even in principle. These
 * tests walk the whole machine so neither can regress quietly.
 */

function fresh(): void {
  resetFakeDb();
  useCareerStore.getState().reset?.();
  usePlayerStore.getState().createPlayer({
    artistName: 'Arc',
    realName: 'Arc Tester',
    gender: 'nonbinary',
    genre: 'pop' as never,
    city: 'lagos',
    archetype: 'indie-dreamer' as never,
    startAge: 20,
  });
  useCareerStore.getState().setArc({
    phase: 'come-up',
    phaseStartedWeek: 1,
    momentum: 0,
    peakFans: 0,
    peakWeek: 1,
    comebackCount: 0,
    weeksSincePeak: 0,
    lastFans: undefined,
  });
}

/** Put the artist on `fans` and run one arc month. */
function month(week: number, fans: number): CareerPhase {
  usePlayerStore.getState().setStatDirect('fans', fans);
  weeklyArc(emptyBundle(), week);
  return useCareerStore.getState().arc.phase;
}

/** Run months of fan counts and collect every phase the career passed through. */
function walk(path: number[], from = 2): CareerPhase[] {
  const seen: CareerPhase[] = [];
  path.forEach((fans, i) => {
    const phase = month(from + i, fans);
    if (seen[seen.length - 1] !== phase) seen.push(phase);
  });
  return seen;
}

test('momentum reads the artist\'s real fan movement, not just the bundle\'s', () => {
  fresh();
  // A month of serious growth has to register as serious momentum. The old
  // code saw bundle.fansDelta (zero here) and read this as a flat month.
  month(2, 10_000);
  month(3, 20_000);
  const { momentum } = useCareerStore.getState().arc;
  assert.ok(momentum > 20, `doubling the fan base should be momentum, got ${momentum}`);
});

test('the come-up reaches the breakthrough, and the breakthrough reaches the peak', () => {
  fresh();
  // Steady strong growth from nothing to a million.
  const climb: number[] = [];
  let fans = 2_000;
  for (let i = 0; i < 40; i++) {
    fans = Math.round(fans * 1.25);
    climb.push(fans);
  }
  const seen = walk(climb);
  assert.ok(seen.includes('breakthrough'), `never broke through: ${seen.join(' → ')}`);
  assert.ok(seen.includes('peak'), `never peaked: ${seen.join(' → ')}`);
});

test('a fall from the peak reaches the plateau, then the decline', () => {
  fresh();
  const climb: number[] = [];
  let fans = 2_000;
  for (let i = 0; i < 40; i++) {
    fans = Math.round(fans * 1.25);
    climb.push(fans);
  }
  walk(climb);
  assert.equal(useCareerStore.getState().arc.phase, 'peak');

  // Then the audience drifts away for a few years.
  const slide: number[] = [];
  for (let i = 0; i < 40; i++) {
    fans = Math.round(fans * 0.94);
    slide.push(fans);
  }
  const seen = walk(slide, 100);
  assert.ok(seen.includes('plateau'), `never plateaued: ${seen.join(' → ')}`);
  assert.ok(seen.includes('decline'), `never declined: ${seen.join(' → ')}`);
});

test('and a decline can still turn into a comeback', () => {
  fresh();
  let fans = 2_000;
  const climb: number[] = [];
  for (let i = 0; i < 40; i++) {
    fans = Math.round(fans * 1.25);
    climb.push(fans);
  }
  walk(climb);
  const slide: number[] = [];
  for (let i = 0; i < 40; i++) {
    fans = Math.round(fans * 0.94);
    slide.push(fans);
  }
  walk(slide, 100);
  assert.equal(useCareerStore.getState().arc.phase, 'decline');

  // The record that brings them back.
  const rise: number[] = [];
  for (let i = 0; i < 20; i++) {
    fans = Math.round(fans * 1.3);
    rise.push(fans);
  }
  const seen = walk(rise, 200);
  assert.ok(seen.includes('comeback'), `never came back: ${seen.join(' → ')}`);
});

test('fans drift away only after the audience runs out of patience', () => {
  // Still releasing, or recently: nothing is lost.
  assert.equal(fanErosion(1_000_000, 0, 50), 0);
  assert.equal(fanErosion(1_000_000, AUDIENCE_PATIENCE, 50), 0);
  // Then it ramps, and keeps ramping.
  const early = fanErosion(1_000_000, AUDIENCE_PATIENCE + 3, 50);
  const later = fanErosion(1_000_000, AUDIENCE_PATIENCE + 18, 50);
  assert.ok(early > 0, 'silence should eventually cost something');
  assert.ok(later > early, 'the longer the silence, the faster they go');
  // A loyal fan base holds on.
  assert.ok(
    fanErosion(1_000_000, AUDIENCE_PATIENCE + 18, 100) <
      fanErosion(1_000_000, AUDIENCE_PATIENCE + 18, 0),
    'loyalty should slow the drift'
  );
  // And it is never a wipeout.
  assert.ok(fanErosion(1_000_000, 500, 0) <= 1_000_000 * 0.05);
  // A new artist with almost nobody doesn't get kicked while they're down.
  assert.equal(fanErosion(100, 500, 0), 0);
});
