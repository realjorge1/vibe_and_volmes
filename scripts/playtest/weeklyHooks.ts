import '../../systems/__testing__/nativeMocks';
import type { IdentitySnapshot } from '../../types/identity';
import type { WeeklyRun } from '../../types/weekly';
import { botHooks } from './hooks';
import { buildIdentitySnapshot } from '../../systems/identity/snapshot';
import { WEEKLY_CHALLENGES } from '../../data/meta/weeklyChallenges';
import { startWeekly, weeklySteps } from '../../systems/meta/weeklyChallenge';
import { bookGig, canBookGig, completeShow, showsTonight } from '../../systems/show/showActions';
import { createAuthored } from '../../systems/social/authored';
import { releaseQuickTrack } from '../../systems/music/quickRelease';
import { bookable, planCost, type PromoPlan } from '../../systems/music/promo';
import { canStartEra, startEra } from '../../systems/identity/eraActions';
import { ERA_AESTHETICS } from '../../data/eras/eraStyles';
import { getFameLevelNumber } from '../../utils/statHelpers';
import { playerInteract } from '../../systems/simulation/playerActions';
import { usePeopleStore } from '../../store/peopleStore';
import { useSocialStore } from '../../store/socialStore';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import type { NpcAccount } from '../../types/social';

/**
 * Weekly challenges against real play. Loaded before the bot (see
 * weekly.ts): at several points in each career it opens a "window" on every
 * challenge, as if that challenge's week had just begun, and records how many
 * game weeks the career takes to finish it.
 *
 * The default bot never books a club gig, posts on its phone, spends time
 * with the people in its life, puts a feature on a song or starts an era,
 * all of which players do in a normal week or year, so here it does each
 * at a casual rate.
 */

const START_WEEKS = [2, 12, 24, 48, 96, 144, 192, 240];
const HORIZON = 60;
/** Game weeks in a real week of play, light to regular. */
export const MARKS = [12, 24, 36, 48] as const;

interface Window {
  start: number;
  base: IdentitySnapshot;
  runs: Map<string, WeeklyRun>;
  /** Challenge id → weeks it took (absent = not yet). */
  took: Map<string, number>;
  /** Challenge id → weeks each step took (null = not yet). */
  steps: Map<string, (number | null)[]>;
}

export interface WindowResult {
  fame: number;
  took: Record<string, number | null>;
  steps: Record<string, (number | null)[]>;
}

export const results: WindowResult[] = [];

let open: Window[] = [];
let rnd: () => number = Math.random;
/** Keeps post ids (stamped by time) unique when two land in the same millisecond. */
let postSeq = 0;

function close(w: Window): void {
  const took: Record<string, number | null> = {};
  const steps: Record<string, (number | null)[]> = {};
  for (const c of WEEKLY_CHALLENGES) {
    took[c.id] = w.took.get(c.id) ?? null;
    steps[c.id] = w.steps.get(c.id) ?? [null, null, null];
  }
  results.push({ fame: w.base.fameLevel, took, steps });
}

function botPost(): void {
  const p = usePlayerStore.getState().player;
  if (!p) return;
  const account = { id: 'player', handle: 'me', displayName: p.artistName, kind: 'artist' } as unknown as NpcAccount;
  const post = createAuthored('flashpic', account, 'new week, new music', useGameStore.getState().week, undefined, Date.now() + postSeq++);
  useSocialStore.getState().addAuthored(post);
}

/** Like the bot's own release, but about a third of songs carry a feature (the full song flow has one). */
botHooks.release = () => {
  const p = usePlayerStore.getState().player!;
  let promo: PromoPlan | undefined;
  if (rnd() < 0.5) {
    const can = bookable(getFameLevelNumber(p.stats.fans));
    const plan: PromoPlan = {
      promo: [...can.channels].sort(() => rnd() - 0.5).slice(0, 1 + Math.floor(rnd() * 3)),
      video: rnd() < 0.5 && can.videos.length > 0 ? can.videos[Math.floor(rnd() * can.videos.length)] : null,
    };
    if (planCost(plan, p.stats.fans) * 3 <= p.money) promo = plan;
  }
  const feature = rnd() < 0.33 ? { collabReach: 20 + Math.floor(rnd() * 40) } : undefined;
  return releaseQuickTrack({ promo, extra: feature });
};

