import { STAT_LABELS } from '../../constants/gameConfig';
import { usePlayerStore } from '../../store/playerStore';
import { formatFanCount, formatMoney } from '../../utils/statHelpers';

/**
 * What a move actually did, told in numbers. Read from the artist before and
 * after, so a chip can never disagree with the HUD: it shows what really
 * changed, fan sizing and empty pockets included.
 */

export type StatSnapshot = Readonly<Record<string, number>>;

export function statSnapshot(): StatSnapshot {
  const player = usePlayerStore.getState().player;
  if (!player) return {};
  return { money: player.money, ...(player.stats as unknown as Record<string, number>) };
}

const MAX_CHIPS = 5;

/** "+2K fans", "−$400", "Reputation +3": the loudest first. */
export function effectsBetween(before: StatSnapshot, after: StatSnapshot): string[] {
  const chips: string[] = [];
  const signed = (d: number) => (d > 0 ? '+' : '−');

  const fans = Math.round((after.fans ?? 0) - (before.fans ?? 0));
  if (fans) chips.push(`${signed(fans)}${formatFanCount(Math.abs(fans))} fan${Math.abs(fans) === 1 ? '' : 's'}`);
  const money = Math.round((after.money ?? 0) - (before.money ?? 0));
  if (money) chips.push(`${signed(money)}${formatMoney(Math.abs(money))}`);

  const stats = Object.keys(STAT_LABELS)
    .map((stat) => ({ stat, delta: Math.round((after[stat] ?? 0) - (before[stat] ?? 0)) }))
    .filter((s) => s.delta !== 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  for (const s of stats) {
    chips.push(`${STAT_LABELS[s.stat]} ${signed(s.delta)}${Math.abs(s.delta)}`);
  }
  return chips.slice(0, MAX_CHIPS);
}

export type EffectTone = 'great' | 'good' | 'bad' | 'none';

/** The feel of a result, for the sound it makes. */
export function effectTone(before: StatSnapshot, after: StatSnapshot): EffectTone {
  const fans = (after.fans ?? 0) - (before.fans ?? 0);
  const money = (after.money ?? 0) - (before.money ?? 0);
  let score = 0;
  let moved = false;
  if (fans) {
    score += fans > 0 ? 1 : -2;
    moved = true;
  }
  if (money) {
    score += money > 0 ? 1 : -1;
    moved = true;
  }
  for (const stat of Object.keys(STAT_LABELS)) {
    const d = (after[stat] ?? 0) - (before[stat] ?? 0);
    if (!d) continue;
    moved = true;
    // Energy spent is the price of doing anything, not bad news.
    if (stat === 'energy') continue;
    score += d > 0 ? 0.5 : -0.5;
  }
  if (!moved) return 'none';
  const base = before.fans ?? 0;
  if (fans > 0 && fans >= Math.max(50, base * 0.1)) return 'great';
  return score < 0 ? 'bad' : 'good';
}

/**
 * How big a result was, so the game can answer in proportion.
 *
 * 0 is a nudge and makes no sound at all — that is the point of it. If every
 * change plays something, nothing means anything, and the sound the player
 * actually likes stops being a reward. 3 is reserved for the month that
 * changes the shape of a career.
 */
export type ReactionTier = 0 | 1 | 2 | 3;

export function effectTier(before: StatSnapshot, after: StatSnapshot): ReactionTier {
  const fansBase = Math.max(1, before.fans ?? 0);
  const fans = (after.fans ?? 0) - (before.fans ?? 0);
  const worth = Math.max(500, Math.abs(before.money ?? 0));
  const money = (after.money ?? 0) - (before.money ?? 0);

  let biggestStat = 0;
  for (const stat of Object.keys(STAT_LABELS)) {
    if (stat === 'fans') continue;
    biggestStat = Math.max(biggestStat, Math.abs((after[stat] ?? 0) - (before[stat] ?? 0)));
  }

  const moved = fans !== 0 || money !== 0 || biggestStat > 0;
  if (!moved) return 0;

  const hugeFans = Math.abs(fans) >= Math.max(500, fansBase * 0.25);
  const hugeMoney = Math.abs(money) >= worth * 0.25;
  if (hugeFans || hugeMoney || biggestStat >= 15) return 3;

  const realFans = Math.abs(fans) >= Math.max(40, fansBase * 0.04);
  const realMoney = Math.abs(money) >= worth * 0.05;
  if (realFans || realMoney || biggestStat >= 6) return 2;

  return 1;
}
