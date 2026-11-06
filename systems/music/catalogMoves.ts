import type { Track } from '../../types/music';
import type { Era } from '../../types/identity';
import type { Npc } from '../../types/world';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useMusicStore } from '../../store/musicStore';
import { useIdentityStore } from '../../store/identityStore';
import { useCareerStore } from '../../store/careerStore';
import { useWorldStore } from '../../store/worldStore';
import { releaseQuickTrack } from './quickRelease';
import { spendEnergy } from '../live/energySystem';
import { spawnMoment } from '../drama/publish';
import { saveProgress } from '../persistence';
import { getFameLevelNumber } from '../../utils/statHelpers';
import { generateTrackTitle } from '../../utils/nameGenerator';

/**
 * Catalog moves: getting more life out of songs already out there. A remix
 * puts a song in front of another artist's audience; a deluxe edition brings
 * a whole era back onto playlists with one new song. Each song gets one
 * remix, each era one deluxe.
 */

/** Underground and up: before that, nobody's asking for a remix. */
export const REMIX_MIN_FAME = 3;
export const REMIX_ENERGY = 15;
export const DELUXE_ENERGY = 20;
/** Songs an era needs before a deluxe edition makes sense. */
export const DELUXE_MIN_SONGS = 3;

export type Check = { ok: true; cost: number } | { ok: false; reason: string };

/** Who'd hop on the remix: a working artist from the world, about your size or bigger. */
export function remixPartner(seed: string): Npc | null {
  const world = useWorldStore.getState().world;
  if (!world) return null;
  const pool = world.npcIds
    .map((id) => world.npcs[id])
    .filter((n) => n && n.active && n.role === 'artist' && (n.stage === 'rising' || n.stage === 'established' || n.stage === 'star'));
  if (pool.length === 0) return null;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return pool[Math.abs(h) % pool.length];
}

/** What the feature costs: grows with the partner's following, capped. */
export function remixCost(partner: Npc | null, fans: number): number {
  const followers = partner?.social.followers ?? 0;
  return Math.round(Math.min(500_000, 2_000 + followers * 0.01 + fans * 0.002) / 100) * 100;
}

export function canRemix(track: Track): Check {
  const player = usePlayerStore.getState().player;
  if (!player) return { ok: false, reason: 'No career in progress' };
  if (getFameLevelNumber(player.stats.fans) < REMIX_MIN_FAME) return { ok: false, reason: 'Nobody’s asking for remixes yet' };
  if (track.remixOf) return { ok: false, reason: 'Already a remix' };
  if (track.remixed) return { ok: false, reason: 'Already remixed' };
  const week = useGameStore.getState().week;
  if (week - track.releasedAtWeek < 2) return { ok: false, reason: 'Let it breathe first' };
  const cost = remixCost(remixPartner(track.id), player.stats.fans);
  if (player.money < cost) return { ok: false, reason: `Needs $${cost.toLocaleString('en-US')}` };
  if (player.stats.energy < REMIX_ENERGY) return { ok: false, reason: 'Too tired' };
  return { ok: true, cost };
}

/** Songs worth remixing now, best first. */
export function remixable(limit = 4): Track[] {
  return useMusicStore
    .getState()
    .discography.filter((t) => !t.remixOf && !t.remixed && !t.rerecorded)
    .sort((a, b) => b.totalStreams - a.totalStreams)
    .slice(0, limit);
}

export type MoveResult = { ok: true; title: string } | { ok: false; reason: string };

