import type { ChartFactorBreakdown } from '../../types/music';

/**
 * WHAT THE CHART SCREEN SAYS, as pure functions.
 *
 * These used to live inline in `app/chart-modal.tsx` and
 * `components/music/ChartBreakdown.tsx`, which meant the sentences the player
 * reads at the single most important moment in the game — finding out where
 * their song landed — could not be tested at all. There is no renderer in
 * this project, so anything inside a component is checked by the typecheck
 * and nothing else.
 *
 * Nothing here touches a store or a theme: the screens map the results onto
 * colours and nodes. Pure, so it is covered.
 */

/** Which of the six forces are shown, in the order the bars are drawn. */
export const CHART_FACTOR_ROWS: readonly { key: keyof ChartFactorBreakdown; label: string }[] = [
  { key: 'streams', label: 'Streams' },
  { key: 'socialBuzz', label: 'Social buzz' },
  { key: 'playlistSupport', label: 'Playlist' },
  { key: 'trendAlignment', label: 'Trend fit' },
  { key: 'labelBacking', label: 'Label push' },
  { key: 'reputation', label: 'Reputation' },
];

export type MoveKind = 'new' | 'up' | 'down' | 'same';

export interface Movement {
  kind: MoveKind;
  /** How many places it moved. Zero for a new entry or a hold. */
  places: number;
  /** What the row shows: "NEW", "▲4", "▼2" or "=". */
  text: string;
}

/** How a song moved since last month. */
export function movement(pos: number, lastPos: number | null): Movement {
  if (lastPos === null) return { kind: 'new', places: 0, text: 'NEW' };
  const d = lastPos - pos;
  if (d > 0) return { kind: 'up', places: d, text: `▲${d}` };
  if (d < 0) return { kind: 'down', places: -d, text: `▼${-d}` };
  return { kind: 'same', places: 0, text: '=' };
}

/**
 * The one line that sums up the month. Ordered by what an artist would
 * actually lead with: a number one, then a first top ten, then the direction
 * of travel.
 */
export function chartVerdict(position: number, lastPos: number | null): string {
  if (position === 1) return 'NUMBER ONE.';
  if (position <= 10 && (lastPos === null || lastPos > 10)) return 'Top ten.';
  if (lastPos !== null && lastPos - position >= 5) return 'Climbing.';
  if (lastPos !== null && position - lastPos >= 8) return 'Sliding.';
  return 'Holding.';
}

/**
 * Why it landed there, in one sentence. The chart is a rank against the
 * world's records now, so the honest answer to "why #14?" is how many records
 * out-played this one.
 */
export function rankLine(position: number, beatenBy: number): string {
  if (position === 1) return 'Nothing out-played it. Number one.';
  const n = Math.max(1, beatenBy);
  return `${n} record${n === 1 ? '' : 's'} out-played it this month.`;
}

/** The weakest of the six forces — the one worth working on next. */
export function weakestFactor(
  factors: ChartFactorBreakdown
): { key: keyof ChartFactorBreakdown; label: string; value: number } {
  return CHART_FACTOR_ROWS.map(({ key, label }) => ({
    key,
    label,
    value: Math.round(factors[key]),
  })).sort((a, b) => a.value - b.value)[0];
}
