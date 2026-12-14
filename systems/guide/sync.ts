import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useLabelStore } from '../../store/labelStore';
import { useCrossoverStore } from '../../store/crossoverStore';
import { usePressStore } from '../../store/pressStore';
import { useTourStore } from '../../store/tourStore';
import { useRivalryStore } from '../../store/rivalryStore';
import { useMogulStore } from '../../store/mogulStore';
import { useProgressionStore } from '../../store/progressionStore';
import { useGuideStore } from '../../store/guideStore';
import { VENTURES } from '../../data/mogul/ventures';
import { canStartLabel } from '../mogul/mogulEngine';
import { isEnabled } from '../../constants/featureFlags';
import { revealsDue, type DisclosureFacts, type RevealId } from './disclosure';

/** The disclosure facts, read from the stores. */
export function disclosureFacts(): DisclosureFacts | null {
  const player = usePlayerStore.getState().player;
  if (!player) return null;
  const label = useLabelStore.getState();
  const crossover = useCrossoverStore.getState();
  const press = usePressStore.getState();
  const tour = useTourStore.getState();
  const mogul = useMogulStore.getState();
  const level = useProgressionStore.getState().level;
  const fans = player.stats.fans;
  return {
    fans,
    hasContract: !!label.contract,
    pastContracts: label.pastContracts.length,
    labelOffers: label.offers.length,
    crossoverOffers: crossover.offers.length,
    crossoverDeals: crossover.deals.length + crossover.credits.length,
    activeControversies: press.controversies.filter((c) => !c.resolved).length,
    interviewPending: !!press.pendingInterview,
    onTour: !!tour.activeTour,
    toursDone: tour.tourHistory.length,
    rivals: Object.values(useRivalryStore.getState().rivals).filter((r) => r.intensity > 5).length,
    ownsLabel: !!mogul.label,
    ventures: mogul.ventures.length,
    canStartLabel: canStartLabel(fans, level, player.money, !!mogul.label).ok,
    canStartVenture: VENTURES.some((d) => fans >= d.minFans && level >= d.minLevel && player.money >= d.cost),
    mogulEnabled: isEnabled('mogulEmpire'),
  };
}

/** Record whatever the career has grown into. Returns what appeared just now. */
export function syncDisclosure(): RevealId[] {
  const facts = disclosureFacts();
  if (!facts) return [];
  return useGuideStore.getState().sync(revealsDue(facts), useGameStore.getState().week);
}
