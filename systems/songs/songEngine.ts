import type { Player, PlayerStats } from '../../types/player';
import type { SongDraft, ProducedSong } from '../../types/audio';
import type { ReleaseResult } from '../../types/music';
import type { SocialReactionType } from '../../types/events';
import type { ReleaseRollout } from '../../types/audio';
import { evaluateSong } from '../../audio/scoring/scoreEngine';
import { buildProducedSong, producedSongToTrack } from '../../audio/metadata/songMetadata';
import { getBeat } from '../../data/beats/beatCatalog';
import { simulateRelease, type ReleaseChartOpts } from '../music/musicEngine';
import { chartField, liveChartReads } from '../charts/chartContext';
import { combineFeatures } from '../../data/collabs/featureRoster';
import { clamp } from '../../utils/random';
import { combinePromo, promoteTrack, type PromoPlan } from '../music/promo';

/** Marketing money → a 0-100 push score, with diminishing returns. */
function marketingToScore(budget: number): number {
  if (budget <= 0) return 0;
  return clamp(Math.sqrt(budget / 50_000) * 100, 0, 100);
}

/** First-week stream multiplier and social buzz base per rollout strategy. */
const ROLLOUT_STREAM_MULT: Record<ReleaseRollout, number> = {
  surprise: 1.05,
  standard: 1.0,
  campaign: 1.15,
};
const ROLLOUT_BUZZ: Record<ReleaseRollout, number> = {
  surprise: 55,
  standard: 35,
  campaign: 45,
};

/**
 * The bridge between the Phase 2 creator tools and the Phase 1 simulation.
 *
 * A produced song is scored by the (simulated) AI evaluator, projected onto
 * the existing `Track` model so charts/discography/social keep working
 * untouched, then run through the same `simulateRelease` math the quick-drop
 * path uses — except the numbers come from what the player actually made, not
 * a random stat blend. The studio screen wires the result into the stores
 * exactly like the old release flow.
 */

export interface ProduceResult {
  song: ProducedSong;
  release: ReleaseResult;
  /** Feed these into weekEngine.refreshSocial so the world reacts. */
  reactions: SocialReactionType[];
}

function reactionsFor(
  release: ReleaseResult,
  song: ProducedSong
): SocialReactionType[] {
  const out: SocialReactionType[] = [];
  switch (release.reception) {
    case 'viral':
      out.push('viral', 'positive');
      break;
    case 'smash':
      out.push('viral', 'positive');
      break;
    case 'hit':
      out.push('positive');
      break;
    case 'solid':
      out.push('positive');
      break;
    case 'mixed':
      out.push('mixed');
      break;
    case 'flop':
      out.push('negative');
      break;
  }
  if (song.controversial) {
    // Divisive drops start arguments; a bad divisive drop can tip to cancel.
    out.push(release.reception === 'flop' ? 'cancel' : 'mixed');
  }
  return out;
}

export function produceAndRelease(
  player: Player,
  week: number,
  draft: SongDraft,
  /** Who the artist is right now (traits, era, comeback): see systems/music/releaseHooks. */
  boost: { streamsMult: number; criticsBonus: number } = { streamsMult: 1, criticsBonus: 0 }
): ProduceResult {
  const beat = getBeat(draft.beatId);

  const score = evaluateSong({
    player,
    beat,
    lyrics: draft.lyrics,
    recording: draft.recording,
    mix: draft.mix,
  });

  const song = buildProducedSong({ draft, player, week, score, beat });
  const track = producedSongToTrack(song, week);

  // Translate the release plan (beat, collaborators, rollout, marketing) +
  // live world state into the multi-factor chart inputs.
  const combo = combineFeatures(draft.collaborators);
  // The promo run (channels + video) replaces the old flat marketing budget;
  // drafts from before promo keep the budget.
  const plan = draftPlan(draft);
  const promo = plan ? combinePromo(plan) : null;
  const marketingScore = promo ? promo.marketing : marketingToScore(draft.marketingBudget);
  const reads = liveChartReads(player.stats);
  const opts: ReleaseChartOpts = {
    // Release day is a contest too: the debut is ranked against whatever the
    // world already has out this week.
    field: chartField(week),
    streamMultiplier:
      ROLLOUT_STREAM_MULT[draft.rollout] *
      (1 + (marketingScore / 100) * 0.8) *
      (1 + (combo.reach / 100) * 0.6) *
      (promo?.streamsMult ?? 1) *
      boost.streamsMult,
    criticsBonus: boost.criticsBonus + (promo?.critics ?? 0),
    chartFactors: {
      socialBuzz: clamp(ROLLOUT_BUZZ[draft.rollout] + combo.reach * 0.25 + (promo?.buzz ?? 0), 0, 100),
      playlistSupport: clamp(
        (beat?.producerReputation ?? 0) * 0.4 +
          marketingScore * 0.45 +
          reads.labelBacking * 0.15 +
          combo.credibility * 0.2 +
          (promo?.playlist ?? 0),
        0,
        100
      ),
      trendAlignment: reads.trendAlignment,
      labelBacking: reads.labelBacking,
      reputation: reads.reputation,
    },
    persist: {
      producerReputation: beat?.producerReputation ?? 0,
      marketingSeed: marketingScore,
      collabReach: combo.reach,
    },
  };

  const simulated = simulateRelease(player, track, opts);
  // The plan behind it shapes the song's run (longevity, a chance to catch fire).
  const release = plan && promo ? { ...simulated, track: promoteTrack(simulated.track, promo, plan) } : simulated;

  // Keep the produced-song record and the charted track in lock-step.
  song.popularity = clamp(
    Math.round(
      song.popularity * 0.5 +
        (release.reception === 'viral' || release.reception === 'smash' ? 100 : 50) *
          0.5
    ),
    1,
    100
  );
  return {
    song,
    release,
    reactions: reactionsFor(release, song),
  };
}

/** The draft's promo plan, or null for a draft from before promo existed. */
export function draftPlan(draft: SongDraft): PromoPlan | null {
  if (draft.promo === undefined && draft.video === undefined) return null;
  return { promo: draft.promo ?? [], video: draft.video ?? null };
}

/** Stat deltas applied to the player after a produced release. */
export function releaseStatDeltas(
  release: ReleaseResult,
  energyCost: number
): { stat: keyof PlayerStats; delta: number }[] {
  const flop = release.reception === 'flop';
  return [
    { stat: 'fans', delta: release.fansGained },
    { stat: 'energy', delta: -energyCost },
    { stat: 'industryRespect', delta: flop ? -2 : 4 },
    { stat: 'reputation', delta: flop ? -1 : 1 },
    { stat: 'creativity', delta: 1 },
  ];
}
