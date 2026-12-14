import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { FlashEvent } from '../../../types/flash';
import { ALL_FLASH } from '../../../data/events/flash';
import {
  FLASH_ENERGY_BUDGET,
  clampEnergyCost,
  countFor,
  crowdScale,
  eligible,
  flashChips,
  resolve,
  rollFlashes,
  standing,
  type FlashContext,
} from '../flashEngine';

const BASE: FlashContext = {
  stars: 2,
  netWorth: 25_000,
  fans: 10_000,
  ownPlace: true,
  hasCar: true,
  hasPartner: true,
  hasKid: true,
  hasPet: true,
  free: true,
  released: true,
  recent: [],
};

/** A random source that walks a fixed list, so a roll is reproducible. */
function seq(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

test('every flash event has an id, a line and a kind, and no two share an id', () => {
  const seen = new Set<string>();
  for (const e of ALL_FLASH) {
    assert.ok(e.id, 'an event with no id');
    assert.ok(e.text.length > 10, `${e.id}: no line`);
    assert.ok(e.kind, `${e.id}: no kind`);
    assert.ok(['good', 'bad', 'odd'].includes(e.tone), `${e.id}: bad tone`);
    assert.ok(!seen.has(e.id), `duplicate id: ${e.id}`);
    seen.add(e.id);
  }
});

test('there are enough of them to not repeat for years', () => {
  // Three a month at the very most, and nothing comes round for 36 months.
  assert.ok(ALL_FLASH.length > 150, `only ${ALL_FLASH.length} flash events`);
});

test('standing softens a loss as an artist gets richer, but never deletes it', () => {
  assert.ok(standing(0) < standing(100_000));
  assert.ok(standing(100_000) < standing(5_000_000));
  // A hundred times the money is not a hundred times the stakes.
  assert.ok(standing(2_500_000) / standing(25_000) < 15);
  assert.equal(standing(1_000_000_000), 18);
});

test('a fixed cost stays fixed and a scaled one grows', () => {
  const fixed: FlashEvent = { id: 'x', kind: 'phone', tone: 'bad', text: 'x', money: -100 };
  const scaled: FlashEvent = { ...fixed, id: 'y', scale: true };
  const rich = { ...BASE, netWorth: 4_000_000 };
  assert.equal(resolve(fixed, rich).money, -100);
  assert.ok(resolve(scaled, rich).money < -1000);
  assert.ok(Math.abs(resolve(scaled, { ...BASE, netWorth: 0 }).money) < 100);
});

test('fans move against the size of the room', () => {
  const e: FlashEvent = { id: 'z', kind: 'fame', tone: 'good', text: 'z', fans: 10, scale: true };
  assert.ok(resolve(e, { ...BASE, fans: 2_000_000 }).fans > resolve(e, { ...BASE, fans: 500 }).fans);
  assert.equal(crowdScale(0), 0.5);
});

test('a life you do not have cannot happen to you', () => {
  const needsCar: FlashEvent = { id: 'c', kind: 'street', tone: 'bad', text: 'c', needs: 'car' };
  assert.equal(eligible(needsCar, BASE), true);
  assert.equal(eligible(needsCar, { ...BASE, hasCar: false }), false);

  const famous: FlashEvent = { id: 'f', kind: 'fame', tone: 'good', text: 'f', minStars: 4 };
  assert.equal(eligible(famous, BASE), false);
  assert.equal(eligible(famous, { ...BASE, stars: 5 }), true);

  const early: FlashEvent = { id: 'e', kind: 'food', tone: 'bad', text: 'e', maxStars: 1 };
  assert.equal(eligible(early, BASE), false);
});

test('something that just happened does not happen again', () => {
  const e = ALL_FLASH[0];
  assert.equal(eligible(e, { ...BASE, recent: [e.id] }), false);
});

test('a month holds at most three things, and never two from the same corner of a life', () => {
  for (let i = 0; i < 200; i++) {
    const out = rollFlashes(ALL_FLASH, BASE, Math.random);
    assert.ok(out.length <= 3);
    const kinds = out.map((o) => o.kind);
    assert.equal(new Set(kinds).size, kinds.length, 'two of the same kind in one month');
    const ids = out.map((o) => o.id);
    assert.equal(new Set(ids).size, ids.length, 'the same event twice in one month');
  }
});

test('most months are quiet, some are empty', () => {
  assert.equal(countFor(seq([0.1])), 0);
  assert.equal(countFor(seq([0.5])), 1);
  assert.equal(countFor(seq([0.8])), 2);
  assert.equal(countFor(seq([0.99])), 3);
});

test('chips read as a sentence about money, fans and stats', () => {
  const out = resolve(
    { id: 'q', kind: 'home', tone: 'bad', text: 'q', money: -400, fans: -5, stats: [{ stat: 'energy', delta: -8 }] },
    BASE
  );
  const chips = flashChips(out, (s) => s, (n) => `$${n}`, (n) => String(n));
  assert.deepEqual(chips, ['−$400', '−5 fans', 'energy −8']);
});

test('a stat change of zero is not a chip', () => {
  const out = resolve({ id: 'q2', kind: 'home', tone: 'odd', text: 'q', stats: [{ stat: 'energy', delta: 0 }] }, BASE);
  assert.deepEqual(flashChips(out, (s) => s, String, String), []);
});

test('a small misfortune can tire you but can never take the game away', () => {
  const stats = [{ stat: 'energy', delta: -14 }, { stat: 'mentalHealth', delta: -5 }];

  // Plenty of energy, full budget: it still only costs the budget.
  const rich = clampEnergyCost(stats, 80, 10, FLASH_ENERGY_BUDGET);
  assert.equal(rich.stats[0].delta, -FLASH_ENERGY_BUDGET);
  assert.equal(rich.budget, 0);
  // Everything that is not energy is left exactly as written.
  assert.deepEqual(rich.stats[1], { stat: 'mentalHealth', delta: -5 });

  // Close to the floor: it only takes what is above it.
  assert.equal(clampEnergyCost(stats, 12, 10, FLASH_ENERGY_BUDGET).stats[0].delta, -2);

  // At or below the floor the calendar needs: it takes nothing at all.
  assert.equal(clampEnergyCost(stats, 10, 10, FLASH_ENERGY_BUDGET).stats[0].delta, 0);
  assert.equal(clampEnergyCost(stats, 3, 10, FLASH_ENERGY_BUDGET).stats[0].delta, 0);

  // The budget is spent across the month, not per event.
  const first = clampEnergyCost(stats, 80, 10, FLASH_ENERGY_BUDGET);
  const second = clampEnergyCost(stats, 77, 10, first.budget);
  assert.equal(second.stats[0].delta, 0);

  // Energy a month gives back is never clamped.
  const gift = clampEnergyCost([{ stat: 'energy', delta: 12 }], 3, 10, 0);
  assert.deepEqual(gift.stats, [{ stat: 'energy', delta: 12 }]);
});
