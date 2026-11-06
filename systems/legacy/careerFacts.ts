import type { CareerDossier } from '../../types/legacy';
import type { EndingId } from '../../types/life';
import type { CareerFacts } from '../../types/titles';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useMusicStore } from '../../store/musicStore';
import { useLabelStore } from '../../store/labelStore';
import { useCrossoverStore } from '../../store/crossoverStore';
import { getEnding } from '../../data/life/endings';
import { buildIdentitySnapshot } from '../identity/snapshot';
import { ageAtWeek } from '../life/age';
import { HALFTIME_PLAYED_TAG } from '../crossover/crossoverTick';

/**
 * Everything a career title can look at, read once from the stores as a life
 * ends (before retirement wipes them). The titles themselves are pure
 * (systems/legacy/careerTitles.ts).
 */
export function buildCareerFacts(dossier: CareerDossier, endingId: EndingId): CareerFacts | null {
  const life = buildIdentitySnapshot();
  const player = usePlayerStore.getState().player;
  if (!life || !player) return null;
  const disc = useMusicStore.getState().discography;
  const label = useLabelStore.getState();
  const ending = getEnding(endingId);

  const firstWeek = (weeks: number[]) => (weeks.length > 0 ? Math.min(...weeks) : null);
  const firstTop10 = firstWeek(disc.filter((t) => t.peakChartPosition !== null && t.peakChartPosition <= 10).map((t) => t.releasedAtWeek));
  const firstNumber1 = firstWeek(disc.filter((t) => t.peakChartPosition === 1).map((t) => t.releasedAtWeek));
  const contracts = [label.contract, ...label.pastContracts].filter((c): c is NonNullable<typeof c> => !!c);
  const critics = disc.map((t) => t.criticsScore).filter((c): c is number => typeof c === 'number');

  return {
    life,
    ending: { id: ending.id, kind: ending.kind },
    identity: dossier.identity.label,
    legacyTier: dossier.legacy.tier,
    legacyTotal: dossier.legacy.total,
    generation: player.generation ?? 1,
    startAge: player.startAge,
    firstReleaseWeek: firstWeek(disc.map((t) => t.releasedAtWeek)),
    firstSignedWeek: firstWeek(contracts.map((c) => c.signedWeek)),
    firstTop10Age: firstTop10 !== null ? ageAtWeek(player.startAge, firstTop10) : null,
    firstNumber1Age: firstNumber1 !== null ? ageAtWeek(player.startAge, firstNumber1) : null,
    diamonds: disc.filter((t) => t.cert?.level === 'diamond').length,
    avgCritics: critics.length > 0 ? critics.reduce((a, b) => a + b, 0) / critics.length : null,
    leadRoles: useCrossoverStore.getState().credits.filter((c) => c.tier === 'lead').length,
    halftime: useGameStore.getState().playerTags.includes(HALFTIME_PLAYED_TAG),
  };
}
