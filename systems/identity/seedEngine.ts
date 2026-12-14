import type { Seed, SeedLogEntry, SeedPlant } from '../../types/identity';
import type { EventTrigger, GameEvent } from '../../types/events';
import { agoPhrase } from '../calendar/calendar';

/**
 * Seeds: choices that come back. Pure.
 *
 * An outcome can plant a seed ("you lent Dre $500"). After a while the seed
 * ripens, and callback events whose `seed_ripe` trigger names its kind become
 * eligible. When one is slated it binds the seed (its name fills `{seed}`,
 * its memory shows on the card), and resolving the event consumes it. A seed
 * nobody paid off is forgotten after its window closes.
 */

/** How long a ripe seed waits for its payoff before it is forgotten. */
export const SEED_WINDOW_WEEKS = 30;

let seedCounter = 0;

export function makeSeed(plant: SeedPlant, week: number, rng: () => number = Math.random): Seed {
  const [min, max] = plant.after;
  const wait = Math.max(1, Math.round(min + rng() * Math.max(0, max - min)));
  seedCounter = (seedCounter + 1) % 1_000_000;
  return {
    id: `seed-${week}-${Date.now().toString(36)}-${seedCounter}`,
    kind: plant.kind,
    plantedWeek: week,
    ripeWeek: week + wait,
    expiresWeek: week + wait + SEED_WINDOW_WEEKS,
    name: plant.name,
    npcId: plant.npcId,
    personId: plant.personId,
    rivalId: plant.rivalId,
    note: plant.note,
  };
}

export function isRipe(seed: Seed, week: number): boolean {
  return week >= seed.ripeWeek && week < seed.expiresWeek;
}

/** Seeds still worth keeping (not past their window). */
export function liveSeeds(seeds: Seed[], week: number): Seed[] {
  return seeds.filter((s) => week < s.expiresWeek);
}

function seedTrigger(event: GameEvent): EventTrigger | undefined {
  return event.triggers.find((t) => t.type === 'seed_ripe');
}

/**
 * The seed an event would pay off: the oldest ripe seed of the trigger's
 * kind, filtered by where its world NPC's career is now when the trigger
 * asks (the opener you ghosted is a star now / still nobody).
 */
export function seedForTrigger(
  trigger: EventTrigger,
  seeds: Seed[],
  week: number,
  npcStageOf: (npcId: string) => string | undefined
): Seed | null {
  const matching = seeds
    .filter((s) => s.kind === trigger.seed && isRipe(s, week))
    .filter((s) => {
      if (!trigger.npcStages || trigger.npcStages.length === 0) return true;
      if (!s.npcId) return false;
      const stage = npcStageOf(s.npcId);
      return !!stage && trigger.npcStages.includes(stage);
    })
    .sort((a, b) => a.plantedWeek - b.plantedWeek);
  return matching[0] ?? null;
}

export function seedForEvent(
  event: GameEvent,
  seeds: Seed[],
  week: number,
  npcStageOf: (npcId: string) => string | undefined
): Seed | null {
  const t = seedTrigger(event);
  return t ? seedForTrigger(t, seeds, week, npcStageOf) : null;
}

// ─── What the player sees ────────────────────────────────────────────────────

/** In its last months before it is let go, a seed is fading. */
export const FADING_WEEKS = 6;

/** Who a seed is about, for its icon. Never says how it will go. */
export type SeedWhoKind = 'rival' | 'person' | 'someone' | 'nobody';

export interface SeedLine {
  id: string;
  /** The deed, as it was written ("You left Tay on read when they asked for a verse."). */
  note: string;
  /** When, in words ("Two years ago"). */
  when: string;
  /** It could come back any month now. */
  stirring: boolean;
  /** Its window is nearly closed. */
  fading: boolean;
  who: SeedWhoKind;
}

export interface PastSeedLine {
  id: string;
  note: string;
  /** "Came back last month", or "Never came back". */
  when: string;
  cameBack: boolean;
  /** What it came back as. */
  title?: string;
}

function sentence(s: string): string {
  return s.length > 0 ? s[0].toUpperCase() + s.slice(1) : s;
}

/** "This month", "Last month", "Two years ago". */
export function whenPhrase(weeksAgo: number): string {
  return weeksAgo <= 0 ? 'This month' : sentence(agoPhrase(weeksAgo));
}

function whoOf(seed: Seed): SeedWhoKind {
  if (seed.rivalId) return 'rival';
  if (seed.personId) return 'person';
  if (seed.name || seed.npcId) return 'someone';
  return 'nobody';
}

/**
 * Things that might come back, newest first: what the artist did and how
 * long ago, in words. No weeks and no odds: only whether it could surface
 * any month now, and whether it is about to be let go.
 */
export function seedLines(seeds: Seed[], week: number): SeedLine[] {
  return liveSeeds(seeds, week)
    .slice()
    .sort((a, b) => b.plantedWeek - a.plantedWeek)
    .map((seed) => {
      const fading = isRipe(seed, week) && seed.expiresWeek - week <= FADING_WEEKS;
      return {
        id: seed.id,
        note: seed.note,
        when: whenPhrase(week - seed.plantedWeek),
        stirring: isRipe(seed, week) && !fading,
        fading,
        who: whoOf(seed),
      };
    });
}

/** The seeds behind the artist, newest first. */
export function pastSeedLines(log: SeedLogEntry[], week: number): PastSeedLine[] {
  return log
    .slice()
    .sort((a, b) => b.endedWeek - a.endedWeek)
    .map((e) => ({
      id: e.id,
      note: e.note,
      when: e.outcome === 'came-back' ? `Came back ${whenPhrase(week - e.endedWeek).toLowerCase()}` : 'Never came back',
      cameBack: e.outcome === 'came-back',
      title: e.title,
    }));
}
