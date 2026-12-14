import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useMusicStore } from '../store/musicStore';
import { useSocialStore } from '../store/socialStore';
import { useLabelStore } from '../store/labelStore';
import { useTourStore } from '../store/tourStore';
import { usePressStore } from '../store/pressStore';
import { useCareerStore } from '../store/careerStore';
import { useRivalryStore } from '../store/rivalryStore';
import { useLiveStore } from '../store/liveStore';
import { usePlanStore } from '../store/planStore';
import { useWorldStore } from '../store/worldStore';
import { awardWeeklyXp } from './progression/xpEngine';
import type { SocialReactionType } from '../types/events';
import type { Track } from '../types/music';
import { getGenre } from '../data/genres';
import { generateWeekEvents, type EventContext } from './events/eventEngine';
import { updateWeeklyCharts } from './charts/chartEngine';
import { buildWeeklyChartContext } from './charts/chartContext';
import { logStreamingWeek } from './vibeify/log';
import { releaseProgressNote, rollBreakout } from './music/releaseCurve';
import { fanErosion } from './music/fanGrowth';
import { generateFeed } from './social/feedGenerator';
import { laneInput, syncCastLinks } from './social/celebContext';
import { everydayTrends } from './social/everyday';
import { celebTrends } from './social/celebFeed';
import { generateTrending, trendStreamMultiplier } from './social/trendEngine';
import { maybeIntroduceRival } from './relationships/relationshipEngine';
import { runPhase3Week } from './simulation/phase3Tick';
import { getCultureBias } from './culture/cultureEngine';
import { enhanceCurrentFeedAsync } from '../ai/pipelines/socialEnhancer';
import { pruneCache } from '../ai/cache/genCache';
import { formatFanCount, weeklyStatDecay } from '../utils/statHelpers';
import { ageAtWeek, birthdayBeat, birthdayLines, lifeStageForAge } from './life/age';
import { useActivityStore } from '../store/activityStore';
import { usePeopleStore } from '../store/peopleStore';
import { runFlashMonth } from './life/flashTick';
import { runVibeMonth } from './vibe/vibeTick';
import { useShowStore } from '../store/showStore';
import { activePeople } from './life/peopleEngine';
import { PLAYED_LIVE_TAG } from './show/showTags';
import type { PersonRole } from '../types/people';
import { ensureFamily, runPeopleWeek } from './life/peopleTick';
import { currentRival, newcomerCandidates, ownedAssetViews } from './life/lifeContext';
import { useStatusStore } from '../store/statusStore';
import { getHome } from '../data/life/homes';
import { ensureHome, runAssetWeek } from './life/assetTick';
import { fillFinalLine, rollEnding } from './life/endingEngine';
import { saveAll } from './persistence';
import { notifyNewWeek } from './notifications/triggers';
import { runDramaWeek } from './drama/dramaTick';
import { discourseInput } from './drama/publish';
import { useIdentityStore } from '../store/identityStore';
import { useLegalStore } from '../store/legalStore';
import { useMogulStore } from '../store/mogulStore';
import { getCharge } from '../data/legal/charges';
import { CITIES, REGION_GROUPS } from '../data/cities';
import { getEra } from '../data/culture/eras';
import { getLabel } from '../data/industry/labels';
import { careerYear, isHolidaySeason, yearWeek } from './calendar/calendar';
import { runCalendarWeek, startCalendar, updateChartBoard } from './calendar/calendarTick';
import { runIdentityWeek, startIdentity } from './identity/identityTick';
import { runLegalWeek } from './legal/legalTick';
import { buybackPrice, heldMasters } from './music/royalties';
import { WEEKS_PER_YEAR } from '../constants/gameConfig';
import { advanceEnergyCost } from '../constants/liveConfig';
import { injectLegends, legendViews } from './meta/legends';
import { checkMilestones } from './stardom/milestoneTick';
import { runTeamWeek } from './team/teamActions';
import { runCrossoverWeek } from './crossover/crossoverTick';