botHooks.week = () => {
  rnd = Math.random;
  const week = useGameStore.getState().week;

  // A new era every few years, when the rollout is affordable.
  if (rnd() < 0.03 && canStartEra().ok) {
    startEra({ name: `Era ${week}`, color: '#FF4FA3', aesthetic: ERA_AESTHETICS[0].id, persona: 'sweetheart' });
  }

  // What a normal week also has: a club gig now and then, a post or two.
  if (rnd() < 0.33 && canBookGig().ok) {
    bookGig();
    for (const show of showsTonight()) {
      completeShow(show, { score: 40 + Math.floor(rnd() * 55), setlist: [], highlights: [], moment: null });
    }
  }
  if (rnd() < 0.5) botPost();
  if (rnd() < 0.15) botPost();
  // Time with someone in their life, about one week in three.
  if (rnd() < 0.35) {
    const people = usePeopleStore.getState().people.filter((p) => p.role !== 'ex');
    if (people.length > 0) playerInteract(people[Math.floor(rnd() * people.length)].id, 'spend-time');
  }

  const now = buildIdentitySnapshot();
  if (!now) return;
  if (START_WEEKS.includes(week)) {
    open.push({ start: week, base: now, runs: new Map(), took: new Map(), steps: new Map() });
    for (const c of WEEKLY_CHALLENGES) open[open.length - 1].runs.set(c.id, startWeekly(c, 0, now));
    return;
  }
  for (const w of open) {
    const elapsed = week - w.start;
    for (const c of WEEKLY_CHALLENGES) {
      if (w.took.has(c.id)) continue;
      const run = w.runs.get(c.id)!;
      const views = weeklySteps(c, run, now);
      const stepWeeks = w.steps.get(c.id) ?? [null, null, null];
      views.forEach((v, i) => {
        if (v.done && stepWeeks[i] === null) stepWeeks[i] = elapsed;
      });
      w.steps.set(c.id, stepWeeks);
      w.runs.set(c.id, { ...run, done: views.map((v) => v.done) });
      if (views.every((v) => v.done)) w.took.set(c.id, elapsed);
    }
  }
  const done = open.filter((w) => week - w.start >= HORIZON);
  for (const w of done) close(w);
  open = open.filter((w) => week - w.start < HORIZON);
};

botHooks.end = () => {
  for (const w of open) close(w);
  open = [];
};

// ─── Report ───────────────────────────────────────────────────────────────────

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function share(xs: (number | null)[], within: number): string {
  if (xs.length === 0) return '-';
  return `${Math.round((xs.filter((x) => x !== null && x <= within).length / xs.length) * 100)}%`;
}

const TIERS: { label: string; test: (fame: number) => boolean }[] = [
  { label: 'new (fame 0-2)', test: (f) => f <= 2 },
  { label: 'rising (3-5)', test: (f) => f >= 3 && f <= 5 },
  { label: 'famous (6+)', test: (f) => f >= 6 },
];

export function weeklyReport(): string {
  const out: string[] = [];
  const line = (s = '') => out.push(s);
  line(`## Weekly challenges against real play (${results.length} windows)`);
  line('');
  line(`Each window starts a challenge as if its week had just begun, at career weeks ${START_WEEKS.join(', ')}, and follows the career for up to ${HORIZON} game weeks.`);
  line(`Columns: share of windows finished within ${MARKS.join(' / ')} game weeks, the median weeks it took, and the weakest career tier at 24 weeks.`);
  line('');
  line(`challenge | ${MARKS.map((m) => `≤${m}`).join(' | ')} | median | ${TIERS.map((t) => t.label).join(' | ')} | slowest step at 24`);
  line(`---|${MARKS.map(() => '---').join('|')}|---|${TIERS.map(() => '---').join('|')}|---`);
  const rows = WEEKLY_CHALLENGES.map((c) => {
    const took = results.map((r) => r.took[c.id]);
    const med = median(took.filter((x): x is number => x !== null));
    const tiers = TIERS.map((t) => share(results.filter((r) => t.test(r.fame)).map((r) => r.took[c.id]), 24));
    const stepShares = [0, 1, 2].map((i) => results.filter((r) => (r.steps[c.id]?.[i] ?? null) !== null && r.steps[c.id][i]! <= 24).length / Math.max(1, results.length));
    const slowest = stepShares.indexOf(Math.min(...stepShares));
    const at24 = took.filter((x) => x !== null && x <= 24).length / Math.max(1, took.length);
    return {
      at24,
      text: `${c.id} | ${MARKS.map((m) => share(took, m)).join(' | ')} | ${med ?? '-'} | ${tiers.join(' | ')} | step ${slowest + 1} (${Math.round(stepShares[slowest] * 100)}%)`,
    };
  });
  for (const r of rows.sort((a, b) => a.at24 - b.at24)) line(r.text);
  const overall = rows.reduce((a, r) => a + r.at24, 0) / Math.max(1, rows.length);
  line('');
  line(`Average share finished within 24 game weeks: ${Math.round(overall * 100)}%. This bot plays at random and never chases a challenge, so a player who reads the challenge and goes after it finishes sooner.`);
  return out.join('\n');
}
