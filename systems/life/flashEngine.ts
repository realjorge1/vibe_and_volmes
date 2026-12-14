import type { FlashEvent, FlashKind, FlashOutcome, FlashStat } from '../../types/flash';
import { clamp } from '../../utils/random';

/**
 * The month's small weather.
 *
 * Pure: give it the artist's standing and a random source and it tells you
 * what happened to them, with the numbers already sized to the life they are
 * living. The store glue is in systems/life/flashTick.
 *
 * Two rules do most of the work here. Nothing repeats for a long time, so the
 * player keeps meeting new small disasters instead of the same five. And the
 * money is sized against what the artist is worth, because a $900 phone is a
 * catastrophe at the start and a rounding error later — the line should land
 * the same way at both ends of a career.
 */

export interface FlashContext {
  /** Fame, 0–5. */
  stars: number;
  netWorth: number;
  fans: number;
  ownPlace: boolean;
  hasCar: boolean;
  hasPartner: boolean;
  hasKid: boolean;
  hasPet: boolean;
  /** Not locked up and not running. */
  free: boolean;
  /** Has put music out. */
  released: boolean;
  /** Ids seen recently — they can't come round again yet. */
  recent: readonly string[];
}

/**
 * The multiplier on money that is supposed to grow with the artist. Square
 * root, so a hundred times the net worth is about ten times the stakes: being
 * rich should soften a loss, not delete it.
 */
export function standing(netWorth: number): number {
  return clamp(0.5 + Math.sqrt(Math.max(0, netWorth) / 25_000), 0.5, 18);
}

/** The same idea for fans: a gain reads against the size of the room. */
export function crowdScale(fans: number): number {
  return clamp(fans / 2_000, 0.5, 60);
}

export function eligible(event: FlashEvent, ctx: FlashContext): boolean {
  if (ctx.recent.includes(event.id)) return false;
  if (event.minStars !== undefined && ctx.stars < event.minStars) return false;
  if (event.maxStars !== undefined && ctx.stars > event.maxStars) return false;
  switch (event.needs) {
    case 'own-place':
      return ctx.ownPlace;
    case 'car':
      return ctx.hasCar;
    case 'partner':
      return ctx.hasPartner;
    case 'kid':
      return ctx.hasKid;
    case 'pet':
      return ctx.hasPet;
    case 'free':
      return ctx.free;
    case 'released':
      return ctx.released;
    default:
      return true;
  }
}

/** The event with its numbers sized to this artist. */
export function resolve(event: FlashEvent, ctx: FlashContext): FlashOutcome {
  const mult = event.scale ? standing(ctx.netWorth) : 1;
  const money = event.money ? Math.round(event.money * mult) : 0;
  const fans = event.fans
    ? Math.round(event.fans * (event.scale ? crowdScale(ctx.fans) : 1))
    : 0;
  return {
    id: event.id,
    text: event.text,
    kind: event.kind,
    tone: event.tone,
    money,
    fans,
    stats: event.stats ?? [],
    thread: event.thread,
  };
}

/** How many small things happen in a month. Most months, one. Some, none at all. */
export function countFor(rnd: () => number): number {
  const r = rnd();
  if (r < 0.3) return 0;
  if (r < 0.7) return 1;
  if (r < 0.92) return 2;
  return 3;
}

function pickWeighted(pool: FlashEvent[], rnd: () => number): FlashEvent | null {
  const total = pool.reduce((sum, e) => sum + (e.weight ?? 10), 0);
  if (total <= 0) return null;
  let roll = rnd() * total;
  for (const e of pool) {
    roll -= e.weight ?? 10;
    if (roll <= 0) return e;
  }
  return pool[pool.length - 1] ?? null;
}

/**
 * What happened this month. At most one thing per corner of a life, so a
 * month never reads as three bathroom accidents in a row.
 */
export function rollFlashes(
  all: readonly FlashEvent[],
  ctx: FlashContext,
  rnd: () => number = Math.random
): FlashOutcome[] {
  const want = countFor(rnd);
  if (want === 0) return [];

  const pool = all.filter((e) => eligible(e, ctx));
  const out: FlashOutcome[] = [];
  const usedKinds = new Set<FlashKind>();
  const usedIds = new Set<string>();

  for (let i = 0; i < want; i++) {
    const open = pool.filter((e) => !usedKinds.has(e.kind) && !usedIds.has(e.id));
    const chosen = pickWeighted(open, rnd);
    if (!chosen) break;
    usedKinds.add(chosen.kind);
    usedIds.add(chosen.id);
    out.push(resolve(chosen, ctx));
  }
  return out;
}

/** "+$120", "−$1,400", "Energy −8": what the line did, for the chips under it. */
export function flashChips(outcome: FlashOutcome, label: (stat: string) => string, money: (n: number) => string, fansText: (n: number) => string): string[] {
  const chips: string[] = [];
  const sign = (n: number) => (n > 0 ? '+' : '−');
  if (outcome.money) chips.push(`${sign(outcome.money)}${money(Math.abs(outcome.money))}`);
  if (outcome.fans) chips.push(`${sign(outcome.fans)}${fansText(Math.abs(outcome.fans))} fans`);
  for (const s of outcome.stats) {
    if (!s.delta) continue;
    chips.push(`${label(s.stat)} ${sign(s.delta)}${Math.abs(s.delta)}`);
  }
  return chips;
}

/** How long before the same small disaster is allowed round again. */
export const FLASH_MEMORY_MONTHS = 36;

/**
 * All the energy the month's small weather is allowed to cost, together.
 *
 * Energy is wall-clock time in this game: spend it and the calendar waits for
 * real minutes before it will move again. A random misfortune must never be
 * able to do that, so the whole month's flash events share one small budget.
 * The sting of losing your voice belongs in vocals and mental health, which
 * cost the player nothing but their career — which is the point.
 */
export const FLASH_ENERGY_BUDGET = 3;

/**
 * Cut an event's energy cost down to what is left of the month's budget and
 * to what can be spent without stranding the artist below the floor the
 * calendar needs. Returns the stats as they will really land, and what is
 * left of the budget afterwards.
 */
export function clampEnergyCost(
  stats: readonly FlashStat[],
  energyNow: number,
  floor: number,
  budget: number
): { stats: FlashStat[]; budget: number } {
  let left = budget;
  const out = stats.map((s) => {
    if (s.stat !== 'energy' || s.delta >= 0) return { ...s };
    const headroom = Math.max(0, energyNow - floor);
    const allowed = Math.min(Math.abs(s.delta), left, headroom);
    left -= allowed;
    // Not `-allowed`: that is negative zero, which reads as a loss downstream.
    return { ...s, delta: allowed === 0 ? 0 : -allowed };
  });
  return { stats: out, budget: left };
}
