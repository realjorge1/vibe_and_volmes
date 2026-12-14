/**
 * The playtest bot: plays whole careers headless and reports what a real
 * player would feel — how often events repeat (per pool), how money and fame
 * grow, how careers end, and which content never shows up at all.
 *
 *   node --import tsx scripts/playtest/playtest.ts [--careers 24] [--weeks 300] [--seed 7] [--json out.json]
 *
 * It plays like a casual player: random choices, a couple of activities a
 * month, a song every few months (mostly real Studio songs), some label offers
 * taken, festival slots accepted, award nights attended.
 *
 * Energy is real: the bot spends it exactly as a player does and, when the
 * calendar locks, walks away for a few hours and comes back. So the report can
 * say how many real days a career takes. `--energy gift` puts back the old
 * +45 a month, for comparing with runs from before the energy gate.
 *
 * Randomness is seeded, so two runs with the same flags are comparable
 * before and after a change.
 */
import { resetFakeDb } from '../../systems/__testing__/nativeMocks';
import { writeFileSync } from 'node:fs';
import type { GameEvent, SocialReactionType } from '../../types/events';
import type { Gender, MusicGenre, PlayerArchetype } from '../../types/player';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useLiveStore } from '../../store/liveStore';
import { useMusicStore } from '../../store/musicStore';
import { useLabelStore } from '../../store/labelStore';
import { usePressStore } from '../../store/pressStore';
import { useCalendarStore } from '../../store/calendarStore';
import { useTourStore } from '../../store/tourStore';
import { useIdentityStore } from '../../store/identityStore';
import { useCareerStore } from '../../store/careerStore';
import { initializeFirstWeek, runWeekTransition } from '../../systems/weekEngine';
import { applyConsequence } from '../../systems/events/consequenceApplicator';
import { getAvailableChoices } from '../../systems/events/eventEngine';
import { consumeSeed, chooseDream } from '../../systems/identity/identityTick';
import { retireCareer } from '../../systems/legacy/retirement';
import { releaseQuickTrack } from '../../systems/music/quickRelease';
import {
  playerDoActivity,
  playerRespondToControversy,
  playerResolveInterview,
  playerSignOffer,
  playerStartTour,
} from '../../systems/simulation/playerActions';
import { buildActivityContext } from '../../systems/life/lifeContext';
import { activityAvailability } from '../../systems/life/activityEngine';
import { LIFE_ACTIVITIES } from '../../data/life/lifeActions';
import { STARTER_TRAITS , getTrait } from '../../data/identity/traits';
import { grantTrait } from '../../systems/identity/traits';
import { answerFestival, applyAwardResults, awardNightTonight, festivalTonight, rollAwardNight, settleFestival } from '../../systems/calendar/calendarTick';
import { completeShow, showsTonight } from '../../systems/show/showActions';
import { IN_JAIL_TAG } from '../../systems/legal/legalTick';
import { bookable, planCost, type PromoPlan } from '../../systems/music/promo';
import { hireStaff, openPositions } from '../../systems/team/teamActions';
import { getFameLevelNumber , getFameLevel } from '../../utils/statHelpers';
import { usePeopleStore } from '../../store/peopleStore';
import { useCrossoverStore } from '../../store/crossoverStore';
import { acceptOffer } from '../../systems/crossover/crossoverTick';

import { FAME_LEVELS, WEEKS_PER_YEAR } from '../../constants/gameConfig';
import { ARCHETYPES } from '../../data/archetypes';
import { CITIES } from '../../data/cities';
import { GENRES } from '../../data/genres';
import * as POOLS from '../../data/events';
import { botHooks } from './hooks';
import { useAudioStore } from '../../store/audioStore';
import { BEAT_CATALOG } from '../../data/beats/beatCatalog';
import { dealFor } from '../../data/beats/beatPrice';
import { releaseDraft } from '../../systems/songs/releaseSong';
import { advanceEnergyCost, ENERGY_COST, LIVE_CONFIG } from '../../constants/liveConfig';
import { useMilestoneStore } from '../../store/milestoneStore';


