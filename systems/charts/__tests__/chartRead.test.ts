import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ChartFactorBreakdown } from '../../../types/music';
import {
  CHART_FACTOR_ROWS,
  chartVerdict,
  movement,
  rankLine,
  weakestFactor,
} from '../chartRead';

/**
 * The sentences the player reads at the most important moment in the game.
 *
 * These lived inline in `app/chart-modal.tsx` and `ChartBreakdown.tsx`, where
 * nothing could reach them — this project has no renderer, so view logic
 * inside a component is covered by the typecheck and by nothing else. They
 * are pure now, so they are covered here.
 */

test('movement: a new entry, a climb, a slide and a hold', () => {
  assert.deepEqual(movement(14, null), { kind: 'new', places: 0, text: 'NEW' });
  assert.deepEqual(movement(8, 14), { kind: 'up', places: 6, text: '▲6' });
  assert.deepEqual(movement(21, 14), { kind: 'down', places: 7, text: '▼7' });
  assert.deepEqual(movement(14, 14), { kind: 'same', places: 0, text: '=' });
});

test('movement: number one from off the chart still reads as new', () => {
  // A debut at the top is the loudest thing that can happen; it must not be
  // reported as a climb from nowhere.
  assert.equal(movement(1, null).kind, 'new');
});

test('chartVerdict: the number one beats everything else', () => {
  assert.equal(chartVerdict(1, null), 'NUMBER ONE.');
  assert.equal(chartVerdict(1, 4), 'NUMBER ONE.');
  assert.equal(chartVerdict(1, 1), 'NUMBER ONE.');
});

test('chartVerdict: a first top ten is called, a held one is not', () => {
  assert.equal(chartVerdict(7, null), 'Top ten.', 'straight in at seven');
  assert.equal(chartVerdict(7, 19), 'Top ten.', 'up from nineteen');
  // Already inside the ten last month: that is holding, not arriving.
  assert.equal(chartVerdict(7, 9), 'Holding.');
  assert.equal(chartVerdict(4, 9), 'Climbing.', 'five places up is a climb');
});

test('chartVerdict: direction of travel outside the ten', () => {
  assert.equal(chartVerdict(20, 30), 'Climbing.');
  assert.equal(chartVerdict(40, 30), 'Sliding.');
  // Small moves are not news either way.
  assert.equal(chartVerdict(28, 30), 'Holding.');
  assert.equal(chartVerdict(33, 30), 'Holding.');
});

test('chartVerdict: every position and move produces a sentence', () => {
  for (let pos = 1; pos <= 100; pos++) {
    for (const last of [null, 1, 10, 50, 100]) {
      const line = chartVerdict(pos, last);
      assert.ok(line.length > 0, `#${pos} from ${last} said nothing`);
    }
  }
});

test('rankLine: the contest explains the position', () => {
  assert.equal(rankLine(1, 0), 'Nothing out-played it. Number one.');
  assert.equal(rankLine(2, 1), '1 record out-played it this month.');
  assert.equal(rankLine(14, 13), '13 records out-played it this month.');
  // Never "0 records out-played it" under a position that is not number one.
  assert.equal(rankLine(5, 0), '1 record out-played it this month.');
});

test('weakestFactor: names the lowest of the six', () => {
  const factors: ChartFactorBreakdown = {
    streams: 80,
    socialBuzz: 40,
    playlistSupport: 12,
    trendAlignment: 55,
    labelBacking: 60,
    reputation: 70,
  };
  const weak = weakestFactor(factors);
  assert.equal(weak.key, 'playlistSupport');
  assert.equal(weak.label, 'Playlist');
  assert.equal(weak.value, 12);
});

test('weakestFactor: always returns one of the rows it draws', () => {
  const flat: ChartFactorBreakdown = {
    streams: 50,
    socialBuzz: 50,
    playlistSupport: 50,
    trendAlignment: 50,
    labelBacking: 50,
    reputation: 50,
  };
  const keys = CHART_FACTOR_ROWS.map((r) => r.key);
  assert.ok(keys.includes(weakestFactor(flat).key));
  assert.equal(CHART_FACTOR_ROWS.length, 6, 'six forces, six bars');
  // The labels are what the player reads; none may be blank.
  for (const row of CHART_FACTOR_ROWS) assert.ok(row.label.length > 0);
});
