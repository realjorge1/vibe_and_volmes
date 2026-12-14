import { advanceEnergyCost, ENERGY_COST, LIVE_CONFIG } from '../../constants/liveConfig';
const perHour = (LIVE_CONFIG.ENERGY_MAX * 3_600_000) / LIVE_CONFIG.ENERGY_FULL_RECHARGE_MS;
let spent = 0;
console.log('month  cost  months-per-full-bar');
for (const m of [1, 6, 12, 13, 14, 16, 18, 20, 24, 25, 36, 60]) {
  const c = advanceEnergyCost(m);
  console.log(String(m).padStart(5), String(c).padStart(5), c === 0 ? '  free' : String(Math.floor(LIVE_CONFIG.ENERGY_MAX / c)).padStart(6));
}
for (let m = 1; m <= 300; m++) spent += advanceEnergyCost(m);
console.log(`\n300 months of advancing costs ${spent} energy = ${(spent / perHour / 24).toFixed(1)} real days of regen (advancing only)`);
console.log(`first paid month costs ${advanceEnergyCost(ENERGY_COST.freeMonths + 1)}, full price from month ${ENERGY_COST.freeMonths + ENERGY_COST.rampMonths}`);