// ─── Flags ────────────────────────────────────────────────────────────────────

function flag(name: string, fallback: number): number {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : fallback;
}
function flagStr(name: string): string | null {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : null;
}

const CAREERS = flag('careers', 24);
const MAX_WEEKS = flag('weeks', 300);
const SEED = flag('seed', 7);
const JSON_OUT = flagStr('json');
const ENERGY_MODE: 'real' | 'gift' = flagStr('energy') === 'gift' ? 'gift' : 'real';

/**
 * Content gates, as percentages. The run FAILS (exit 1) when either is
 * exceeded, so this can be a check rather than a thing somebody reads.
 * Defaults are the targets in docs/ship-readiness/content-targets.md.
 *
 *   --max-repeat-share    an event the player already saw this career
 *   --max-verbatim-share  the same telling again, word for word
 */
const MAX_REPEAT_SHARE = flag('max-repeat-share', 25);
const MAX_VERBATIM_SHARE = flag('max-verbatim-share', 10);

// ─── Seeded randomness ────────────────────────────────────────────────────────

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
Math.random = mulberry32(SEED);
const rnd = () => Math.random();
const pickOne = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

// ─── Pools: which file each event lives in ────────────────────────────────────

const POOL_OF = new Map<string, string>();
const POOL_SIZE = new Map<string, number>();
for (const [name, list] of Object.entries(POOLS)) {
  if (!Array.isArray(list) || name === 'ALL_EVENTS') continue;
  const pool = name.replace(/_EVENTS$/, '').toLowerCase();
  POOL_SIZE.set(pool, list.length);
  for (const e of list as GameEvent[]) POOL_OF.set(e.id, pool);
}

// ─── One career ───────────────────────────────────────────────────────────────

interface YearSnap {
  year: number;
  money: number;
  fans: number;
  fame: number;
}

interface CareerLog {
  weeks: number;
  ending: string | null;
  slated: Map<string, number>;
  /** Slated counts by event and telling ("id#n"): what the player actually read. */
  told: Map<string, number>;
  years: YearSnap[];
  fameReachedWeek: Map<number, number>;
  peakFans: number;
  peakMoney: number;
  releases: number;
  number1s: number;
  top10s: number;
  nominations: number;
  awardsWon: number;
  traitsEarned: string[];
  extra: Record<string, number>;
  /** Real hours the player has lived through, at the end of each career year. */
  hoursAtYear: number[];
  hours: number;
  sessions: number;
}

function newLife(): void {
  resetFakeDb();
  if (usePlayerStore.getState().player) retireCareer();
  const gender: Gender = rnd() < 0.5 ? 'male' : 'female';
  const startAge = pickOne([18, 21, 24, 27]);
  usePlayerStore.getState().createPlayer({
    artistName: `Bot ${Math.floor(rnd() * 1e6)}`,
    realName: 'Bot Player',
    gender,
    genre: pickOne(GENRES).id as MusicGenre,
    city: pickOne(CITIES).id,
    archetype: pickOne(ARCHETYPES).id as PlayerArchetype,
    startAge,
  });
  const game = useGameStore.getState();
  const arch = ARCHETYPES.find((a) => a.id === usePlayerStore.getState().player!.archetype);
  for (const tag of arch?.startingTags ?? []) game.addTag(tag);
  const traits = [...STARTER_TRAITS].sort(() => rnd() - 0.5).slice(0, 2);
  for (const t of traits) grantTrait(t.id);
  game.startGame();
  initializeFirstWeek();
}

/** Points of energy per real hour. */
const ENERGY_PER_HOUR = LIVE_CONFIG.ENERGY_MAX / (LIVE_CONFIG.ENERGY_FULL_RECHARGE_MS / 3_600_000);
/** About how long a month takes to play, in hours. */
const MONTH_HOURS = 1 / 60;

