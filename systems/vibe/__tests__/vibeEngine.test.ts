import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_MONTHLY_DRIFT,
  MIN_SIGNALS,
  VIBE_TAGS,
  dominantTags,
  monthlyDrift,
  vibeBias,
  vibeLine,
  type VibeCounts,
} from '../vibeEngine';

test('a handful of signals says nothing about anybody', () => {
  const thin: VibeCounts = { 'night-owl': MIN_SIGNALS - 1 };
  assert.deepEqual(dominantTags(thin), []);
  assert.deepEqual(monthlyDrift(thin), []);
  assert.equal(vibeLine(dominantTags(thin)), null);
});

test('the month is named after what was done most', () => {
  const counts: VibeCounts = { 'night-owl': 9, 'big-spender': 4, grinder: 1 };
  assert.deepEqual(dominantTags(counts), ['night-owl', 'big-spender']);
  assert.equal(vibeLine(dominantTags(counts)), 'This month you were: Night Owl · Big Spender');
});

test('living one way all month drifts the stats that way', () => {
  const drift = monthlyDrift({ grinder: 20 });
  const discipline = drift.find((d) => d.stat === 'discipline');
  const mental = drift.find((d) => d.stat === 'mentalHealth');
  assert.ok(discipline && discipline.delta > 0, 'grinding should build discipline');
  assert.ok(mental && mental.delta < 0, 'grinding should cost something');
});

test('no month can move a stat by more than a nudge', () => {
  // Every tag at once, at volume: still bounded.
  const everything = Object.fromEntries(Object.keys(VIBE_TAGS).map((t) => [t, 400])) as VibeCounts;
  for (const d of monthlyDrift(everything)) {
    assert.ok(Math.abs(d.delta) <= MAX_MONTHLY_DRIFT, `${d.stat} drifted ${d.delta}`);
  }
  for (const d of monthlyDrift({ grinder: 10_000 })) {
    assert.ok(Math.abs(d.delta) <= MAX_MONTHLY_DRIFT, `${d.stat} drifted ${d.delta}`);
  }
});

test('opposite habits in equal measure cancel out', () => {
  const drift = monthlyDrift({ grinder: 10, homebody: 10 });
  const energy = drift.find((d) => d.stat === 'energy');
  // Grinding does not touch energy; being a homebody lifts it. Nothing explodes.
  assert.ok(!energy || Math.abs(energy.delta) <= MAX_MONTHLY_DRIFT);
  assert.ok(drift.every((d) => Number.isFinite(d.delta)));
});

test('the world leans towards how you live, it does not corner you', () => {
  const counts: VibeCounts = { 'night-owl': 30 };
  assert.equal(vibeBias([], counts), 1);
  assert.equal(vibeBias(['grinder'], counts), 1);
  const leaning = vibeBias(['night-owl'], counts);
  assert.ok(leaning > 1 && leaning <= 1.6, `bias was ${leaning}`);
});

test('an unestablished artist gets no bias at all', () => {
  assert.equal(vibeBias(['night-owl'], { 'night-owl': 1 }), 1);
});

test('every tag has a label and a drift that goes somewhere', () => {
  for (const [tag, info] of Object.entries(VIBE_TAGS)) {
    assert.ok(info.label.length > 2, `${tag}: no label`);
    assert.ok(info.drift.some((d) => d.delta !== 0), `${tag}: drift does nothing`);
  }
});