/** Who counts as the team an event can mention. */
const TEAM_ROLES: ReadonlySet<PersonRole> = new Set<PersonRole>(['manager', 'publicist', 'agent', 'stylist']);

/** Their biggest song so far, for `{hit}` in event text. */
function biggestSongTitle(discography: readonly Track[]): string | null {
  const best = [...discography].sort((a, b) => b.totalStreams - a.totalStreams)[0];
  return best?.title ?? null;
}

/** The label they are signed to right now, for `{label}`. */
function signedLabelName(): string | null {
  const contract = useLabelStore.getState().contract;
  return contract ? getLabel(contract.labelId)?.name ?? null : null;
}

export function buildEventContext(): EventContext {
  const player = usePlayerStore.getState().player!;
  const game = useGameStore.getState();
  const music = useMusicStore.getState();
  const career = useCareerStore.getState();
  const culture = getCultureBias();
  const age = ageAtWeek(player.startAge, game.week);
  const identity = useIdentityStore.getState();
  const legalCase = useLegalStore.getState().activeCase;
  const mogul = useMogulStore.getState();
  const world = useWorldStore.getState().world;
  const peopleNow = usePeopleStore.getState().people;
  const hasContract = useLabelStore.getState().hasContract();
  return {
    facts: {
      hasSong: music.hasReleasedTrack(),
      playedLive:
        game.playerTags.includes(PLAYED_LIVE_TAG) ||
        useShowStore.getState().history.length > 0 ||
        useTourStore.getState().isOnTour(),
      hasLabel: hasContract || mogul.label !== null || game.playerTags.includes('label-deal'),
      hasTeam: hasContract || activePeople(peopleNow).some((p) => TEAM_ROLES.has(p.role)),
    },
    topStreams: music.discography.reduce((most, t) => Math.max(most, t.totalStreams), 0),
    seeds: identity.seeds,
    npcStageOf: (id: string) => world?.npcs[id]?.stage,
    yearWeek: yearWeek(game.week),
    careerYear: careerYear(game.week),
    inJail: legalCase?.stage === 'jailed',
    casePending: legalCase?.stage === 'charged',
    chargeLabel: legalCase ? getCharge(legalCase.chargeId)?.label ?? null : null,
    eraPersona: identity.currentEra()?.persona ?? null,
    comebackActive: identity.comeback !== null,
    legends: legendViews(),
    ownsLabel: mogul.label !== null,
    labelName: mogul.label?.name ?? null,
    signees: mogul.activeRoster().map((r) => ({
      npcId: r.npcId,
      name: r.name,
      stage: world?.npcs[r.npcId]?.stage ?? r.lastStage,
    })),
    labelOwnsMasters: heldMasters(music.discography).length > 0,
    mastersPrice: buybackPrice(music.discography),
    playerName: player.artistName,
    // Colour an event can name without being gated on it (personalize.ts).
    songTitle: music.getLatestTrack()?.title ?? null,
    hitTitle: biggestSongTitle(music.discography),
    cityName: [...CITIES, ...REGION_GROUPS.flatMap((r) => r.cities)].find((c) => c.id === player.city)?.name ?? null,
    eraName: getEra(culture.eraId).label,
    genreName: getGenre(player.genre).label,
    signedLabelName: signedLabelName(),
    age,
    lifeStage: lifeStageForAge(age).id,
    people: usePeopleStore.getState().people,
    newcomers: newcomerCandidates(),
    assets: ownedAssetViews(),
    homeId: useStatusStore.getState().homeId ?? 'shared-apartment',
    homeTitle: getHome(useStatusStore.getState().homeId ?? 'shared-apartment').title,
    rival: currentRival(),
    money: player.money,
    stats: player.stats,
    week: game.week,
    tags: game.playerTags,
    hasReleasedTrack: music.hasReleasedTrack(),
    eventHistory: game.eventHistory,
    eventCooldowns: game.eventCooldowns,
    toldTellings: game.toldTellings,
    hasContract,
    onTour: useTourStore.getState().isOnTour(),
    controversyActive:
      usePressStore.getState().activeControversies().length > 0,
    careerPhase: career.arc.phase,
    mental: career.mental,
    rivalryIntensity: useRivalryStore.getState().hottestIntensity(),
    eraId: culture.eraId,
    genreSaturated:
      culture.playerGenreTrend === 'saturated' ||
      (culture.playerGenreHeat < 25 && culture.playerGenreTrend === 'cooling'),
    genreAscendant:
      culture.ascendantGenres.includes(
        usePlayerStore.getState().player!.genre
      ) &&
      (culture.playerGenreTrend === 'rising' ||
        culture.playerGenreTrend === 'hot' ||
        culture.playerGenreTrend === 'revival'),
  };
}

