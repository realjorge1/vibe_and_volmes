import { useEffect } from 'react';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useMusicStore } from '../store/musicStore';
import { useLabelStore } from '../store/labelStore';
import { useCrossoverStore } from '../store/crossoverStore';
import { usePressStore } from '../store/pressStore';
import { useTourStore } from '../store/tourStore';
import { useRivalryStore } from '../store/rivalryStore';
import { useMogulStore } from '../store/mogulStore';
import { useMetaStore } from '../store/metaStore';
import { useGuideStore } from '../store/guideStore';
import { syncDisclosure } from '../systems/guide/sync';
import { hintFor, type HintDef, type HintScreen } from '../systems/guide/hints';
import type { RevealId } from '../systems/guide/disclosure';
import { HINTS } from '../data/guide/hints';

/** A reveal announced as new for this long after it happened (game weeks). */
const NEW_FOR_WEEKS = 30;

/**
 * Keeps the reveals current: re-checks whenever anything that can reveal a
 * part of the game changes. Mounted once, in the game layout.
 */
export function useDisclosureSync(): void {
  useEffect(() => {
    const run = () => {
      syncDisclosure();
    };
    run();
    const stores = [usePlayerStore, useGameStore, useLabelStore, useCrossoverStore, usePressStore, useTourStore, useRivalryStore, useMogulStore];
    const unsubs = stores.map((s) => s.subscribe(run));
    return () => unsubs.forEach((u) => u());
  }, []);
}

/** Whether a part of the game is showing yet. */
export function useRevealed(id: RevealId): boolean {
  return useGuideStore((s) => s.revealed[id] !== undefined);
}

/** The one hint this screen shows right now, and how to close it for good. */
export function useHint(screen: HintScreen, pendingCount = 0): { hint: HintDef | null; dismiss: () => void } {
  const week = useGameStore((s) => s.week);
  const releases = useMusicStore((s) => s.discography.length);
  const revealed = useGuideStore((s) => s.revealed);
  const seen = useMetaStore((s) => s.hintsSeen);
  const newReveals = (Object.entries(revealed) as [RevealId, number][])
    .filter(([, at]) => at > 0 && week - at <= NEW_FOR_WEEKS)
    .map(([id]) => id);
  const hint = hintFor(screen, { week, releases, pendingCount, newReveals }, seen, HINTS);
  return { hint, dismiss: () => hint && useMetaStore.getState().dismissHint(hint.id) };
}