function addEnergy(points: number): void {
  const p = usePlayerStore.getState().player!;
  usePlayerStore.getState().setStatDirect('energy', Math.min(LIVE_CONFIG.ENERGY_MAX, p.stats.energy + points));
  useLiveStore.getState().setEnergyUpdatedAt(Date.now());
}

/**
 * Real life between months. In `gift` mode a free top-up. Otherwise a little
 * energy for the minute a month took, and when the calendar is locked the
 * player leaves: a few hours, or a night, and the bar has refilled that much.
 */
function passRealTime(log: CareerLog): void {
  if (ENERGY_MODE === 'gift') {
    addEnergy(45);
    return;
  }
  log.hours += MONTH_HOURS;
  addEnergy(MONTH_HOURS * ENERGY_PER_HOUR);
  const cost = advanceEnergyCost(useGameStore.getState().week);
  if (usePlayerStore.getState().player!.stats.energy >= cost) return;
  const gap = pickOne([2, 3, 4, 5, 8, 10]);
  log.hours += gap;
  log.sessions += 1;
  addEnergy(gap * ENERGY_PER_HOUR);
}

function resolveSlate(log: CareerLog, reactions: SocialReactionType[], ids: string[]): void {
  for (let guard = 0; guard < 12; guard++) {
    const g = useGameStore.getState();
    const event = g.activeEvents[g.pendingEventIndex];
    if (!event) return;
    log.slated.set(event.id, (log.slated.get(event.id) ?? 0) + 1);
    const key = `${event.id}#${event.telling ?? 0}`;
    log.told.set(key, (log.told.get(key) ?? 0) + 1);
    const choices = getAvailableChoices(event, g.playerTags, usePlayerStore.getState().player!.money);
    const choice = choices.length > 0 ? pickOne(choices) : event.choices[0];
    const result = applyConsequence(choice.consequences, g.week);
    reactions.push(result.socialReaction);
    ids.push(event.id);
    g.resolveCurrentEvent(choice.id, {
      eventId: event.id,
      choiceId: choice.id,
      week: g.week,
      flavorText: result.flavorText,
      category: event.category,
    });
    if (event.seedId) consumeSeed(event.seedId, g.week, event.title);
  }
}

function doActivities(): void {
  const n = 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) {
    // A person saves enough to get to next month rather than stranding themselves.
    if (usePlayerStore.getState().player!.stats.energy < 25) return;
    const ctx = buildActivityContext();
    if (!ctx) return;
    const open = LIFE_ACTIVITIES.filter((a) => !a.opens && a.outcomes.length > 0 && activityAvailability(a, ctx).ok);
    if (open.length === 0) return;
    playerDoActivity(pickOne(open).id);
  }
}

/** A plausible take: a person singing for about a minute. */
const BOT_TAKE = {
  id: 'bot-take',
  uri: 'bot-take.m4a',
  durationSec: 70,
  createdAt: 0,
  peaks: Array.from({ length: 80 }, (_, i) => 0.5 + 0.1 * Math.sin(i / 2)),
  meteringAvg: -18,
};

/** A song through the real Studio path: a take, a beat that fits, written words half the time. */
function releaseStudioSong(): boolean {
  const player = usePlayerStore.getState().player!;
  const audio = useAudioStore.getState();
  audio.startDraft(true);
  const fits = BEAT_CATALOG.filter((b) => b.flattersGenres.includes(player.genre));
  const beat = pickOne(fits.length > 0 ? fits : BEAT_CATALOG);
  audio.patchDraft({
    beatId: dealFor(beat).cost <= player.money ? beat.id : null,
    title: `Song ${Math.floor(rnd() * 1e6)}`,
    recording: BOT_TAKE,
    lyrics: rnd() < 0.5 ? { theme: 'love', source: 'written', wordCount: 120, sections: [] } : null,
    ...(botPromoDraft()),
  });
  const draft = useAudioStore.getState().draft!;
  const out = releaseDraft(draft);
  if (!out) audio.discardDraft();
  return out !== null;
}

/** The same promo habit as a quick drop, as draft fields. */
function botPromoDraft(): { promo: PromoPlan['promo']; video: PromoPlan['video'] } {
  const plan = botPromo();
  return plan ? { promo: plan.promo, video: plan.video } : { promo: [], video: null };
}

