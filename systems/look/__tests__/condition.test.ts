import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conditionOf, gradeMatrix, portraitGrade, NEUTRAL_GRADE, type ConditionInput } from '../condition';

const base: ConditionInput = {
  energy: 60,
  mentalHealth: 70,
  money: 2_000,
  behind: false,
  stars: 1,
  legal: null,
  controversies: 0,
  bestChart: null,
  viral: false,
};

test('trouble comes before the highs', () => {
  assert.equal(conditionOf({ ...base, legal: { stage: 'jailed', served: 2, total: 6 }, bestChart: 1 }).key, 'locked-up');
  assert.equal(conditionOf({ ...base, mentalHealth: 10, bestChart: 3 }).key, 'burnt-out');
  assert.equal(conditionOf({ ...base, energy: 5, viral: true }).key, 'running-on-empty');
  assert.equal(conditionOf({ ...base, money: -50, stars: 5 }).key, 'broke');
  assert.equal(conditionOf({ ...base, behind: true }).key, 'broke');
});

test('the highs read from real things: the chart and a viral song', () => {
  assert.equal(conditionOf({ ...base, bestChart: 1 }).key, 'number-one');
  assert.equal(conditionOf({ ...base, bestChart: 7 }).key, 'on-fire');
  assert.match(conditionOf({ ...base, bestChart: 7 }).line, /#7/);
  assert.equal(conditionOf({ ...base, bestChart: 24 }).key, 'on-the-rise');
  assert.equal(conditionOf({ ...base, viral: true }).key, 'going-viral');
});

test('the everyday follows fame, and an unknown starts at the bottom', () => {
  assert.equal(conditionOf({ ...base, stars: 0, energy: 50 }).key, 'unknown');
  assert.equal(conditionOf({ ...base, stars: 4 }).key, 'a-list');
  assert.equal(conditionOf({ ...base, stars: 5 }).key, 'superstar');
  assert.equal(conditionOf({ ...base, energy: 95, mentalHealth: 90 }).key, 'full-tank');
});

test('a bad condition dims and cools the portrait, a high warms it', () => {
  const low = conditionOf({ ...base, energy: 3 });
  assert.equal(low.tone, 'bad');
  assert.ok(low.grade.saturation < 1 && low.grade.brightness < 1 && low.grade.warmth < 0);
  const high = conditionOf({ ...base, bestChart: 1 });
  assert.equal(high.tone, 'good');
  assert.ok(high.grade.saturation > 1 && high.grade.warmth > 0);
});

test('a real photo of the player never gets a dark grade', () => {
  const low = conditionOf({ ...base, legal: { stage: 'jailed', served: 1, total: 3 } });
  assert.deepEqual(portraitGrade(low, true), NEUTRAL_GRADE);
  assert.notDeepEqual(portraitGrade(low, false), NEUTRAL_GRADE);
  const high = conditionOf({ ...base, bestChart: 2 });
  assert.deepEqual(portraitGrade(high, true), high.grade);
});

test('the neutral grade is the identity matrix', () => {
  const m = gradeMatrix(1, 1, 0);
  const id = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
  m.forEach((v, i) => assert.ok(Math.abs(v - id[i]) < 1e-9, `m[${i}] = ${v}`));
  // Black and white: every row reads the same luminance.
  const bw = gradeMatrix(0, 1, 0);
  assert.ok(Math.abs(bw[0] - bw[5]) < 1e-9 && Math.abs(bw[5] - bw[10]) < 1e-9);
});
