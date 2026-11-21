import type { CareerStageId } from '../../constants/careerStages';
import { CAREER_STAGES } from '../../constants/careerStages';
import type { Beat, BeatGenre } from '../../types/audio';

/**
 * What a beat costs. Prices are ranked within each genre, never across the
 * whole catalog, so a broke novice can always record in any category they like:
 * every genre has free beats. Better producers cost more, and the best won't
 * work with a complete unknown.
 */

export type BeatTier = 'free' | 'lease' | 'exclusive';

export interface BeatDeal {
  tier: BeatTier;
  cost: number;
  locked: boolean;
  /** Why it's locked, for the screen. */
  lockReason: string | null;
}

const FREE_PER_GENRE = 2;
const LEASE_PER_GENRE = 2;
/** The top producers in each genre start taking your calls here. */
const EXCLUSIVE_FROM: CareerStageId = 'emerging';

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function stageIndex(id: CareerStageId): number {
  return CAREER_STAGES.findIndex((s) => s.id === id);
}

/** Least respected first, so a beat's place in its genre decides its price. */
function genreRanking(genre: BeatGenre, catalog: readonly Beat[]): Beat[] {
  return catalog
    .filter((b) => b.genre === genre)
    .sort(
      (a, b) =>
        a.producerReputation - b.producerReputation || a.quality - b.quality || a.id.localeCompare(b.id)
    );
}

export function beatDeal(beat: Beat, catalog: readonly Beat[], stage: CareerStageId): BeatDeal {
  const rank = genreRanking(beat.genre, catalog).findIndex((b) => b.id === beat.id);
  if (rank < FREE_PER_GENRE) return { tier: 'free', cost: 0, locked: false, lockReason: null };

  const rep = beat.producerReputation;
  if (rank < FREE_PER_GENRE + LEASE_PER_GENRE) {
    return { tier: 'lease', cost: roundTo(rep * rep * 0.15, 50), locked: false, lockReason: null };
  }

  const locked = stageIndex(stage) < stageIndex(EXCLUSIVE_FROM);
  const needed = CAREER_STAGES[stageIndex(EXCLUSIVE_FROM)].label;
  return {
    tier: 'exclusive',
    cost: roundTo(rep * rep * rep * 0.02, 500),
    locked,
    lockReason: locked ? `${beat.producer} only works with ${needed} artists and up` : null,
  };
}

/**
 * The order to swipe through: one beat from each genre in turn, so the first
 * few swipes show how different the same voice can sound. The player's own lane
 * comes first, and the free beats come up first within a genre.
 */
export function orderBeats(beats: readonly Beat[], flatters: (beat: Beat) => boolean): Beat[] {
  const groups = new Map<BeatGenre, Beat[]>();
  for (const beat of beats) {
    const group = groups.get(beat.genre);
    if (group) group.push(beat);
    else groups.set(beat.genre, [beat]);
  }
  const lanes = [...groups.values()]
    .map((group) =>
      [...group].sort((a, b) => a.producerReputation - b.producerReputation || a.id.localeCompare(b.id))
    )
    .sort((a, b) => Number(flatters(b[0])) - Number(flatters(a[0])));

  const out: Beat[] = [];
  for (let round = 0; out.length < beats.length; round++) {
    for (const lane of lanes) {
      if (round < lane.length) out.push(lane[round]);
    }
  }
  return out;
}
