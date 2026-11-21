import { resetFakeDb } from '../../__testing__/nativeMocks';
import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceEnergyCost, ENERGY_COST, LIVE_CONFIG } from '../../../constants/liveConfig';
import { resetFlagsForTests, setFlagForTests } from '../../../constants/featureFlags';
import { advanceGate, msUntilEnergy, reconcileEnergy } from '../energySystem';
import { initializeFirstWeek, runWeekTransition } from '../../weekEngine';
import { usePlayerStore } from '../../../store/playerStore';
import { useGameStore } from '../../../store/gameStore';
import { useLiveStore } from '../../../store/liveStore';
import { formatDate, formatWait, shortDate } from '../../../utils/formatters';
import { lifestyleBurn, sideJobPay, SIDE_JOB_ENDS_AT } from '../../simulation/lifestyle';

function fresh(week = 1, energy = 100): void {
  resetFakeDb();
  useGameStore.getState().reset();
  usePlayerStore.getState().createPlayer({
    artistName: 'Nova',
    realName: 'Sam Ade',
    gender: 'male',
    genre: 'pop' as never,
    city: 'lagos',
    archetype: 'street-hustler' as never,
    startAge: 21,
  });
  useGameStore.getState().startGame();
  initializeFirstWeek();
  useGameStore.getState().setWeek(week);
  usePlayerStore.getState().setStatDirect('energy', energy);
  useLiveStore.getState().setEnergyUpdatedAt(Date.now());
}

test('the first year is free, then every month costs', () => {
  assert.equal(advanceEnergyCost(1), 0);
  assert.equal(advanceEnergyCost(ENERGY_COST.freeMonths), 0);
  assert.equal(advanceEnergyCost(ENERGY_COST.freeMonths + 1), ENERGY_COST.advance);
});

test('moving on spends energy, and a free month spends none', () => {
  // Life nibbles at energy a little either way, so compare the two months.
  const spentIn = (week: number) => {
    fresh(week, 60);
    runWeekTransition([], []);
    return 60 - usePlayerStore.getState().player!.stats.energy;
  };
  const free = spentIn(5);
  const paid = spentIn(20);
  assert.ok(free < ENERGY_COST.advance / 2, `a free month barely touches it (spent ${free})`);
  assert.ok(paid >= ENERGY_COST.advance, `a paid month costs the full price (spent ${paid})`);
});

test('out of energy, the calendar waits and says how long', () => {
  fresh(20, ENERGY_COST.advance - 1);
  const locked = advanceGate();
  assert.equal(locked.locked, true);
  assert.equal(locked.cost, ENERGY_COST.advance);
  assert.ok(locked.msLeft > 0);

  fresh(20, ENERGY_COST.advance);
  assert.equal(advanceGate().locked, false);

  // Inside the free year nothing locks, even at zero.
  fresh(5, 0);
  assert.equal(advanceGate().locked, false);
});

test('a wait is measured against the real recharge rate', () => {
  fresh(20, 0);
  const perPoint = LIVE_CONFIG.ENERGY_FULL_RECHARGE_MS / LIVE_CONFIG.ENERGY_MAX;
  const now = useLiveStore.getState().energyUpdatedAt;
  assert.equal(msUntilEnergy(10, now), 10 * perPoint);
  fresh(20, 10);
  assert.equal(msUntilEnergy(10, now), 0);
});

test('waiting really does unlock it', () => {
  fresh(20, 0);
  const start = useLiveStore.getState().energyUpdatedAt;
  assert.equal(advanceGate().locked, true);
  const later = start + advanceGate().msLeft + 1;
  reconcileEnergy(later);
  assert.equal(advanceGate(later).locked, false);
});

test('a test build can switch the wait off', () => {
  fresh(20, 0);
  setFlagForTests('energyGate', false);
  assert.equal(advanceGate().locked, false);
  resetFlagsForTests();
  assert.equal(advanceGate().locked, true);
});

test('a full life cannot be finished in a week of real time', () => {
  // The absolute fastest: nothing but Advance, never wasting a point of recharge.
  const months = 60 * 12;
  const energyNeeded = (months - ENERGY_COST.freeMonths) * ENERGY_COST.advance;
  const perDay = (24 * 3_600_000 * LIVE_CONFIG.ENERGY_MAX) / LIVE_CONFIG.ENERGY_FULL_RECHARGE_MS;
  assert.ok(energyNeeded / perDay > 7, `${(energyNeeded / perDay).toFixed(1)} days at the very least`);
});

test('the side job carries a new artist, then fades into the music', () => {
  assert.ok(sideJobPay(0) > lifestyleBurn(500, 1), 'it covers a shared flat and a little over');
  assert.ok(sideJobPay(50_000) < sideJobPay(1_000));
  assert.equal(sideJobPay(SIDE_JOB_ENDS_AT), 0);
});

test('a new artist can actually save money', () => {
  fresh(2, 100);
  const before = usePlayerStore.getState().player!.money;
  runWeekTransition([], []);
  assert.ok(usePlayerStore.getState().player!.money > before);
});

test('time reads as months and years', () => {
  assert.equal(formatDate(1), 'January, Year 1');
  assert.equal(formatDate(12), 'December, Year 1');
  assert.equal(formatDate(13), 'January, Year 2');
  assert.equal(shortDate(26), 'Feb Y3');
  assert.equal(formatWait(30_000), '1m');
  assert.equal(formatWait(24 * 60_000), '24m');
  assert.equal(formatWait(65 * 60_000), '1h 5m');
  assert.equal(formatWait(120 * 60_000), '2h');
});