/** Refresh the social feed + trending from the current game state. */
export function refreshSocial(
  recentReactions: SocialReactionType[] = [],
  recentEventIds: string[] = []
): void {
  const player = usePlayerStore.getState().player;
  if (!player) return;
  const game = useGameStore.getState();
  const music = useMusicStore.getState();
  const social = useSocialStore.getState();

  const latestTrack = music.getLatestTrack();
  const hasActiveBeef = game.playerTags.some(
    (t) => t.includes('beef') || t.includes('feud')
  );

  // The named artists keep living the same world artist's life from week to week.
  syncCastLinks();
  const lanes = laneInput();
  // Trends first — the feed reads them so on-trend posts get discovery reach.
  const own = generateTrending({
    player,
    week: game.week,
    recentReactions,
    recentEventIds,
    latestTrack,
    hasActiveBeef,
  });
  // The board also carries the world's trends (finals, finales, other artists): an
  // unknown artist's board is mostly the world, a star's is mostly them.
  const trending = lanes
    ? [...own, ...everydayTrends(game.week, lanes.baseYear), ...celebTrends(lanes.celeb)].sort((a, b) => b.volume - a.volume).slice(0, 10)
    : own;
  const posts = generateFeed({
    player,
    week: game.week,
    recentReactions,
    recentEventIds,
    latestTrack,
    trending,
    discourse: discourseInput(),
    lanes,
  });

  social.setFeed(posts);
  social.setTrending(trending);
  social.addToHistory(posts);
  social.setLastGeneratedWeek(game.week);
}

/**
 * Weeks of NPC life simulated at world creation so the world already has a
 * past — momentum, fresh feuds, a few emergent stars — the very first time the
 * player opens the app, instead of a sterile freshly-generated cast.
 */
const WORLD_WARMUP_WEEKS = 8;

/**
 * Bring the Living World (NPC life engine) online for a save. Deterministic
 * from `seed` (the player's creation timestamp), so the same career always
 * grows the same world. Safe to call once per save; warms the world forward so
 * day one already feels lived-in, then persists it.
 */
export function bootstrapWorld(seed: number): void {
  const world = useWorldStore.getState();
  world.initWorld(seed);
  // Past lives are part of this world from the start: legends still working,
  // estates still releasing.
  injectLegends(0);
  world.advanceWeeks(WORLD_WARMUP_WEEKS);
  world.saveWorld();
}

/** Generate the first week's slate right after onboarding. */
export function initializeFirstWeek(): void {
  // Spin up the living world alongside the player's career so rivals, trends
  // and relationships start evolving from week one.
  const player = usePlayerStore.getState().player;
  if (player && !useWorldStore.getState().world) {
    bootstrapWorld(player.createdAt);
  }
  // The family and a home exist from the first week, before its first slate.
  ensureFamily();
  ensureHome(true);
  // The year begins, and the artist starts out wanting things.
  startCalendar(useGameStore.getState().week);
  startIdentity();

  const ctx = buildEventContext();
  useGameStore.getState().setActiveEvents(generateWeekEvents(ctx));
  refreshSocial();
  // Anchor the live clock to "now" so a fresh career doesn't open with a
  // giant fake "while you were away" on the very first session.
  const now = Date.now();
  useLiveStore.getState().markSeen(now);
  useLiveStore.getState().setEnergyUpdatedAt(now);
  // Anchor the plan clock too, so a fresh career doesn't resolve a fake first
  // "while you were away" plan run.
  usePlanStore.getState().markResolved(now);
  saveAll();
}

