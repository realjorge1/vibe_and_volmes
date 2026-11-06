import type { ReleaseResult } from '../../types/music';
import type { PlayerStats } from '../../types/player';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useCareerStore } from '../../store/careerStore';
import { spawnMoment } from '../drama/publish';
import { combinePromo, describePlan, planCost, rollPromo, type PromoPlan, type RiskMult } from './promo';

/**
 * After a release with a promo plan: the artist feels the run (stats), the
 * risky stages roll, and whatever went wrong or right in public becomes a
 * moment. One Deck line tells the run; each backfire gets its own.
 */
export function settlePromo(result: ReleaseResult, plan: PromoPlan, riskMult: RiskMult = 1, paid?: number): void {
  if (plan.promo.length === 0 && !plan.video) return;
  const ps = usePlayerStore.getState();
  const player = ps.player;
  if (!player) return;
  const game = useGameStore.getState();
  const title = `“${result.track.title}”`;

  const combined = combinePromo(plan);
  applyStats(combined.stats);

  game.addStoryLine(`📣 The ${title} push: ${describePlan(plan)}.`, 'career', 'promo');
  const cost = paid ?? planCost(plan, player.stats.fans);
  if (cost > 0) {
    useCareerStore.getState().recordLedger({ week: game.week, amount: -cost, kind: 'marketing', note: `Promo for ${title}` });
  }

  for (const o of rollPromo(plan, player.stats, Math.random, riskMult)) {
    spawnMoment({ ...o.moment, tags: [...(o.moment.tags ?? []), 'promo'] });
    if (o.stats) applyStats(o.stats);
    if (o.line) game.addStoryLine(o.line, 'drama', 'promo');
  }
}

function applyStats(stats: Partial<Record<keyof PlayerStats, number>>): void {
  const changes = (Object.entries(stats) as [keyof PlayerStats, number][])
    .filter(([, d]) => d !== 0)
    .map(([stat, delta]) => ({ stat, delta }));
  if (changes.length > 0) usePlayerStore.getState().updateStats(changes);
}