/** Half the releases get a promo run the bot can afford (keeping a cushion). */
function botPromo(): PromoPlan | undefined {
  if (rnd() < 0.5) return undefined;
  const p = usePlayerStore.getState().player!;
  const can = bookable(getFameLevelNumber(p.stats.fans));
  const promo = [...can.channels].sort(() => rnd() - 0.5).slice(0, 1 + Math.floor(rnd() * 3));
  const video = rnd() < 0.5 && can.videos.length > 0 ? pickOne(can.videos) : null;
  const plan: PromoPlan = { promo, video };
  return planCost(plan, p.stats.fans) * 3 <= p.money ? plan : undefined;
}

function careerBusiness(log: CareerLog, lastRelease: { week: number }): void {
  const week = useGameStore.getState().week;
  const player = usePlayerStore.getState().player!;
  const inJail = useGameStore.getState().playerTags.includes(IN_JAIL_TAG);

  // A song every few months, when there's energy for it: usually a real one.
  if (!inJail && week - lastRelease.week >= 3 && rnd() < 0.6) {
    const studio = !botHooks.release && rnd() < 0.8;
    if (studio && player.stats.energy >= ENERGY_COST.song) {
      if (releaseStudioSong()) {
        lastRelease.week = week;
        log.releases += 1;
      }
    } else if (!studio && player.stats.energy >= ENERGY_COST.quickDrop) {
      const released = botHooks.release ? botHooks.release() : releaseQuickTrack({ promo: botPromo() });
      if (released) {
        usePlayerStore.getState().updateStats([{ stat: 'energy', delta: -ENERGY_COST.quickDrop }]);
        lastRelease.week = week;
        log.releases += 1;
      }
    }
  }

  // The team: hire when there's a cushion for a few months of pay.
  for (const pos of openPositions()) {
    const c = pickOne(pos.candidates);
    if (usePlayerStore.getState().player!.money > c.salary * 20 && rnd() < 0.25) hireStaff(c);
  }

  // Offers outside music: most brands and roles, always the halftime show.
  for (const o of useCrossoverStore.getState().offers) {
    if (o.kind === 'halftime' || rnd() < 0.6) acceptOffer(o.id);
  }

  // Label offers: some get signed.
  const label = useLabelStore.getState();
  if (!label.contract && label.offers.length > 0 && rnd() < 0.35) {
    playerSignOffer(label.offers[0].id);
  }

  // The internet wants an answer.
  for (const c of usePressStore.getState().activeControversies()) {
    if (c.strategyApplied === null && rnd() < 0.7) {
      playerRespondToControversy(c.instanceId, pickOne(['deny', 'apology-sincere', 'lay-low', 'deflect', 'ignore'] as const));
    }
  }
  if (usePressStore.getState().pendingInterview) playerResolveInterview();

  // The calendar.
  const cal = useCalendarStore.getState();
  if (cal.festival && cal.festival.slot && cal.festival.accepted === null) answerFestival(rnd() < 0.75);
  if (festivalTonight()) settleFestival(40 + Math.floor(rnd() * 50), true);
  if (awardNightTonight()) {
    rollAwardNight();
    applyAwardResults(true);
  }
  for (const show of showsTonight()) {
    completeShow(show, { score: 40 + Math.floor(rnd() * 55), setlist: [], highlights: [], moment: null });
  }

  // Now and then, a tour.
  if (!useTourStore.getState().isOnTour() && player.stats.fans > 20_000 && rnd() < 0.04) {
    playerStartTour(player.stats.fans > 2_000_000 ? 'arena' : player.stats.fans > 200_000 ? 'theater' : 'club');
  }

  // A dream to chase.
  const offer = useIdentityStore.getState().dreamOffer;
  if (offer && offer.options.length > 0) chooseDream(pickOne(offer.options));

  botHooks.week?.(log.extra);
}