export function remix(trackId: string): MoveResult {
  const music = useMusicStore.getState();
  const original = music.discography.find((t) => t.id === trackId);
  if (!original) return { ok: false, reason: 'Song not found' };
  const check = canRemix(original);
  if (!check.ok) return check;
  const partner = remixPartner(original.id);
  if (!spendEnergy(REMIX_ENERGY)) return { ok: false, reason: 'Too tired' };
  usePlayerStore.getState().addMoney(-check.cost);

  const player = usePlayerStore.getState().player!;
  // The partner's crowd: up to doubling the reach for someone much bigger.
  const theirs = partner ? Math.min(1, partner.social.followers / Math.max(1, player.stats.fans)) : 0.2;
  const peak = original.peakChartPosition;
  const known = peak !== null && peak <= 10 ? 1.3 : peak !== null && peak <= 40 ? 1.15 : 1;
  const feat = partner ? ` [feat. ${partner.name}]` : '';
  const result = releaseQuickTrack({
    title: `${original.title} (Remix)${feat}`,
    streamsMult: known * (0.75 + theirs),
    qualityFloor: original.quality,
    buzz: 35 + Math.round(theirs * 30),
    extra: { remixOf: original.id, collabReach: Math.round(theirs * 100) },
    respect: 2,
  });
  if (!result) return { ok: false, reason: 'Could not release' };

  // The remix sends people back to the original, too.
  music.updateTrack(original.id, {
    remixed: true,
    weeklyStreams: Math.round(original.weeklyStreams * 1.3) + 1_000,
    status: original.status === 'forgotten' || original.status === 'classic' ? 'fading' : original.status,
  });
  const week = useGameStore.getState().week;
  useCareerStore.getState().recordLedger({ week, amount: -check.cost, kind: 'production', note: `Remix of "${original.title}"` });
  useGameStore
    .getState()
    .addStoryLine(
      partner
        ? `You remixed "${original.title}" with ${partner.name}. Their fans just found your song.`
        : `You remixed "${original.title}". The new version is out.`,
      'career',
      'catalog'
    );
  if (partner && theirs >= 0.6) {
    spawnMoment({
      kind: 'best',
      headline: `${partner.name} jumped on the {playerName} remix, and people are losing it`,
      topic: `the "${original.title}" remix`,
      heat: 45,
      valence: 60,
      hashtag: `${original.title.replace(/[^A-Za-z0-9]/g, '')}Remix`,
      tags: ['remix'],
    });
  }
  saveProgress();
  return { ok: true, title: result.track.title };
}

/** Eras with enough songs and no deluxe yet. */
export function deluxeEras(): Era[] {
  return useIdentityStore.getState().eras.filter((e) => e.trackIds.length >= DELUXE_MIN_SONGS && e.deluxeWeek === undefined);
}

export function deluxeCost(era: Era, fans: number): number {
  return Math.round(Math.min(400_000, 3_000 + fans * 0.004 + era.trackIds.length * 1_000) / 100) * 100;
}

export function canDeluxe(era: Era): Check {
  const player = usePlayerStore.getState().player;
  if (!player) return { ok: false, reason: 'No career in progress' };
  if (era.trackIds.length < DELUXE_MIN_SONGS) return { ok: false, reason: `Needs ${DELUXE_MIN_SONGS} songs in the era` };
  if (era.deluxeWeek !== undefined) return { ok: false, reason: 'Already had its deluxe' };
  const cost = deluxeCost(era, player.stats.fans);
  if (player.money < cost) return { ok: false, reason: `Needs $${cost.toLocaleString('en-US')}` };
  if (player.stats.energy < DELUXE_ENERGY) return { ok: false, reason: 'Too tired' };
  return { ok: true, cost };
}

/**
 * The era, again: every song from it back on the playlists, and one new song
 * to give people a reason.
 */
export function deluxe(eraId: string): MoveResult {
  const identity = useIdentityStore.getState();
  const era = identity.eras.find((e) => e.id === eraId);
  if (!era) return { ok: false, reason: 'Era not found' };
  const check = canDeluxe(era);
  if (!check.ok) return check;
  if (!spendEnergy(DELUXE_ENERGY)) return { ok: false, reason: 'Too tired' };
  usePlayerStore.getState().addMoney(-check.cost);

  const music = useMusicStore.getState();
  const player = usePlayerStore.getState().player!;
  const result = releaseQuickTrack({
    title: generateTrackTitle(player.genre),
    streamsMult: 1.15,
    buzz: 40,
    extra: { deluxeOf: era.id },
    respect: 2,
  });
  if (!result) return { ok: false, reason: 'Could not release' };

  let revived = 0;
  for (const id of era.trackIds) {
    const t = music.discography.find((x) => x.id === id);
    if (!t) continue;
    revived += 1;
    music.updateTrack(t.id, {
      weeklyStreams: Math.round(t.weeklyStreams * 1.35) + 2_000,
      status: t.status === 'forgotten' || t.status === 'classic' ? 'fading' : t.status,
    });
  }
  const week = useGameStore.getState().week;
  identity.updateEra(era.id, { deluxeWeek: week });
  useCareerStore.getState().recordLedger({ week, amount: -check.cost, kind: 'production', note: `${era.name} (Deluxe)` });
  useGameStore
    .getState()
    .addStoryLine(
      `${era.name} (Deluxe) is out: ${revived} songs back on the playlists and a new one, "${result.track.title}".`,
      'career',
      'catalog'
    );
  spawnMoment({
    kind: 'best',
    headline: `{playerName} reopened the ${era.name} era with a deluxe edition`,
    topic: `the ${era.name} deluxe`,
    heat: 40,
    valence: 50,
    hashtag: `${era.name.replace(/[^A-Za-z0-9]/g, '')}Deluxe`,
    tags: ['deluxe'],
  });
  saveProgress();
  return { ok: true, title: result.track.title };
}
