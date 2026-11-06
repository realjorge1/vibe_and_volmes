import type { Track } from '../../types/music';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useMusicStore } from '../../store/musicStore';
import { useCareerStore } from '../../store/careerStore';
import { useMilestoneStore } from '../../store/milestoneStore';
import { useCeremonyStore } from '../../store/ceremonyStore';
import { useCalendarStore } from '../../store/calendarStore';
import { FAME_LEVELS } from '../../constants/gameConfig';
import { fameTierBeat } from '../../data/stardom/fameTiers';
import { getFameLevelNumber, formatFanCount } from '../../utils/statHelpers';
import { starsForLevel, starText } from '../progression/fameStars';
import { RECORD_BOARD, certLabel, newCerts, newClubs, type CertView } from './certifications';
import { spawnMoment } from '../drama/publish';
import { awardXp } from '../progression/xpEngine';
import { pushNotification } from '../live/notify';
import { metalFor } from '../../data/stardom/metals';
import { uid } from '../../utils/id';

/**
 * Milestones: the moments a career is measured by. Checked after anything
 * that moves fans or streams (a release, the week turning), each celebrated
 * exactly once: a new fame tier, a certified song, a streaming club, a
 * number one. Each one writes the Deck, queues a ceremony, pings the phone,
 * and the big ones reach the internet and the Chronicle.
 */

export function checkMilestones(): void {
  const player = usePlayerStore.getState().player;
  if (!player) return;
  const ms = useMilestoneStore.getState();
  const music = useMusicStore.getState();
  const week = useGameStore.getState().week;
  // A save from before milestones existed: take stock quietly, celebrate from here.
  const quiet = ms.fameLevel < 0;

  const level = getFameLevelNumber(player.stats.fans);
  if (quiet) {
    ms.setFameLevel(level);
  } else if (level > ms.fameLevel) {
    const from = ms.fameLevel;
    ms.setFameLevel(level);
    celebrateFame(from, level, player.stats.fans);
  }

  for (const { track, cert } of newCerts(music.discography)) {
    music.updateTrack(track.id, { cert: { level: cert.level, multiple: cert.multiple, week } });
    if (!quiet) celebrateCert(track, cert, week);
  }

  // Number ones: the chart-day reveal celebrates the one it's about to show;
  // any other (a reveal skipped, an older save) is celebrated here.
  const chartDay = useCalendarStore.getState().chartDay;
  const revealPending = !!chartDay && !chartDay.seen && chartDay.week === week && chartDay.beat === 'number-one';
  for (const t of useMusicStore.getState().discography) {
    if (t.peakChartPosition !== 1 || useMilestoneStore.getState().numberOnes.includes(t.id)) continue;
    if (quiet) useMilestoneStore.getState().markNumberOne(t.id);
    else if (!revealPending) celebrateNumberOne(t.id, t.title);
  }

  const total = useMusicStore.getState().discography.reduce((s, t) => s + t.totalStreams, 0);
  for (const club of newClubs(total, ms.clubs)) {
    ms.joinClub(club.at);
    if (!quiet) celebrateClub(club.name, club.at, week);
  }

  useMilestoneStore.getState().save();
  useMusicStore.getState().save();
}

/** A song reached number one: its moment, once. Returns false if it had it. */
export function celebrateNumberOne(trackId: string, title: string): boolean {
  const ms = useMilestoneStore.getState();
  if (ms.numberOnes.includes(trackId)) return false;
  ms.markNumberOne(trackId);
  ms.save();
  const week = useGameStore.getState().week;
  const first = ms.numberOnes.length === 0;
  useCeremonyStore.getState().enqueue({
    id: `no1-${trackId}`,
    kind: 'number-one',
    week,
    title: 'Number one',
    subtitle: `“${title}”`,
    line: first
      ? 'The top of the chart. Nobody can take the first one away from you.'
      : 'Back at the top. People are starting to expect it.',
    color: '#FFCE5C',
  });
  awardXp('chart', first ? 600 : 300, `"${title}" hit number one`);
  return true;
}