function playCareer(): CareerLog {
  newLife();
  const log: CareerLog = {
    weeks: 0,
    ending: null,
    slated: new Map(),
    told: new Map(),
    years: [],
    fameReachedWeek: new Map(),
    peakFans: 0,
    peakMoney: 0,
    releases: 0,
    number1s: 0,
    top10s: 0,
    nominations: 0,
    awardsWon: 0,
    traitsEarned: [],
    extra: {},
    hoursAtYear: [],
    hours: 0,
    sessions: 0,
  };
  const lastRelease = { week: -10 };
  const startTraits = new Set(useGameStore.getState().playerTags.filter((t) => t.startsWith('trait:')));

  for (let i = 0; i < MAX_WEEKS; i++) {
    passRealTime(log);
    const reactions: SocialReactionType[] = [];
    const ids: string[] = [];
    resolveSlate(log, reactions, ids);
    doActivities();
    careerBusiness(log, lastRelease);
    runWeekTransition(reactions, ids);
    log.weeks += 1;

    const p = usePlayerStore.getState().player!;
    const week = useGameStore.getState().week;
    log.peakFans = Math.max(log.peakFans, p.stats.fans);
    log.peakMoney = Math.max(log.peakMoney, p.money);
    const lvl = getFameLevel(p.stats.fans).level;
    for (let l = 0; l <= lvl; l++) if (!log.fameReachedWeek.has(l)) log.fameReachedWeek.set(l, week);
    if (week % WEEKS_PER_YEAR === 0) {
      log.years.push({ year: week / WEEKS_PER_YEAR, money: p.money, fans: p.stats.fans, fame: lvl });
      log.hoursAtYear.push(log.hours);
    }
    const ending = useGameStore.getState().ending;
    if (ending) {
      log.ending = ending.id;
      break;
    }
  }

  const disc = useMusicStore.getState().discography;
  log.number1s = disc.filter((t) => t.peakChartPosition === 1).length;
  log.top10s = disc.filter((t) => t.peakChartPosition !== null && t.peakChartPosition <= 10).length;
  const hist = useCalendarStore.getState().awardHistory;
  log.nominations = hist.length;
  log.awardsWon = hist.filter((a) => a.won).length;
  log.traitsEarned = useGameStore
    .getState()
    .playerTags.filter((t) => t.startsWith('trait:') && !startTraits.has(t))
    .map((t) => t.slice(6));
  log.extra.lifetimeEarnings = useCareerStore.getState().economy.lifetimeEarnings;
  // Choices that come back: how many were planted, paid off, let go unpaid.
  const identity = useIdentityStore.getState();
  log.extra.seedsPlanted = identity.seedsPlanted;
  log.extra.callbacksPaid = identity.callbacksPaid;
  log.extra.seedsFaded = identity.seedsFaded;
  log.extra.seedsLiveAtEnd = identity.seeds.length;
  log.extra.brandDeals = useCrossoverStore.getState().deals.length;
  log.extra.dealsDropped = useCrossoverStore.getState().deals.filter((d) => d.dropped).length;
  log.extra.actingCredits = useCrossoverStore.getState().credits.length;
  log.extra.leadRoles = useCrossoverStore.getState().credits.filter((c) => c.tier === 'lead').length;
  log.extra.halftimePlayed = useGameStore.getState().playerTags.includes('halftime-played') ? 1 : 0;
  log.extra.promotedSongs = disc.filter((t) => (t.promo?.length ?? 0) > 0 || t.video).length;
  log.extra.staffAtEnd = usePeopleStore.getState().people.filter((p) => p.salary !== undefined).length;
  log.extra.goldSongs = disc.filter((t) => t.cert?.level === 'gold').length;
  log.extra.platinumSongs = disc.filter((t) => t.cert?.level === 'platinum').length;
  log.extra.diamondSongs = disc.filter((t) => t.cert?.level === 'diamond').length;
  log.extra.streamClubs = useMilestoneStore.getState().clubs.length;
  log.extra.numberOnesCelebrated = useMilestoneStore.getState().numberOnes.length;
  log.extra.quirks = useGameStore.getState().playerTags.filter((t) => t.startsWith('trait:') && getTrait(t.slice(6))?.quirk).length;
  log.extra.weekFirstCert = (() => {
    const weeks = disc.map((t) => t.cert?.week).filter((w): w is number => w !== undefined);
    return weeks.length > 0 ? Math.min(...weeks) : 0;
  })();
  botHooks.end?.(log.extra);
  return log;
}

