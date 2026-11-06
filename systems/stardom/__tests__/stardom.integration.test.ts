import { resetFakeDb } from '../../__testing__/nativeMocks';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import type { Track } from '../../../types/music';
import { usePlayerStore } from '../../../store/playerStore';
import { useGameStore } from '../../../store/gameStore';
import { useLiveStore } from '../../../store/liveStore';
import { useMusicStore } from '../../../store/musicStore';
import { useMilestoneStore } from '../../../store/milestoneStore';
import { useCeremonyStore } from '../../../store/ceremonyStore';
import { usePeopleStore } from '../../../store/peopleStore';
import { useCrossoverStore } from '../../../store/crossoverStore';
import { initializeFirstWeek, runWeekTransition } from '../../weekEngine';
import { retireCareer } from '../../legacy/retirement';
import { checkMilestones } from '../milestoneTick';
import { GOLD_UNITS, STREAMS_PER_UNIT } from '../certifications';
import { releaseQuickTrack } from '../../music/quickRelease';
import { hireStaff, openPositions, runTeamWeek, teamTag } from '../../team/teamActions';
import { acceptOffer, runCrossoverWeek } from '../../crossover/crossoverTick';
import { remix } from '../../music/catalogMoves';
import { PERSONALITY_PENDING_TAG, autoPickPersonality, choosePersonality } from '../../identity/personality';
import { traitsFromTags } from '../../identity/traitTags';

function start(): void {
  resetFakeDb();
  if (usePlayerStore.getState().player) retireCareer();
  usePlayerStore.getState().createPlayer({
    artistName: 'Rio Vance',
    realName: 'Rio Vance',
    gender: 'male',
    genre: 'r&b',
    city: 'atlanta',
    archetype: 'church-singer',
    startAge: 22,
  });
  useGameStore.getState().startGame();
  initializeFirstWeek();
  rested(500_000);
}

function rested(money: number): void {
  useLiveStore.getState().setEnergyUpdatedAt(Date.now());
  usePlayerStore.getState().setStatDirect('energy', 100);
  const p = usePlayerStore.getState().player!;
  usePlayerStore.setState({ player: { ...p, money } });
}

function setFans(n: number): void {
  const p = usePlayerStore.getState().player!;
  usePlayerStore.setState({ player: { ...p, stats: { ...p.stats, fans: n } } });
}

beforeEach(() => start());

test('a new fame tier is celebrated once, with a ceremony and a Deck line', () => {
  setFans(60_000);
  checkMilestones();
  const q = useCeremonyStore.getState().queue;
  assert.ok(q.some((c) => c.kind === 'fame' && c.stars && c.stars.to > c.stars.from), 'a fame ceremony');
  const level = useMilestoneStore.getState().fameLevel;
  checkMilestones();
  assert.equal(useMilestoneStore.getState().fameLevel, level);
  assert.equal(useCeremonyStore.getState().queue.filter((c) => c.kind === 'fame').length, 1, 'only once');
});

test('a song crossing gold is certified, celebrated, and stays certified', () => {
  const t: Track = {
    id: 'gold-song',
    title: 'Gold Song',
    type: 'single',
    genre: 'r&b',
    releasedAtWeek: 1,
    quality: 70,
    replayValue: 70,
    originality: 70,
    mainstreamAppeal: 70,
    peakChartPosition: 12,
    peakFans: 0,
    weeklyStreams: 0,
    totalStreams: GOLD_UNITS * STREAMS_PER_UNIT + 1,
    status: 'fading',
    wentViral: false,
  };
  useMusicStore.getState().addTrack(t);
  checkMilestones();
  const after = useMusicStore.getState().discography.find((x) => x.id === 'gold-song')!;
  assert.equal(after.cert?.level, 'gold');
  assert.ok(useCeremonyStore.getState().queue.some((c) => c.kind === 'certification'));
  assert.ok(useMilestoneStore.getState().clubs.length >= 1, 'the catalog joined a streaming club too');
});

test('ceremonies survive a relaunch until they are seen', () => {
  setFans(60_000);
  checkMilestones();
  const n = useCeremonyStore.getState().queue.length;
  useCeremonyStore.getState().save();
  useCeremonyStore.getState().reset();
  useCeremonyStore.getState().load();
  assert.equal(useCeremonyStore.getState().queue.length, n);
  useCeremonyStore.getState().dismiss(useCeremonyStore.getState().queue[0].id);
  assert.equal(useCeremonyStore.getState().queue.length, n - 1);
});