function celebrateFame(from: number, to: number, fans: number): void {
  const tier = FAME_LEVELS[to];
  const beat = fameTierBeat(to);
  const week = useGameStore.getState().week;
  const stars = starsForLevel(to);
  useGameStore.getState().addStoryLine(`✦ ${beat.line} ${starText(stars)}`, 'career', 'stardom:fame');
  useCeremonyStore.getState().enqueue({
    id: `fame-${to}`,
    kind: 'fame',
    week,
    title: tier.label,
    subtitle: `${formatFanCount(fans)} fans`,
    line: beat.line,
    color: tier.color,
    stars: { from: starsForLevel(Math.max(0, from)), to: stars },
  });
  // The first tiers come fast and quietly; XP (and its level-up pings) from Underground up.
  if (to >= 3) awardXp('milestone', 80 * to, `Became ${tier.label}`);
  if (to >= 4) {
    pushNotification({ kind: 'achievement', title: `${tier.label} ${starText(stars)}`, body: beat.line, color: tier.color });
  }
  if (beat.headline) {
    spawnMoment({
      kind: 'best',
      headline: beat.headline,
      topic: 'the rise',
      heat: 35 + to * 5,
      valence: 55,
      hashtag: beat.hashtag,
      tags: ['fame'],
    });
  }
  if (to >= 6) {
    history('triumph', week, `became ${tier.label.toLowerCase()}`, 40 + to * 6, ['fame']);
  }
}

/** One sentence for the ceremony, by how big the plaque is. */
function certLine(cert: CertView): string {
  if (cert.level === 'diamond') return 'Ten million units. A song like this outlives the people who made it.';
  if (cert.level === 'platinum' && cert.multiple >= 5) return 'At this point it’s not a hit. It’s part of people’s lives.';
  if (cert.level === 'platinum' && cert.multiple > 1) return 'Another million people chose this one. Again.';
  if (cert.level === 'platinum') return 'A million units. Somebody is going to hang this in a hallway.';
  return 'Half a million units. The first plaque never stops feeling like the first.';
}

function celebrateCert(track: Track, cert: CertView, week: number): void {
  const label = certLabel(cert);
  const board = RECORD_BOARD[0].toUpperCase() + RECORD_BOARD.slice(1);
  useGameStore.getState().addStoryLine(`💿 ${board} certified “${track.title}” ${label}.`, 'career', 'stardom:cert');
  useCeremonyStore.getState().enqueue({
    id: `cert-${track.id}-${cert.level}-${cert.multiple}`,
    kind: 'certification',
    week,
    title: label,
    subtitle: track.title,
    line: certLine(cert),
    color: metalFor(cert.level)[1],
    count: cert.units,
    countLabel: 'units',
  });
  const xp = cert.level === 'diamond' ? 1200 : cert.level === 'platinum' ? 200 + 60 * cert.multiple : 150;
  awardXp('milestone', xp, `“${track.title}” went ${label}`);
  pushNotification({ kind: 'achievement', title: `Certified ${label}`, body: `“${track.title}”`, color: metalFor(cert.level)[1] });
  usePlayerStore.getState().updateStats([{ stat: 'industryRespect', delta: cert.level === 'gold' ? 1 : 2 }]);
  if (cert.level !== 'gold') {
    spawnMoment({
      kind: 'best',
      headline: `{playerName}’s “${track.title}” is officially ${label}`,
      topic: `“${track.title}” going ${label.toLowerCase()}`,
      heat: cert.level === 'diamond' ? 75 : 40 + cert.multiple * 4,
      valence: 60,
      hashtag: `${track.title.replace(/[^A-Za-z0-9]/g, '')}${label.replace(/[^A-Za-z0-9]/g, '')}`,
      tags: ['certification'],
    });
  }
  if (cert.level === 'diamond') {
    history('triumph', week, `took “${track.title}” diamond`, 85, ['certification']);
  }
}

function celebrateClub(name: string, at: number, week: number): void {
  useGameStore
    .getState()
    .addStoryLine(`🎧 Your songs have been played ${formatFanCount(at)} times. ${name}.`, 'career', 'stardom:club');
  useCeremonyStore.getState().enqueue({
    id: `club-${at}`,
    kind: 'stream-club',
    week,
    title: name,
    subtitle: 'Every play of every song you’ve put out',
    line: at >= 1_000_000_000 ? 'A billion plays. There are songs of yours playing somewhere right now.' : 'Every one of those was somebody choosing you.',
    color: '#36D6FF',
    count: at,
    countLabel: 'streams',
  });
  awardXp('milestone', at >= 1_000_000_000 ? 800 : at >= 100_000_000 ? 400 : 150, name);
}

function history(kind: 'triumph', week: number, summary: string, severity: number, tags: string[]): void {
  useCareerStore.getState().addHistory({
    id: uid('hist'),
    kind,
    week,
    summary,
    severity,
    tags,
    artistId: null,
    resurfacedCount: 0,
    buried: false,
  });
}