// ─── Report ───────────────────────────────────────────────────────────────────

function pct(xs: number[], p: number): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}
function money(n: number): string {
  const a = Math.abs(n);
  const s = a >= 1e9 ? `${(a / 1e9).toFixed(1)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(0)}K` : `${Math.round(a)}`;
  return `${n < 0 ? '-' : ''}$${s}`;
}
function count(n: number): string {
  return n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : `${Math.round(n)}`;
}

/** Per-pool repetition, and the two numbers the gates check. */
interface Summary {
  careers: number;
  seed: number;
  maxWeeks: number;
  totalWeeks: number;
  slated: number;
  /** % of slated events the player had already seen this career. */
  repeatShare: number;
  /** % that were the same telling again, word for word (variants count as new). */
  verbatimShare: number;
  pools: { pool: string; size: number; seen: number; slated: number; repeatShare: number }[];
  targets: { maxRepeatShare: number; maxVerbatimShare: number };
  pass: boolean;
}

function summarize(logs: CareerLog[]): Summary {
  let slated = 0;
  let repeats = 0;
  let toldRepeats = 0;
  for (const l of logs) {
    for (const n of l.slated.values()) {
      slated += n;
      repeats += n - 1;
    }
    for (const n of l.told.values()) toldRepeats += n - 1;
  }
  const pools: Summary['pools'] = [];
  for (const [pool, size] of POOL_SIZE) {
    let poolSlated = 0;
    let poolRepeats = 0;
    const seen = new Set<string>();
    for (const l of logs) {
      for (const [id, n] of l.slated) {
        if (POOL_OF.get(id) !== pool) continue;
        poolSlated += n;
        poolRepeats += n - 1;
        seen.add(id);
      }
    }
    pools.push({
      pool,
      size,
      seen: seen.size,
      slated: poolSlated,
      repeatShare: poolSlated > 0 ? round1((poolRepeats / poolSlated) * 100) : 0,
    });
  }
  const repeatShare = round1((repeats / Math.max(1, slated)) * 100);
  const verbatimShare = round1((toldRepeats / Math.max(1, slated)) * 100);
  return {
    careers: logs.length,
    seed: SEED,
    maxWeeks: MAX_WEEKS,
    totalWeeks: logs.reduce((a, l) => a + l.weeks, 0),
    slated,
    repeatShare,
    verbatimShare,
    pools: pools.sort((a, b) => b.repeatShare - a.repeatShare),
    targets: { maxRepeatShare: MAX_REPEAT_SHARE, maxVerbatimShare: MAX_VERBATIM_SHARE },
    pass: repeatShare <= MAX_REPEAT_SHARE && verbatimShare <= MAX_VERBATIM_SHARE,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function report(logs: CareerLog[], ms: number, sum: Summary): string {
  const out: string[] = [];
  const line = (s = '') => out.push(s);
  const weeks = logs.map((l) => l.weeks);
  line(`# Playtest: ${logs.length} careers, up to ${MAX_WEEKS} weeks, seed ${SEED} (${(ms / 1000).toFixed(0)}s)`);
  line();
  line(`Career length (months): p10 ${pct(weeks, 10)} · median ${pct(weeks, 50)} · p90 ${pct(weeks, 90)}`);
  if (ENERGY_MODE === 'real') {
    const days = (year: number) => pct(logs.map((l) => (l.hoursAtYear[year - 1] ?? l.hours) / 24), 50).toFixed(1);
    line(`Real days to play it, with the player coming back whenever energy ran out: year 1 ${days(1)} · year 5 ${days(5)} · year 10 ${days(10)}`);
    line(`Sessions a career year: ${pct(logs.map((l) => l.sessions / Math.max(1, l.weeks / WEEKS_PER_YEAR)), 50).toFixed(1)}`);
  }
  const endings = new Map<string, number>();
  for (const l of logs) endings.set(l.ending ?? '(still going)', (endings.get(l.ending ?? '(still going)') ?? 0) + 1);
  line(`Endings: ${[...endings].map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  line();

  // Repetition.
  line('## Repetition by pool');
  line('pool | size | seen (% of pool) | slated per 100 wks | repeat share | worst repeat in one career');
  line('---|---|---|---|---|---');
  const totalWeeks = weeks.reduce((a, b) => a + b, 0);
  const poolRows: { pool: string; repeatShare: number; text: string }[] = [];
  for (const [pool, size] of POOL_SIZE) {
    let slated = 0;
    let repeats = 0;
    const seen = new Set<string>();
    let worst = { id: '', n: 0 };
    for (const l of logs) {
      for (const [id, n] of l.slated) {
        if (POOL_OF.get(id) !== pool) continue;
        slated += n;
        repeats += n - 1;
        seen.add(id);
        if (n > worst.n) worst = { id, n };
      }
    }
    const share = slated > 0 ? repeats / slated : 0;
    poolRows.push({
      pool,
      repeatShare: share,
      text: `${pool} | ${size} | ${seen.size} (${Math.round((seen.size / size) * 100)}%) | ${((slated / totalWeeks) * 100).toFixed(1)} | ${Math.round(share * 100)}% | ${worst.n > 1 ? `${worst.id} ×${worst.n}` : '-'}`,
    });
  }
  for (const r of poolRows.sort((a, b) => b.repeatShare - a.repeatShare)) line(r.text);
  let allSlated = 0;
  let allRepeats = 0;
  for (const l of logs) for (const n of l.slated.values()) {
    allSlated += n;
    allRepeats += n - 1;
  }
  line();
  line(`Overall: ${allSlated} events slated, ${sum.repeatShare}% were repeats the player had already seen that career.`);
  line(`Word for word: ${sum.verbatimShare}% were the same telling again (variants count as new).`);
  line();

  // The gates, so a run says pass or fail on its own.
  const gate = (name: string, value: number, max: number) =>
    `${value <= max ? 'PASS' : 'FAIL'}  ${name}: ${value}% (target <= ${max}%)`;
  line('## Content gates');
  line(gate('repeat share', sum.repeatShare, MAX_REPEAT_SHARE));
  line(gate('word-for-word share', sum.verbatimShare, MAX_VERBATIM_SHARE));
  line();

  // Most repeated events.
  const perEvent = new Map<string, { total: number; careers: number; max: number }>();
  for (const l of logs) for (const [id, n] of l.slated) {
    const cur = perEvent.get(id) ?? { total: 0, careers: 0, max: 0 };
    perEvent.set(id, { total: cur.total + n, careers: cur.careers + 1, max: Math.max(cur.max, n) });
  }
  line('## Most repeated events (average times per career that saw it)');
  const top = [...perEvent].sort((a, b) => b[1].total / b[1].careers - a[1].total / a[1].careers).slice(0, 25);
  for (const [id, v] of top) line(`- ${id} (${POOL_OF.get(id)}): ${(v.total / v.careers).toFixed(1)}× avg, max ${v.max}×`);
  line();

  // Dead content.
  const never = new Map<string, string[]>();
  for (const [id, pool] of POOL_OF) if (!perEvent.has(id)) never.set(pool, [...(never.get(pool) ?? []), id]);
  const neverCount = [...never.values()].reduce((a, b) => a + b.length, 0);
  line(`## Never slated in any career: ${neverCount} of ${POOL_OF.size}`);
  for (const [pool, ids] of never) line(`- ${pool} (${ids.length}): ${ids.slice(0, 12).join(', ')}${ids.length > 12 ? ', …' : ''}`);
  line();

  // Economy & fame.
  line('## Money and fans by career year (p10 / median / p90)');
  line('year | careers | money | fans | median fame');
  line('---|---|---|---|---');
  for (const y of [1, 2, 3, 5, 8, 10, 15, 20, 25]) {
    const snaps = logs.map((l) => l.years.find((s) => s.year === y)).filter((s): s is YearSnap => !!s);
    if (snaps.length === 0) continue;
    const m = snaps.map((s) => s.money);
    const f = snaps.map((s) => s.fans);
    const fame = pct(snaps.map((s) => s.fame), 50);
    line(`${y} | ${snaps.length} | ${money(pct(m, 10))} / ${money(pct(m, 50))} / ${money(pct(m, 90))} | ${count(pct(f, 10))} / ${count(pct(f, 50))} / ${count(pct(f, 90))} | ${FAME_LEVELS[fame].label}`);
  }
  line();
  line('## Fame levels reached');
  for (const lvl of FAME_LEVELS) {
    const reached = logs.map((l) => l.fameReachedWeek.get(lvl.level)).filter((w): w is number => w !== undefined);
    line(`- ${lvl.label}: ${Math.round((reached.length / logs.length) * 100)}% of careers${reached.length > 0 ? `, median week ${pct(reached, 50)}` : ''}`);
  }
  line();
  line('## Music and awards (per career, median / p90)');
  const m = (f: (l: CareerLog) => number) => `${pct(logs.map(f), 50)} / ${pct(logs.map(f), 90)}`;
  line(`- Releases ${m((l) => l.releases)} · #1s ${m((l) => l.number1s)} · top 10s ${m((l) => l.top10s)}`);
  line(`- Nominations ${m((l) => l.nominations)} · awards won ${m((l) => l.awardsWon)}`);
  line(`- Peak fans ${count(pct(logs.map((l) => l.peakFans), 50))} / ${count(pct(logs.map((l) => l.peakFans), 90))} · peak money ${money(pct(logs.map((l) => l.peakMoney), 50))} / ${money(pct(logs.map((l) => l.peakMoney), 90))}`);
  const earned = new Map<string, number>();
  for (const l of logs) for (const t of l.traitsEarned) earned.set(t, (earned.get(t) ?? 0) + 1);
  line(`- Traits earned (careers): ${[...earned].sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(' · ') || 'none'}`);
  const extraKeys = new Set(logs.flatMap((l) => Object.keys(l.extra)));
  for (const k of extraKeys) {
    const xs = logs.map((l) => l.extra[k] ?? 0);
    line(`- ${k}: median ${count(pct(xs, 50))} · p90 ${count(pct(xs, 90))} · careers with any ${xs.filter((x) => x > 0).length}`);
  }
  return out.join('\n');
}

// ─── Run ──────────────────────────────────────────────────────────────────────

const t0 = Date.now();
const logs: CareerLog[] = [];
for (let c = 0; c < CAREERS; c++) {
  logs.push(playCareer());
  process.stderr.write(`career ${c + 1}/${CAREERS}: ${logs[c].weeks} weeks, ${logs[c].ending ?? 'still going'}\n`);
}
const summary = summarize(logs);
const text = report(logs, Date.now() - t0, summary);
console.log(text);
if (JSON_OUT) {
  writeFileSync(
    JSON_OUT,
    JSON.stringify(
      {
        summary,
        careers: logs.map((l) => ({
          ...l,
          slated: Object.fromEntries(l.slated),
          told: Object.fromEntries(l.told),
          fameReachedWeek: Object.fromEntries(l.fameReachedWeek),
        })),
      },
      null,
      1
    )
  );
}

// A gate, not a thing somebody reads: a run over target exits non-zero.
if (!summary.pass) {
  process.stderr.write(
    `content gates FAILED: repeat ${summary.repeatShare}% (max ${MAX_REPEAT_SHARE}%), ` +
      `word-for-word ${summary.verbatimShare}% (max ${MAX_VERBATIM_SHARE}%)\n`
  );
  process.exitCode = 1;
}
