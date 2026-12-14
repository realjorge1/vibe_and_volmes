import { ALL_FLASH } from '../../data/events/flash';
import type { FlashOutcome } from '../../types/flash';
import type { PlayerStats } from '../../types/player';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useStatusStore } from '../../store/statusStore';
import { usePeopleStore } from '../../store/peopleStore';
import { useMusicStore } from '../../store/musicStore';
import { useLegalStore } from '../../store/legalStore';
import { useCareerStore } from '../../store/careerStore';
import { LUXURY_CATALOG } from '../../data/luxury/catalog';
import { fameStars } from '../progression/fameStars';
import { activePeople, partnerOf } from './peopleEngine';
import {
  FLASH_ENERGY_BUDGET,
  FLASH_MEMORY_MONTHS,
  clampEnergyCost,
  flashChips,
  rollFlashes,
  type FlashContext,
} from './flashEngine';
import { ENERGY_COST } from '../../constants/liveConfig';
import { STAT_LABELS } from '../../constants/gameConfig';
import { formatFanCount, formatMoney } from '../../utils/statHelpers';

/**
 * The month's small weather, actually applied.
 *
 * Store glue only: it reads who the artist is, asks the pure engine what
 * happened to them, moves the numbers and writes the lines into the month's
 * recap with their effects attached. The recap is where these are read — they
 * never interrupt, because three hundred interruptions is not a life, it is
 * a queue.
 */

const PET_WORDS = /\b(dog|cat|puppy|kitten)\b/i;

function buildContext(): FlashContext {
  const player = usePlayerStore.getState().player;
  const game = useGameStore.getState();
  if (!player) {
    return {
      stars: 0,
      netWorth: 0,
      fans: 0,
      ownPlace: false,
      hasCar: false,
      hasPartner: false,
      hasKid: false,
      hasPet: false,
      free: true,
      released: false,
      recent: [],
    };
  }

  const status = useStatusStore.getState();
  const people = activePeople(usePeopleStore.getState().people);
  const legal = useLegalStore.getState().activeCase;
  const debt = useCareerStore.getState().economy.debt;

  const ownedIds = new Set(status.owned.map((o) => o.itemId));
  const hasCar = LUXURY_CATALOG.some((i) => ownedIds.has(i.id) && (i.category === 'car' || i.category === 'jet'));

  return {
    stars: fameStars(player.stats.fans).stars,
    netWorth: player.money - debt,
    fans: player.stats.fans,
    ownPlace: status.homeId !== null && status.homeId !== 'childhood-bedroom' && status.homeId !== 'shared-apartment',
    hasCar,
    hasPartner: partnerOf(people) !== undefined,
    hasKid: people.some((p) => p.role === 'child'),
    // Nothing models a pet yet; someone in the artist's life with a pet's name
    // is the closest the game gets, and the cat events can wait for one.
    hasPet: people.some((p) => PET_WORDS.test(p.title)),
    free: legal?.stage !== 'jailed' && legal?.stage !== 'fugitive',
    released: useMusicStore.getState().discography.length > 0,
    recent: recentIds(game.week),
  };
}

/** What has already happened lately, so the same small disaster doesn't loop. */
function recentIds(week: number): string[] {
  const seen = useGameStore.getState().flashHistory ?? {};
  return Object.keys(seen).filter((id) => week - seen[id] < FLASH_MEMORY_MONTHS);
}

const statLabel = (stat: string) => STAT_LABELS[stat] ?? stat;

/**
 * Apply one outcome to the artist, and return it as it really landed — the
 * energy it took is cut short at the floor the calendar needs, so the chips
 * never claim more than actually happened.
 */
function apply(outcome: FlashOutcome, budget: number): { landed: FlashOutcome; budget: number } {
  const player = usePlayerStore.getState();
  if (outcome.money) player.addMoney(outcome.money);

  const energyNow = player.player?.stats.energy ?? 0;
  const clamped = clampEnergyCost(outcome.stats, energyNow, ENERGY_COST.advance, budget);
  const stats = clamped.stats.filter((s) => s.delta !== 0);

  const changes: { stat: keyof PlayerStats; delta: number }[] = [];
  if (outcome.fans) changes.push({ stat: 'fans', delta: outcome.fans });
  for (const s of stats) changes.push({ stat: s.stat as keyof PlayerStats, delta: s.delta });
  if (changes.length > 0) player.updateStats(changes);

  return { landed: { ...outcome, stats }, budget: clamped.budget };
}

/**
 * Roll this month's flash events, apply them and put them in the recap.
 * Returns what happened, for anything that wants to show it immediately.
 */
export function runFlashMonth(week: number, rnd: () => number = Math.random): FlashOutcome[] {
  const ctx = buildContext();
  const outcomes = rollFlashes(ALL_FLASH, ctx, rnd);
  if (outcomes.length === 0) return [];

  const game = useGameStore.getState();
  const landed: FlashOutcome[] = [];
  let budget = FLASH_ENERGY_BUDGET;
  for (const outcome of outcomes) {
    const { landed: real, budget: left } = apply(outcome, budget);
    budget = left;
    landed.push(real);
    game.addLifeMoment({
      text: real.text,
      effects: flashChips(real, statLabel, formatMoney, formatFanCount),
      tone: real.tone,
      kind: real.kind,
      id: real.id,
    });
  }
  game.rememberFlashes(landed.map((o) => o.id), week);
  return landed;
}
