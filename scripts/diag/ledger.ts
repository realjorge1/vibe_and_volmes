/**
 * Where the money actually goes, by career year. Diagnostic only: plays one
 * career the way the playtest bot does and totals the ledger per year per
 * kind, so a dip in the money curve can be attributed instead of guessed at.
 *
 *   node --import tsx scripts/diag/ledger.ts [months]
 */
import { resetFakeDb } from '../../systems/__testing__/nativeMocks';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useCareerStore } from '../../store/careerStore';
import { initializeFirstWeek, runWeekTransition } from '../../systems/weekEngine';
import { getAvailableChoices } from '../../systems/events/eventEngine';
import { applyConsequence } from '../../systems/events/consequenceApplicator';
import { releaseQuickTrack } from '../../systems/music/quickRelease';
import { WEEKS_PER_YEAR } from '../../constants/gameConfig';
import { useMusicStore } from '../../store/musicStore';
import { useCalendarStore } from '../../store/calendarStore';

const WEEKS = Number(process.argv[2] ?? 120);
/** Month the artist stops putting anything out. Default: never. */
const QUIET_FROM = Number(process.argv[3] ?? Number.MAX_SAFE_INTEGER);
let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

const all = new Map<string, { week: number; kind: string; amount: number; note: string }>();
const money: { week: number; money: number; fans: number }[] = [];
const phases = new Map<string, number>();
const momentum: number[] = [];

resetFakeDb();
usePlayerStore.getState().createPlayer({
  artistName: 'Diag', realName: 'Diag', gender: 'female', genre: 'hip-hop',
  city: 'atlanta', archetype: 'underground-rapper', startAge: 19,
});
initializeFirstWeek();

for (let w = 1; w <= WEEKS; w++) {
  for (let guard = 0; guard < 12; guard++) {
    const g = useGameStore.getState();
    const event = g.activeEvents[g.pendingEventIndex];
    if (!event) break;
    const choices = getAvailableChoices(event, g.playerTags, usePlayerStore.getState().player!.money);
    const choice = choices.length > 0 ? choices[Math.floor(rnd() * choices.length)] : event.choices[0];
    const result = applyConsequence(choice.consequences, g.week);
    g.resolveCurrentEvent(choice.id, {
      eventId: event.id, choiceId: choice.id, week: g.week,
      flavorText: result.flavorText, category: event.category,
    });
  }
  // Release regularly, then (optionally) go quiet, so the diagnostic can show
  // whether the career arc's third act is reachable at all.
  if (w % 4 === 0 && w <= QUIET_FROM) releaseQuickTrack({});
  // Energy is not what this measures, so it never gates the month here.
  usePlayerStore.getState().setStatDirect('energy', 100);
  runWeekTransition([], []);
  // The store keeps only a rolling window of the ledger, so scrape it every
  // month and keep the union — otherwise the early years are already gone.
  for (const e of useCareerStore.getState().economy.ledger) {
    all.set(`${e.week}|${e.kind}|${e.amount}|${e.note}`, e);
  }
  money.push({ week: w, money: usePlayerStore.getState().player!.money, fans: usePlayerStore.getState().player!.stats.fans });
  const arc = useCareerStore.getState().arc;
  phases.set(arc.phase, (phases.get(arc.phase) ?? 0) + 1);
  momentum.push(arc.momentum);
}

const ledger = [...all.values()];
const years = new Map<number, Map<string, number>>();
for (const e of ledger) {
  const y = Math.floor((Math.max(1, e.week) - 1) / WEEKS_PER_YEAR) + 1;
  if (!years.has(y)) years.set(y, new Map());
  const m = years.get(y)!;
  m.set(e.kind, (m.get(e.kind) ?? 0) + e.amount);
}
const kinds = [...new Set(ledger.map((e) => e.kind))].sort();
console.log(`ledger entries kept: ${ledger.length} (the store caps history, so the earliest years can be clipped)`);
console.log(`final money: ${Math.round(usePlayerStore.getState().player!.money)} · fans: ${Math.round(usePlayerStore.getState().player!.stats.fans)}`);
console.log(['year', ...kinds, 'NET'].join('\t'));
for (const y of [...years.keys()].sort((a, b) => a - b)) {
  const m = years.get(y)!;
  const row = kinds.map((k) => Math.round(m.get(k) ?? 0));
  console.log([y, ...row, row.reduce((a, b) => a + b, 0)].join('\t'));
}

console.log('');
console.log(['month','money','fans'].join('	'));
for (const m of money) {
  if (m.week % 6 === 0 || m.week <= 3) console.log([m.week, Math.round(m.money), Math.round(m.fans)].join('	'));
}

// What the chart actually told the artist, year by year.
const peaks = useMusicStore.getState().discography
  .map((t) => ({ year: Math.floor((t.releasedAtWeek - 1) / WEEKS_PER_YEAR) + 1, peak: t.peakChartPosition }))
  .sort((a, b) => a.year - b.year);
console.log('');
console.log('releases by year -> peak chart positions (null = never charted)');
const byYear = new Map<number, (number | null)[]>();
for (const r of peaks) {
  if (!byYear.has(r.year)) byYear.set(r.year, []);
  byYear.get(r.year)!.push(r.peak);
}
for (const y of [...byYear.keys()].sort((a, b) => a - b)) {
  console.log(`year ${y}: ${byYear.get(y)!.map((p) => (p === null ? '-' : p)).join(', ')}`);
}
const pool = useCalendarStore.getState().npcSongs.map((s) => Math.round(s.score)).sort((a, b) => b - a);
console.log('');
console.log(`the field at the end (${pool.length} world songs): top10 ${pool.slice(0, 10).join(', ')} | median ${pool[Math.floor(pool.length / 2)]} | min ${pool[pool.length - 1]}`);

console.log('');
console.log('career arc phases reached (months in each):');
for (const [p, n] of phases) console.log(`  ${p}: ${n}`);
const sorted = [...momentum].sort((a, b) => a - b);
console.log(`momentum range: min ${sorted[0]?.toFixed(1)} · median ${sorted[Math.floor(sorted.length / 2)]?.toFixed(1)} · max ${sorted[sorted.length - 1]?.toFixed(1)}`);
