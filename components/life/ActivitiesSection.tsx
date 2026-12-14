import { View } from 'react-native';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useProgressionStore } from '../../store/progressionStore';
import { useActivityStore } from '../../store/activityStore';
import { ACTIVITY_CATEGORIES, LIFE_ACTIVITIES } from '../../data/life/lifeActions';
import { activityAvailability } from '../../systems/life/activityEngine';
import { useLegalStore } from '../../store/legalStore';
import { useRouter } from 'expo-router';
import { buildActivityContext } from '../../systems/life/lifeContext';
import { playerDoActivity } from '../../systems/simulation/playerActions';
import { STAT_LABELS } from '../../constants/gameConfig';
import { formatMoney } from '../../utils/formatters';
import { formatFanCount } from '../../utils/statHelpers';
import type { LifeActivity } from '../../types/life';
import type { EventConsequence } from '../../types/events';
import { Rail, PhotoCard } from '../game/Rail';
import type { GameToast } from '../game/ResultPanel';
import { activityPhoto } from '../../systems/visuals/activityArt';
import { effectTier, effectTone, statSnapshot } from '../../systems/events/effects';
import { playReaction } from '../../audio/sfx/sfx';
import { pickPhoto } from '../../systems/visuals/photoIndex';

/** Short, signed effect chips for the result card, loudest first. */
function effectChips(c: EventConsequence, energy: number): string[] {
  const chips: string[] = [];
  if (c.fansDelta) chips.push(`${c.fansDelta > 0 ? '+' : '−'}${formatFanCount(Math.abs(c.fansDelta))} fans`);
  if (c.moneyDelta) chips.push(`${c.moneyDelta > 0 ? '+' : '−'}${formatMoney(Math.abs(c.moneyDelta))}`);
  for (const s of c.statChanges ?? []) {
    if (!s.delta) continue;
    chips.push(`${STAT_LABELS[s.stat] ?? s.stat} ${s.delta > 0 ? '+' : '−'}${Math.abs(s.delta)}`);
  }
  if (energy) chips.push(`Energy −${energy}`);
  return chips;
}

/** What a card costs, in one short line. */
function costLabel(a: LifeActivity): string {
  const energy = a.energyCost ? `${a.energyCost} energy` : 'Free';
  return a.moneyCost ? `${energy} · ${formatMoney(a.moneyCost)}` : energy;
}

/**
 * Life · Activities: rows of things to do this week, one row per category,
 * each thing a picture and a name. A tap resolves on the spot, shows its
 * result at the top, and writes the same line into the Deck.
 */
export function ActivitiesSection({
  onToast,
  focus,
}: {
  onToast: (t: GameToast | null) => void;
  /** A category to put first: where a "next move" on Home was pointing. */
  focus?: string;
}) {
  // Subscriptions only: they re-render the list when anything the gates
  // read changes. The context itself is rebuilt from the stores below.
  usePlayerStore((s) => s.player);
  useGameStore((s) => s.playerTags);
  useProgressionStore((s) => s.level);
  useActivityStore((s) => s.lastDone);
  useLegalStore((s) => s.activeCase);
  const router = useRouter();

  const ctx = buildActivityContext();
  if (!ctx) return null;

  const run = (a: LifeActivity) => {
    // A launcher (the escape) is played on its own screen.
    if (a.opens) {
      onToast(null);
      router.push(a.opens as never);
      return;
    }
    const before = statSnapshot();
    const res = playerDoActivity(a.id);
    if (res.ok) {
      const after = statSnapshot();
      playReaction(effectTone(before, after), effectTier(before, after));
    }
    if (!res.ok) {
      onToast({ line: res.reason, warn: true });
      return;
    }
    onToast({
      label: a.label,
      line: res.result.line,
      effects: effectChips(res.result.consequences, a.energyCost),
      posted: res.posted,
      planted: !!res.result.consequences.plantSeed,
    });
  };

  return (
    <View>
      {ACTIVITY_CATEGORIES.filter((cat) => (ctx.inJail ? cat.id === 'jail' : cat.id !== 'jail'))
        // The category you came here for leads; the rest keep their order.
        .sort((a, b) => (a.id === focus ? -1 : b.id === focus ? 1 : 0))
        .map((cat) => (
        <Rail key={cat.id} title={cat.label}>
          {LIFE_ACTIVITIES.filter((a) => a.category === cat.id).map((a) => {
            const av = activityAvailability(a, ctx);
            return (
              <PhotoCard
                key={a.id}
                photo={activityPhoto(a.id) ?? pickPhoto(['lifestyle'], a.id)}
                title={a.label}
                sub={av.ok ? costLabel(a) : av.reason}
                locked={!av.ok && av.locked}
                dim={!av.ok && !av.locked}
                onPress={() => (av.ok ? run(a) : onToast({ line: av.reason, warn: true }))}
              />
            );
          })}
        </Rail>
      ))}
    </View>
  );
}
