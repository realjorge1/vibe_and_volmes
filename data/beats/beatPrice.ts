import { getCareerStage } from '../../systems/career/careerStage';
import { beatDeal, type BeatDeal } from '../../systems/music/beatDeals';
import type { Beat, SongDraft } from '../../types/audio';
import { BEAT_CATALOG, getBeat } from './beatCatalog';

/** This beat's price and availability for the artist as they stand right now. */
export function dealFor(beat: Beat): BeatDeal {
  return beatDeal(beat, BEAT_CATALOG, getCareerStage().id);
}

/** What the song's beat costs at release. The old flow's beats were always free. */
export function draftBeatCost(draft: SongDraft | null): number {
  if (!draft?.voiceFirst) return 0;
  const beat = getBeat(draft.beatId);
  return beat ? dealFor(beat).cost : 0;
}