/**
 * The shared state of one month's turnover, passed between its phases.
 *
 * These are the only values that genuinely cross phase boundaries. Naming
 * them is the point: the ordering constraints inside this transition used to
 * live solely in the comments of a single 250-line function, which made every
 * addition "step 21" and made none of it callable from a test.
 */
interface MonthTurnover {
  /** Reactions from this month's events and activities, for the feed. */
  recentReactions: SocialReactionType[];
  /** Event ids behind those reactions. */
  recentEventIds: string[];
  /** Fans before the world rolled, so XP can reward true growth. */
  fansBefore: number;
  /** The recomputed chart, which the board needs after the clock moves. */
  chartUpdate: ReturnType<typeof updateWeeklyCharts>;
  /** Lines about what the catalog did, shown once the clock has moved. */
  releaseNotes: string[];
  /** The month now being entered. Set by `turnTheCalendar`. */
  newWeek: number;
  /** Social beats the ecosystem tick produced, for the feed. */
  socialBeats: string[];
}

/**
 * PHASE 1 — settle the month just played: what it cost, what the catalog
 * earned, who turned up. Nothing here knows about the next month yet.
 */
function settleTheMonthJustPlayed(turnover: MonthTurnover): void {
  const player = usePlayerStore.getState();
  const game = useGameStore.getState();
  const music = useMusicStore.getState();
  const current = player.player;
  if (!current) return;

  // 1. The month costs energy (the Deck won't get here without it), and low
  //    mental health worsens.
  const decay = weeklyStatDecay(current.stats, advanceEnergyCost(game.week));
  player.updateStats(
    (Object.entries(decay) as Array<[keyof typeof current.stats, number]>).map(
      ([stat, value]) => ({
        stat,
        delta: value - (current.stats[stat] as number),
      })
    )
  );

  // 2. Move catalog streams one week along + recompute charts for the
  //    upcoming week. New songs build by word of mouth before they fade, and
  //    an upcoming artist's song can break out while it builds.
  //    Trends → charts: a hot song/meme trend on last week's board lifts the
  //    latest track's streams before the chart curve is applied, so cultural
  //    momentum shows up as chart movement.
  const prevTrending = useSocialStore.getState().trending;
  const latest = music.getLatestTrack();
  const trendMult = trendStreamMultiplier(prevTrending, latest, game.week + 1);
  // Holiday songs come back every season (and a little bigger each year, up
  // to half again). Each returns to a base fixed on its first comeback, so
  // the seasons don't compound on their own totals.
  const holiday = isHolidaySeason(game.week + 1);
  const discography = music.discography.map((t) => {
    const seasonalBase = t.seasonalBase ?? Math.round(t.totalStreams * 0.12);
    const yearsOut = Math.floor((game.week + 1 - t.releasedAtWeek) / WEEKS_PER_YEAR);
    const seasonal =
      holiday && t.seasonal === 'holiday' && game.week + 1 - t.releasedAtWeek >= 3
        ? {
            ...t,
            seasonalBase,
            weeklyStreams: Math.max(t.weeklyStreams, Math.round(seasonalBase * Math.min(1.5, 1 + 0.1 * yearsOut))),
            status: t.status === 'forgotten' || t.status === 'classic' ? ('fading' as const) : t.status,
          }
        : t;
    const lifted =
      trendMult > 1 && t.id === latest?.id
        ? { ...seasonal, weeklyStreams: Math.round(seasonal.weeklyStreams * trendMult) }
        : seasonal;
    return rollBreakout(lifted, game.week + 1 - t.releasedAtWeek) ?? lifted;
  });
  // Full multi-factor recompute: each track's decayed streams blend with this
  // week's live world state (reputation, label backing, trend) plus its own
  // persisted release factors. The trend lift doubles as the latest track's
  // fresh social buzz.
  const chartCtx = buildWeeklyChartContext(
    usePlayerStore.getState().player!.stats,
    latest?.id ?? null,
    Math.max(0, Math.min(100, (trendMult - 1) * 100)),
    // The week being charted, so the artist's songs are ranked against the
    // world's records as they stand that week rather than scored in a vacuum.
    game.week + 1
  );
  turnover.chartUpdate = updateWeeklyCharts(discography, game.week + 1, chartCtx);
  for (const t of turnover.chartUpdate.tracks) {
    music.updateTrack(t.id, t);
  }
  for (const entry of turnover.chartUpdate.entries) {
    music.addChartEntry(entry);
  }
  // The month's plays across the whole catalog, charting or not.
  music.addStreams(turnover.chartUpdate.weeklyStreamTotal);
  // Fans arrive with the plays, week by week, not all on release day.
  if (turnover.chartUpdate.fansGained > 0) {
    player.updateStats([{ stat: 'fans', delta: turnover.chartUpdate.fansGained }]);
  }
  // And they drift away when the artist gives them nothing. This is what
  // makes a fall possible at all — without it the fan base only ever rose,
  // and the career arc could never leave the come-up.
  const lastRelease = music.discography.reduce(
    (latest, t) => Math.max(latest, t.releasedAtWeek),
    0
  );
  if (lastRelease > 0) {
    const stats = usePlayerStore.getState().player!.stats;
    const lost = fanErosion(stats.fans, game.week + 1 - lastRelease, stats.fanLoyalty);
    if (lost > 0) {
      player.updateStats([{ stat: 'fans', delta: -lost }]);
      useGameStore
        .getState()
        .addWeekSummaryNotes([
          `${formatFanCount(lost)} people stopped listening. You haven't put anything out in a while.`,
        ]);
    }
  }
  const releaseNotes = turnover.releaseNotes;
  for (const next of turnover.chartUpdate.tracks) {
    const prev = music.discography.find((t) => t.id === next.id);
    if (!prev || prev === next) continue;
    const position = turnover.chartUpdate.entries.find((e) => e.trackId === next.id)?.position ?? null;
    const fansWon = (next.fansEarned ?? 0) - (prev.fansEarned ?? 0);
    // Breakouts and chart moves for any song; plain growth for the latest only.
    const note = releaseProgressNote(prev, next, position, fansWon);
    if (note && (note.kind !== 'building' || next.id === latest?.id)) {
      releaseNotes.push(note.text);
    }
  }

  // 3. Organic relationship growth.
  maybeIntroduceRival(current);
}