test('a promoted release is paid for, stamped, and told in the Deck', () => {
  setFans(400_000);
  const before = usePlayerStore.getState().player!.money;
  const r = releaseQuickTrack({ promo: { promo: ['playlist-pitch', 'radio-tour'], video: 'indie-video' } })!;
  assert.ok(r);
  const song = useMusicStore.getState().discography.find((x) => x.id === r.track.id)!;
  assert.deepEqual(song.promo, ['playlist-pitch', 'radio-tour']);
  assert.equal(song.video, 'indie-video');
  assert.ok(usePlayerStore.getState().player!.money < before);
});

test('the team: hire, payday, and let go', () => {
  setFans(3_000_000);
  const pos = openPositions();
  assert.ok(pos.some((p) => p.role === 'publicist'));
  const c = pos.find((p) => p.role === 'publicist')!.candidates[0];
  const hired = hireStaff(c);
  assert.equal(hired.ok, true);
  assert.ok(useGameStore.getState().playerTags.includes(teamTag('publicist')));
  assert.ok(!openPositions().some((p) => p.role === 'publicist'), 'the job is filled');
  const before = usePlayerStore.getState().player!.money;
  runTeamWeek(useGameStore.getState().week, () => 0.99);
  assert.equal(usePlayerStore.getState().player!.money, before - c.salary);

  // Broke on payday: they walk.
  rested(0);
  runTeamWeek(useGameStore.getState().week, () => 0.99);
  assert.ok(!usePeopleStore.getState().people.some((p) => p.role === 'publicist'));
  assert.ok(!useGameStore.getState().playerTags.includes(teamTag('publicist')));
});

test('crossover: a brand deal pays weekly; a role films, then gets reviewed', () => {
  setFans(5_000_000);
  const week = useGameStore.getState().week;
  const cx = useCrossoverStore.getState();
  cx.addOffer({ id: 'b1', kind: 'brand', week, expiresWeek: week + 2, brandId: 'stride', fee: 10_000, weeks: 3 });
  cx.addOffer({ id: 'r1', kind: 'role', week, expiresWeek: week + 2, tier: 'cameo', project: 'a cop show', fee: 20_000, weeks: 1 });
  assert.equal(acceptOffer('b1').ok, true);
  assert.equal(acceptOffer('r1').ok, true);
  assert.ok(useGameStore.getState().playerTags.includes('filming'));
  const before = usePlayerStore.getState().player!.money;
  runCrossoverWeek(week + 1, () => 0.99);
  assert.ok(usePlayerStore.getState().player!.money > before, 'the deal paid');
  assert.equal(useCrossoverStore.getState().filming, null, 'the cameo wrapped');
  assert.equal(useCrossoverStore.getState().credits.length, 1);
  assert.ok(!useGameStore.getState().playerTags.includes('filming'));
});

test('a remix: the new version is out, the original gets a second life, once', () => {
  setFans(80_000);
  const r = releaseQuickTrack()!;
  for (let i = 0; i < 3; i++) {
    runWeekTransition([], []);
    rested(500_000);
  }
  const res = remix(r.track.id);
  assert.equal(res.ok, true);
  const disc = useMusicStore.getState().discography;
  assert.ok(disc.some((t) => t.remixOf === r.track.id));
  assert.equal(disc.find((t) => t.id === r.track.id)!.remixed, true);
  assert.equal(remix(r.track.id).ok, false, 'one remix per song');
});

test('personality: picked in the game, or by the world after the deadline', () => {
  useGameStore.getState().addTag(PERSONALITY_PENDING_TAG);
  assert.equal(choosePersonality(['petty']).ok, false, 'two, not one');
  assert.equal(choosePersonality(['petty', 'humble']).ok, false, 'not two that clash');
  assert.equal(choosePersonality(['loyal', 'workaholic']).ok, true);
  assert.deepEqual(traitsFromTags(useGameStore.getState().playerTags).filter((t) => t === 'loyal' || t === 'workaholic').length, 2);

  start();
  useGameStore.getState().addTag(PERSONALITY_PENDING_TAG);
  assert.equal(autoPickPersonality(2), false, 'not before the deadline');
  assert.equal(autoPickPersonality(5, () => 0.42), true);
  assert.ok(!useGameStore.getState().playerTags.includes(PERSONALITY_PENDING_TAG));
});
