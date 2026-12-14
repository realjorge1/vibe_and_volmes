import type { Lyrics, ProducedSong, SongDraft } from '../../types/audio';
import type { ReleaseResult } from '../../types/music';
import { ENERGY_COST } from '../../constants/liveConfig';
import { draftBeatCost } from '../../data/beats/beatPrice';
import { useAudioStore } from '../../store/audioStore';
import { useGameStore } from '../../store/gameStore';
import { useMusicStore } from '../../store/musicStore';
import { usePlayerStore } from '../../store/playerStore';
import { useProgressionStore } from '../../store/progressionStore';
import { useSocialStore } from '../../store/socialStore';
import { trackOnce } from '../telemetry';
import { afterRelease, releaseBoost, stampTrack } from '../music/releaseHooks';
import { planCost } from '../music/promo';
import { settlePromo } from '../music/promoSettle';
import { notifyRelease } from '../notifications/triggers';
import { awardReleaseXp } from '../progression/xpEngine';
import { promoRiskMult } from '../team/teamActions';
import { refreshSocial } from '../weekEngine';
import { draftPlan, produceAndRelease, releaseStatDeltas } from './songEngine';

/**
 * Putting a Studio song out into the world. One path for the release screen
 * and the playtest bot, so what the bot measures is what a player gets.
 */

/** A song you sang costs less than one you didn't: the work was the take. */
export function songEnergyCost(draft: Pick<SongDraft, 'recording'> | null): number {
  return draft?.recording ? ENERGY_COST.song : ENERGY_COST.songNoTake;
}

/** Everything this release costs in money. */
export function draftSpend(draft: SongDraft, fans: number): number {
  const collabs = draft.collaborators.reduce((sum, c) => sum + c.cost, 0);
  const plan = draftPlan(draft);
  return draft.marketingBudget + collabs + (plan ? planCost(plan, fans) : 0) + draftBeatCost(draft);
}

export interface ReleasedSong {
  song: ProducedSong;
  release: ReleaseResult;
  lyrics: Lyrics | null;
}

export function releaseDraft(draft: SongDraft): ReleasedSong | null {
  const player = usePlayerStore.getState().player;
  if (!player) return null;
  const week = useGameStore.getState().week;
  const energy = songEnergyCost(draft);
  const spend = draftSpend(draft, player.stats.fans);
  if (player.stats.energy < energy || player.money < spend) return null;

  const plan = draftPlan(draft);
  const promoSpend = plan ? planCost(plan, player.stats.fans) : 0;
  const lyrics = draft.lyrics;
  // Who the artist is right now (traits, era, a comeback's hype) shapes it.
  const produced = produceAndRelease(player, week, draft, releaseBoost());
  const { song, reactions } = produced;
  // ...and who owns it is stamped on it (masters), plus the story stamps.
  const release = { ...produced.release, track: stampTrack(produced.release.track) };

  const music = useMusicStore.getState();
  const ps = usePlayerStore.getState();
  music.addTrack(release.track);
  trackOnce('first_release');
  music.setLastRelease(release);
  // Release week's plays count whether or not it charted.
  music.addStreams(release.streamCount);
  if (release.chartPosition !== null) {
    music.addChartEntry({
      week,
      trackId: release.track.id,
      trackTitle: release.track.title,
      position: release.chartPosition,
      streams: release.streamCount,
    });
  }
  ps.updateStats(releaseStatDeltas(release, energy));
  if (spend > 0) ps.addMoney(-spend); // pay features + promo
  useAudioStore.getState().commitSong(song); // consumes the draft + persists

  // Shipping a record is a real progression beat.
  awardReleaseXp(release.reception);
  // The label's quota, the era, the comeback, the wants it fulfils.
  afterRelease(release);
  // The promo run: how it felt, and what went right or wrong in public.
  if (plan) settlePromo(release, plan, promoRiskMult(), promoSpend);

  // The world reacts immediately to what was actually made.
  refreshSocial(reactions, []);
  // ...and the artist's phone starts lighting up.
  notifyRelease(release.track.id);

  ps.save();
  music.save();
  useSocialStore.getState().save();
  useGameStore.getState().saveGameState();
  useProgressionStore.getState().save();

  return { song, release, lyrics };
}