/**
 * PHASE 2 — turn the calendar. After this the clock has moved, and the law
 * has had first say, so everything downstream sees the new month and whether
 * the artist is inside.
 */
function turnTheCalendar(turnover: MonthTurnover): void {
  const game = useGameStore.getState();
  const current = usePlayerStore.getState().player;
  if (!current) return;
  const releaseNotes = turnover.releaseNotes;

  // 4. Advance the clock.
  game.advanceWeek();
  const newWeek = useGameStore.getState().week;
  useGameStore.getState().addWeekSummaryNotes(releaseNotes);

  // 4b. Birthdays lead the new week in the Deck, plus the life stage the
  //     artist just entered, if any. Age is derived from the week.
  const birthday = birthdayBeat(current.startAge, newWeek);
  if (birthday) {
    useGameStore.getState().addWeekSummaryNotes(birthdayLines(birthday), 'personal');
  }

  // 4c. The law moves first: verdicts land, sentences end, fugitives run.
  //     Everything after sees whether the artist is inside.
  runLegalWeek(newWeek);

  turnover.newWeek = newWeek;
}

/**
 * PHASE 3 — live the new month: every subsystem takes its turn, in an order
 * that matters and is commented where it does.
 */
function liveTheNewMonth(turnover: MonthTurnover): void {
  const newWeek = turnover.newWeek;
  const chartUpdate = turnover.chartUpdate;

  // 5. Phase 3 ecosystem tick: labels, tours, rivalries, PR, career arc,
  //    mental health, dynamic history — all resolved through the shared
  //    influence graph. Surface its notes in the week summary.
  const phase3 = runPhase3Week(newWeek);
  turnover.socialBeats = phase3.socialBeats;
  useGameStore.getState().addWeekSummaryNotes(phase3.notes);

  // 5b. The living world advances one step of its own life independently of the
  //     player. Its news lives on the phone; the Deck is the artist's own story,
  //     so it only hears about the world when it's about their rival.
  const worldEvents = useWorldStore.getState().advanceWeek();
  const rivalNow = currentRival();
  const aboutRival = rivalNow ? worldEvents.find((e) => e.headline.includes(rivalNow.name)) : undefined;
  if (aboutRival) {
    useGameStore.getState().addWeekSummaryNotes([aboutRival.headline], 'rivalry');
  }

  // 5b'. The chart board turns over: the artist's songs among the world's
  //      releases, and the chart day reveal when something moved.
  updateChartBoard(newWeek, chartUpdate.entries, worldEvents);

  // 5c. The artist's personal life: neglect, allowances, births, partners
  //     walking out, and headlines about the people they know.
  runPeopleWeek(newWeek, worldEvents);

  // 5d. What the artist owns costs upkeep; where they live moves their mood.
  runAssetWeek(newWeek);

  // 5d'. The team: payday, the ones who leave, the publicist cooling the fires.
  runTeamWeek(newWeek);

  // 5d''. The career outside music: brand deals pay, a role films, offers
  //       come in, and the halftime show calls a Superstar.
  runCrossoverWeek(newWeek);

  // 5e. The artist's public life: the rival war gets scored, the inbox fills
  //     up, the tabloids look for something. Before events and the feed, so
  //     both can see it.
  const dramaNotes = runDramaWeek(newWeek);
  if (dramaNotes.length > 0) {
    useGameStore.getState().addWeekSummaryNotes(dramaNotes, 'drama');
  }

  // 5f. The music year: lineup, festival, nominations, award night, the
  //     holidays, Wrapped.
  runCalendarWeek(newWeek);

  // 5g. Who the artist is: wants settle and refill, traits are earned, the
  //     dream is checked, the past ripens, the challenge advances.
  runIdentityWeek();

  // 5h. Milestones: a new fame tier, certified songs, streaming clubs. Each
  //     is celebrated once (Deck line, ceremony, the internet).
  checkMilestones();

  // 5i. Who the artist has been behaving like, as a quiet drift and one line.
  //      Reads what they did, never what they chose.
  runVibeMonth();

  // 5j. The month's small weather: the shower you slipped in, the phone in
  //     the toilet, the money somebody left in your jacket. Nothing here is
  //     a decision and none of it interrupts — it waits in the recap.
  runFlashMonth(newWeek);
}

