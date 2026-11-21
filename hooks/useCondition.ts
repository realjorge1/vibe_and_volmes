import { useMemo } from 'react';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useLegalStore } from '../store/legalStore';
import { usePressStore } from '../store/pressStore';
import { useMusicStore } from '../store/musicStore';
import { BEHIND_TAG } from '../systems/life/assetTick';
import { fameStars } from '../systems/progression/fameStars';
import { conditionOf, type Condition } from '../systems/look/condition';

/** The artist's condition right now (systems/look/condition), kept current from the stores. */
export function useCondition(): Condition {
  const energy = usePlayerStore((s) => Math.round(s.player?.stats.energy ?? 0));
  const mental = usePlayerStore((s) => Math.round(s.player?.stats.mentalHealth ?? 50));
  const money = usePlayerStore((s) => s.player?.money ?? 0);
  const fans = usePlayerStore((s) => s.player?.stats.fans ?? 0);
  const week = useGameStore((s) => s.week);
  const behind = useGameStore((s) => s.playerTags.includes(BEHIND_TAG));
  const legalCase = useLegalStore((s) => s.activeCase);
  const controversies = usePressStore((s) => s.controversies.filter((c) => !c.resolved && !c.strategyApplied).length);
  const chartHistory = useMusicStore((s) => s.chartHistory);
  const discography = useMusicStore((s) => s.discography);

  const stars = fameStars(fans).stars;
  const jailed = legalCase?.stage === 'jailed' && legalCase.releaseWeek !== null && legalCase.jailStartWeek !== null;
  const total = jailed ? legalCase.releaseWeek! - legalCase.jailStartWeek! : 0;
  const served = jailed ? Math.min(total, week - legalCase.jailStartWeek! + 1) : 0;
  const fugitive = legalCase?.stage === 'fugitive';

  const bestChart = useMemo(() => {
    let best: number | null = null;
    for (const e of chartHistory) if (e.week === week && (best === null || e.position < best)) best = e.position;
    return best;
  }, [chartHistory, week]);
  const viral = useMemo(() => discography.some((t) => t.wentViral && t.releasedAtWeek >= week - 2), [discography, week]);

  return useMemo(
    () =>
      conditionOf({
        energy,
        mentalHealth: mental,
        money,
        behind,
        stars,
        legal: jailed ? { stage: 'jailed', served, total } : fugitive ? { stage: 'fugitive' } : null,
        controversies,
        bestChart,
        viral,
      }),
    [energy, mental, money, behind, stars, jailed, served, total, fugitive, controversies, bestChart, viral]
  );
}
