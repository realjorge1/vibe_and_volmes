import type { IdentitySnapshot } from '../../types/identity';
import type {
  StepProgress,
  WeeklyChallengeDef,
  WeeklyRecord,
  WeeklyRun,
  WeeklyStep,
  WeeklyStreak,
} from '../../types/weekly';
import { WEEKLY_CHALLENGES } from '../../data/meta/weeklyChallenges';

/**
 * The weekly challenge, pure: which one runs this real-world week, how far
 * an artist has come, and the streak. No stores, no network: every player
 * computes the same schedule from the clock alone, so it works offline.
 */

export const DAY_MS = 24 * 3600 * 1000;
export const WEEK_MS = 7 * DAY_MS;
/** 1970-01-05 00:00 UTC: the first Monday after the epoch. Weeks start here. */
const FIRST_MONDAY = 4 * DAY_MS;

/** Real-world week number: whole weeks since a Monday, UTC. */
export function weeklyIndex(now: number): number {
  return Math.floor((now - FIRST_MONDAY) / WEEK_MS);
}

/** When a real week starts (Monday 00:00 UTC). */
export function weekStartsAt(index: number): number {
  return FIRST_MONDAY + index * WEEK_MS;
}

/** Milliseconds until this week's challenge is replaced. */
export function msUntilReset(now: number): number {
  return weekStartsAt(weeklyIndex(now) + 1) - now;
}

/** "3d 4h", "5h 20m", "12m". */
export function formatTimeLeft(ms: number): string {
  const mins = Math.max(1, Math.ceil(ms / 60_000));
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const rest = mins % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${rest}m`;
  return `${rest}m`;
}

// ─── The schedule ─────────────────────────────────────────────────────────────

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed shuffle of 0..n-1 for one pass through the pool. */
function shuffled(cycle: number, n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  const rnd = mulberry32(cycle * 7919 + 104_729);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * The order of one pass through the pool. Every challenge runs once per
 * pass, and a pass never opens with the one the last pass ended on (the
 * fix only swaps the first two, so a pass's last entry never moves).
 */
export function cycleOrder(cycle: number, n: number): number[] {
  const order = shuffled(cycle, n);
  if (n >= 3 && order[0] === shuffled(cycle - 1, n)[n - 1]) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}

/** The challenge that runs in a given real week. */
export function weeklyChallengeAt(index: number, pool: readonly WeeklyChallengeDef[] = WEEKLY_CHALLENGES): WeeklyChallengeDef {
  const n = pool.length;
  const cycle = Math.floor(index / n);
  const pos = index - cycle * n;
  return pool[cycleOrder(cycle, n)[pos]];
}

/** This real week's challenge. */
export function currentWeekly(now: number = Date.now(), pool?: readonly WeeklyChallengeDef[]): WeeklyChallengeDef {
  return weeklyChallengeAt(weeklyIndex(now), pool);
}

// ─── Progress ─────────────────────────────────────────────────────────────────

export function stepLabel(step: WeeklyStep, base: IdentitySnapshot): string {
  return typeof step.label === 'function' ? step.label(base) : step.label;
}

export interface StepView extends StepProgress {
  label: string;
  done: boolean;
}

/** Each step as the player sees it: what, how far, and whether it's done. */
export function weeklySteps(def: WeeklyChallengeDef, run: WeeklyRun, now: IdentitySnapshot): StepView[] {
  return def.steps.map((step, i) => {
    const p = step.progress(now, run.base);
    const need = Math.max(1, p.need);
    const done = run.done[i] || p.have >= need;
    return { label: stepLabel(step, run.base), have: done ? need : Math.max(0, Math.min(p.have, need)), need, done };
  });
}

/** A fresh run: progress counts from `base`. */
export function startWeekly(def: WeeklyChallengeDef, index: number, base: IdentitySnapshot): WeeklyRun {
  return { index, id: def.id, base, done: def.steps.map(() => false), startedWeek: base.week, completedAt: null };
}

/**
 * Steps done so far (done stays done). Returns the new run and the steps
 * finished just now.
 */
export function advanceWeekly(
  run: WeeklyRun,
  def: WeeklyChallengeDef,
  now: IdentitySnapshot,
  at: number
): { run: WeeklyRun; newlyDone: number[]; completed: boolean } {
  if (run.completedAt !== null) return { run, newlyDone: [], completed: false };
  const views = weeklySteps(def, run, now);
  const newlyDone = views.map((v, i) => (v.done && !run.done[i] ? i : -1)).filter((i) => i >= 0);
  if (newlyDone.length === 0) return { run, newlyDone, completed: false };
  const done = views.map((v) => v.done);
  const completed = done.every(Boolean);
  return { run: { ...run, done, completedAt: completed ? at : null }, newlyDone, completed };
}

// ─── The streak ───────────────────────────────────────────────────────────────

export const EMPTY_STREAK: WeeklyStreak = { count: 0, best: 0, lastIndex: null, total: 0, history: [] };

/** Weeks in a row as of a real week: still alive if last week (or this one) was finished. */
export function liveStreak(streak: WeeklyStreak, index: number): number {
  if (streak.lastIndex === null) return 0;
  return streak.lastIndex >= index - 1 ? streak.count : 0;
}

/** Finished a week. The same week twice (another life, same week) counts once. */
export function recordWeek(streak: WeeklyStreak, rec: WeeklyRecord): WeeklyStreak {
  if (streak.lastIndex !== null && streak.lastIndex >= rec.index) return streak;
  const count = streak.lastIndex === rec.index - 1 ? streak.count + 1 : 1;
  return {
    count,
    best: Math.max(streak.best, count),
    lastIndex: rec.index,
    total: streak.total + 1,
    history: [rec, ...streak.history].slice(0, 52),
  };
}

/** What finishing pays, by the streak it makes: Vibes (cosmetic) and lifetime legacy. */
export function weeklyReward(streakCount: number): { vibes: number; legacy: number } {
  const extra = Math.min(5, Math.max(0, streakCount - 1));
  return { vibes: 60 + extra * 20, legacy: 10 + extra * 4 };
}