/**
 * PHASE 4 — stage what comes next: the slate, the feed, the rewards, the
 * numbers, the ending, and the save. Reads resolved state and drives nothing.
 */
function stageWhatComesNext(turnover: MonthTurnover): void {
  const game = useGameStore.getState();
  const { newWeek, recentReactions, recentEventIds, socialBeats, fansBefore } = turnover;

  // 6. Stage next week's events (now aware of Phase 3 state).
  const ctx = buildEventContext();
  game.setActiveEvents(generateWeekEvents(ctx));

  // 7. Regenerate the social world reflecting what just happened,
  //    including the dramatic beats Phase 3 produced.
  refreshSocial(recentReactions, [...recentEventIds, ...socialBeats]);
  // 7b. The artist's phone buzzes with the posts worth a push.
  notifyNewWeek();

  // 8. Phase 4: async AI immersion pass. Fire-and-forget — the template
  //    feed is already live; high-impact posts get rewritten in-place when
  //    generation resolves. Self-gates on impact/budget; $0 on quiet weeks.
  pruneCache(newWeek);
  enhanceCurrentFeedAsync(newWeek);

  // 9. Translate the week's true outcomes into XP / achievements — the
  //    progression dopamine spine. Reads resolved state, drives nothing.
  awardWeeklyXp(recentReactions, fansBefore);

  // 9a. The month's numbers, recorded once the month has actually happened:
  //     Statistics' charts, and Vibeify's graph.
  //
  //     Both are taken HERE, at the end, rather than halfway through the
  //     transition. The streaming log used to be banked right after the chart
  //     recompute, which meant it stored the fan count from the middle of the
  //     month while events, people, drama and the ecosystem tick all went on
  //     to move it — so Vibeify's graph and the artist's actual following
  //     disagreed, by a little, every single month.
  recordMonthStats(newWeek);
  logStreamingWeek(newWeek, turnover.chartUpdate.tracks);

  // 9b. Does the career end here? The last line goes in the Deck, and the
  //     end screen takes over from the next render.
  checkForEnding(newWeek);

  // 10. Persist everything.
  saveAll();
}

