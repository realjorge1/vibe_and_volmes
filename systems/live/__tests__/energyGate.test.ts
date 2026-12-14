import { resetAllStores } from '../../__testing__/resetStores';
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
import { lifestyleBurn, sideJobPay, SIDE_JOB_ENDS_AT, SIDE_JOB_PAY } from '../../simulation/lifestyle';

function fresh(week = 1, energy = 100): void {
  resetAllStores();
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

/** A month past the ramp, where moving on costs the full price. */
const FULL_PRICE_MONTH = ENERGY_COST.freeMonths + ENERGY_COST.rampMonths + 6;

test('the first year is free, then a month starts costing', () => {
  assert.equal(advanceEnergyCost(1), 0);
  assert.equal(advanceEnergyCost(ENERGY_COST.freeMonths), 0);
  assert.ok(advanceEnergyCost(ENERGY_COST.freeMonths + 1) > 0);
  assert.equal(advanceEnergyCost(FULL_PRICE_MONTH), ENERGY_COST.advance);
});

test('moving on spends energy, and a free month spends none', () => {
  // Life nibbles at energy a little either way, so compare the two months.
  const spentIn = (week: number) => {
    fresh(week, 60);
    runWeekTransition([], []);
    return 60 - usePlayerStore.getState().player!.stats.energy;
  };
  const free = spentIn(5);
  const paid = spentIn(FULL_PRICE_MONTH);
  assert.ok(free < ENERGY_COST.advance / 2, `a free month barely touches it (spent ${free})`);
  assert.ok(paid >= ENERGY_COST.advance, `a paid month costs the full price (spent ${paid})`);
});

test('out of energy, the calendar waits and says how long', () => {
  fresh(FULL_PRICE_MONTH, ENERGY_COST.advance - 1);
  const locked = advanceGate();
  assert.equal(locked.locked, true);
  assert.equal(locked.cost, ENERGY_COST.advance);
  assert.ok(locked.msLeft > 0);

  fresh(FULL_PRICE_MONTH, ENERGY_COST.advance);
  assert.equal(advanceGate().locked, false);

  // Inside the free year nothing locks, even at zero.
  fresh(5, 0);
  assert.equal(advanceGate().locked, false);
});

test('a wait is measured against the real recharge rate', () => {
  fresh(FULL_PRICE_MONTH, 0);
  const perPoint = LIVE_CONFIG.ENERGY_FULL_RECHARGE_MS / LIVE_CONFIG.ENERGY_MAX;
  const now = useLiveStore.getState().energyUpdatedAt;
  assert.equal(msUntilEnergy(10, now), 10 * perPoint);
  fresh(FULL_PRICE_MONTH, 10);
  assert.equal(msUntilEnergy(10, now), 0);
});

test('waiting really does unlock it', () => {
  fresh(FULL_PRICE_MONTH, 0);
  const start = useLiveStore.getState().energyUpdatedAt;
  assert.equal(advanceGate().locked, true);
  const later = start + advanceGate().msLeft + 1;
  reconcileEnergy(later);
  assert.equal(advanceGate(later).locked, false);
});

test('a test build can switch the wait off', () => {
  fresh(FULL_PRICE_MONTH, 0);
  setFlagForTests('energyGate', false);
  assert.equal(advanceGate().locked, false);
  resetFlagsForTests();
  assert.equal(advanceGate().locked, true);
});

test('a full life cannot be finished in a week of real time', () => {
  // The absolute fastest: nothing but Advance, never wasting a point of
  // recharge. Summed from the real cost function so the ramp is included.
  const months = 60 * 12;
  let energyNeeded = 0;
  for (let m = 1; m <= months; m++) energyNeeded += advanceEnergyCost(m);
  const perDay = (24 * 3_600_000 * LIVE_CONFIG.ENERGY_MAX) / LIVE_CONFIG.ENERGY_FULL_RECHARGE_MS;
  assert.ok(energyNeeded / perDay > 7, `${(energyNeeded / perDay).toFixed(1)} days at the very least`);
});

test('the cost of a month ramps in instead of falling off a cliff', () => {
  // The first year is free, so a first sitting has room to hook.
  assert.equal(advanceEnergyCost(1), 0);
  assert.equal(advanceEnergyCost(ENERGY_COST.freeMonths), 0);

  // The month after that costs something, but nothing like full price — the
  // regression here is a step straight from 0 to 10, which turned the game
  // from one-tap-a-month into a five-hour wait between two adjacent months.
  const first = advanceEnergyCost(ENERGY_COST.freeMonths + 1);
  assert.ok(first > 0, 'the free ride does end');
  assert.ok(
    first <= ENERGY_COST.advance / 4,
    `the first paid month costs ${first}, which is a cliff, not a ramp`
  );

  // It only ever gets more expensive, and settles at the full price.
  let prev = 0;
  for (let m = 1; m <= ENERGY_COST.freeMonths + ENERGY_COST.rampMonths + 12; m++) {
    const cost = advanceEnergyCost(m);
    assert.ok(cost >= prev, `month ${m} got cheaper than month ${m - 1}`);
    assert.ok(cost <= ENERGY_COST.advance, `month ${m} costs more than full price`);
    prev = cost;
  }
  assert.equal(advanceEnergyCost(ENERGY_COST.freeMonths + ENERGY_COST.rampMonths), ENERGY_COST.advance);
  assert.equal(advanceEnergyCost(600), ENERGY_COST.advance);
});

test('the side job carries a new artist, then fades into the music', () => {
  const burn = lifestyleBurn(500, 1);
  // Nothing coming in from music: the job covers the bills and a little over.
  assert.ok(sideJobPay(0, 0, burn) >= burn, 'it covers a shared flat and a little over');
  // Below the bills the artist still works the full month, so they can save.
  assert.equal(sideJobPay(50_000, burn * 0.8, burn), sideJobPay(50_000, 0, burn));
  // Past the bills the shifts come off gradually — it tapers, it does not snap.
  assert.ok(sideJobPay(50_000, burn + SIDE_JOB_PAY / 2, burn) < sideJobPay(50_000, burn, burn));
  // Once the music clears the bills by a month's wage, the job is gone.
  assert.equal(sideJobPay(50_000, burn + SIDE_JOB_PAY, burn), 0);
  assert.equal(sideJobPay(SIDE_JOB_ENDS_AT, 0, burn), 0, 'and nobody famous is still doing shifts');
});

test('quitting the side job can never cost the artist money', () => {
  // The regression this guards: the job used to be withdrawn on fan count
  // alone, so the month an artist "made it" their income fell off a cliff and
  // their balance dropped for over a year. Earning MORE from music must never
  // leave the artist with less at the end of the month.
  const burn = lifestyleBurn(500, 1);
  const take = (income: number) => income + sideJobPay(120_000, income, burn) - burn;
  let prev = -Infinity;
  for (let income = 0; income <= burn + SIDE_JOB_PAY * 3; income += 1) {
    const now = take(income);
    assert.ok(
      now >= prev - 1,
      `earning $${income} from music nets $${now}, down from $${prev} a dollar earlier`
    );
    prev = now;
  }
  // And the handover itself is flat: the shifts come off exactly as fast as
  // the music replaces them.
  assert.equal(take(burn), take(burn + SIDE_JOB_PAY));
});

test('a new artist can actually save money', () => {
  // Over a YEAR, not over one month. The flash layer is the month's small
  // weather (systems/life/flashTick) and it can take up to about $1,500 — far
  // more than a new artist's monthly surplus — so asserting that every single
  // month ends up ahead was a one-in-several-runs failure waiting to happen,
  // and it fired on whichever test was unlucky rather than on this one.
  //
  // What the side job is actually for is that a year of grinding leaves the
  // artist better off than they started. That is what this checks.
  fresh(2, 100);
  const before = usePlayerStore.getState().player!.money;
  for (let i = 0; i < 12; i++) {
    usePlayerStore.getState().setStatDirect('energy', 100);
    runWeekTransition([], []);
  }
  const after = usePlayerStore.getState().player!.money;
  assert.ok(after > before, `a year of work left them on $${after}, down from $${before}`);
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