/**
 * End-of-week transition. The player has resolved this week's events;
 * roll the world forward and stage the next week.
 *
 * Pass the reactions/event ids gathered from this week's resolved
 * events so social reflects what just happened.
 *
 * The four phases run in this order and the order is load-bearing: the month
 * is settled before the clock moves, the clock moves before the world lives
 * the new month, and nothing is staged until the month has happened.
 */
export function runWeekTransition(
  eventReactions: SocialReactionType[],
  eventIds: string[]
): void {
  // Activities done this week feed the same social mood as the events.
  const activity = useActivityStore.getState().drainPending();
  const current = usePlayerStore.getState().player;
  if (!current) return;

  const turnover: MonthTurnover = {
    recentReactions: [...eventReactions, ...activity.reactions],
    recentEventIds: [...eventIds, ...activity.storyIds],
    // Snapshot fans before the world rolls so XP can reward true growth.
    fansBefore: current.stats.fans,
    chartUpdate: { tracks: [], entries: [], weeklyStreamTotal: 0, fansGained: 0 },
    releaseNotes: [],
    newWeek: useGameStore.getState().week,
    socialBeats: [],
  };

  settleTheMonthJustPlayed(turnover);
  turnTheCalendar(turnover);
  liveTheNewMonth(turnover);
  stageWhatComesNext(turnover);
}

/** Keep the artist's numbers as they stand now, as this month's point. */
export function recordMonthStats(week: number): void {
  const p = usePlayerStore.getState().player;
  if (!p) return;
  useCareerStore.getState().recordStats({
    week,
    fans: p.stats.fans,
    money: p.money,
    reputation: p.stats.reputation,
    streams: useMusicStore.getState().totalStreams,
  });
}

/**
 * Roll this week's endings. Kept separate from the transition so tests (and
 * a future "hardcore" mode) can call it directly.
 */
export function checkForEnding(week: number, rng: () => number = Math.random): boolean {
  const player = usePlayerStore.getState().player;
  const game = useGameStore.getState();
  if (!player || game.ending) return false;
  const age = ageAtWeek(player.startAge, week);
  const def = rollEnding(
    {
      week,
      age,
      stats: player.stats,
      mental: useCareerStore.getState().mental,
      tags: game.playerTags,
    },
    rng
  );
  if (!def) return false;
  game.setEnding({ id: def.id, week, age });
  game.addWeekSummaryNotes([fillFinalLine(def, player.artistName, age)], def.kind === 'died' ? 'drama' : 'personal');
  return true;
}
