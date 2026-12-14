import type { ChartBoard, ChartRow } from '../../types/calendar';
import type { ChartEntry } from '../../types/music';
import type {
  ArtistChartRow,
  BillboardRow,
  ChartBullet,
  ChartHonors,
  ChartRun,
} from '../../types/billboard';
import { BOARD_SIZE } from './chartBoard';

/**
 * THE CHART, READ RATHER THAN SIMULATED.
 *
 * `chartEngine` decides where a record lands and `chartBoard` arranges the
 * week into positions. This file is the third thing a chart needs and the
 * game did not have: the reading. The marks beside a row, the four honours a
 * week hands out, the artists table, and one record's whole run drawn as a
 * line.
 *
 * All pure. Nothing here reads a store, so every sentence and every mark the
 * chart screen puts in front of the player at the single most important
 * moment in the game is covered by a test (`__tests__/billboard.test.ts`).
 */

// ─── The Hot 100 ──────────────────────────────────────────────────────────────

const stableKey = (r: ChartRow): string =>
  r.trackId ? `t:${r.trackId}` : r.npcSongId ? `n:${r.npcSongId}` : `p:${r.pos}`;

/**
 * Is this row new to the chart, and is it new because it has never been here
 * or because it has been away?
 *
 * `weeks` counts the weeks a record has spent on the chart including this
 * one, so a row with no position last week and more than one week on it has
 * been on before: a re-entry, which a chart always marks separately because
 * a record coming back is a different story from a record arriving.
 */
function entryBullet(row: ChartRow): ChartBullet | null {
  if (row.lastPos !== null) return null;
  return row.weeksOn > 1 ? 'reentry' : 'new';
}

/**
 * Places gained since last week. Negative for a fall, 0 for a new entry.
 *
 * Deliberately two scalars rather than a row: a board row calls its position
 * `pos`/`lastPos` and a printed row calls it `rank`/`last`, and an object
 * parameter that fits both shapes structurally is a trap -- pass the wrong
 * one and every field reads `undefined`, the arithmetic gives NaN, and the
 * week silently has no biggest faller.
 */
export function gain(pos: number, last: number | null): number {
  return last === null ? 0 : last - pos;
}

/**
 * The board as rows a chart can print: the same positions, plus the marks.
 *
 * The two competitive honours are decided across the whole board before any
 * row is marked, because "greatest gainer" and "hot shot debut" are facts
 * about the week, not about a row. A row can carry several marks at once —
 * a record can be the highest new entry AND a new peak AND number one.
 */
export function readChart(board: ChartBoard | null): BillboardRow[] {
  if (!board || board.rows.length === 0) return [];
  const rows = [...board.rows].sort((a, b) => a.pos - b.pos);

  // The week's two competitive honours, decided once.
  let debutKey: string | null = null;
  let gainerKey: string | null = null;
  let bestGain = 0;
  for (const r of rows) {
    if (r.lastPos === null && r.weeksOn <= 1 && debutKey === null) debutKey = stableKey(r);
    const g = gain(r.pos, r.lastPos);
    if (g > bestGain) {
      bestGain = g;
      gainerKey = stableKey(r);
    }
  }

  return rows.map((r) => {
    const key = stableKey(r);
    const bullets: ChartBullet[] = [];
    if (r.pos === 1) bullets.push('top');
    if (key === debutKey) bullets.push('hot-shot-debut');
    else {
      const entry = entryBullet(r);
      if (entry) bullets.push(entry);
    }
    if (key === gainerKey && bestGain > 0) bullets.push('greatest-gainer');
    // A new peak only reads as news for a record that has been around: on a
    // debut, every number is a peak and saying so is noise.
    if (r.lastPos !== null && r.pos <= r.peak && r.weeksOn > 1 && r.pos < r.lastPos) {
      bullets.push('new-peak');
    }
    if (r.isRival) bullets.push('rival');
    return {
      key,
      rank: r.pos,
      title: r.title,
      artist: r.artist,
      last: r.lastPos,
      peak: Math.min(r.peak, r.pos),
      weeks: Math.max(1, r.weeksOn),
      isPlayer: r.isPlayer,
      isRival: r.isRival,
      bullets,
      trackId: r.trackId,
      npcSongId: r.npcSongId,
      streams: r.streams,
    };
  });
}

/** The four rows a chart week is written about. */
export function honors(rows: readonly BillboardRow[]): ChartHonors {
  const has = (b: ChartBullet) => rows.find((r) => r.bullets.includes(b)) ?? null;
  let biggestFall: BillboardRow | null = null;
  let worst = 0;
  for (const r of rows) {
    const g = gain(r.rank, r.last);
    if (g < worst) {
      worst = g;
      biggestFall = r;
    }
  }
  return {
    numberOne: rows.find((r) => r.rank === 1) ?? null,
    hotShotDebut: has('hot-shot-debut'),
    greatestGainer: has('greatest-gainer'),
    biggestFall,
  };
}

/** The artist's own rows, best first. */
export function mine(rows: readonly BillboardRow[]): BillboardRow[] {
  return rows.filter((r) => r.isPlayer).sort((a, b) => a.rank - b.rank);
}

/** Places a record has to move before the week is about the move. */
const CLIMB = 5;
const FALL = 8;

/**
 * The one line at the top of the chart: what this week means for the artist.
 *
 * Ordered by what a person would actually lead with. A number one beats
 * everything. Otherwise the loudest true thing: a first top ten, the best
 * they have ever done, a debut, a climb, a slide, then simply being on it.
 */
export function chartHeadline(rows: readonly BillboardRow[]): string {
  const ours = mine(rows);
  if (ours.length === 0) return 'Nothing of yours on the chart this week.';
  const best = ours[0];
  if (best.rank === 1) return `“${best.title}” is number one.`;
  if (best.rank <= 10 && (best.last === null || best.last > 10)) {
    return `“${best.title}” is top ten — number ${best.rank}.`;
  }
  if (best.bullets.includes('hot-shot-debut')) {
    return `“${best.title}” is the highest new entry of the week at ${best.rank}.`;
  }
  const moved = gain(best.rank, best.last);
  // The honour is true at any size -- somebody has to be the week's best
  // climb -- but a three-place nudge is not a headline. The threshold is the
  // same one the plain climb line uses below, so the two can never disagree.
  if (best.bullets.includes('greatest-gainer') && moved >= CLIMB) {
    return `“${best.title}” made the biggest jump of the week, up to ${best.rank}.`;
  }
  if (best.bullets.includes('new-peak')) return `“${best.title}” hit a new peak at ${best.rank}.`;
  if (best.bullets.includes('reentry')) return `“${best.title}” is back on the chart at ${best.rank}.`;
  if (best.last === null) return `“${best.title}” debuts at ${best.rank}.`;
  if (moved >= CLIMB) return `“${best.title}” climbed ${moved} to ${best.rank}.`;
  if (moved <= -FALL) return `“${best.title}” fell ${-moved} to ${best.rank}.`;
  if (ours.length > 1) return `${ours.length} of yours on the chart, led by ${best.rank}.`;
  return `“${best.title}” holds at ${best.rank}.`;
}

// ─── The artists chart ────────────────────────────────────────────────────────

/**
 * What one placing is worth on the artists table.
 *
 * Linear points (101st minus the rank) would make ten songs at 90 worth more
 * than one at number one, which is the wrong story: the artists chart is
 * about standing, and standing comes from the top of the chart. Squaring the
 * share pulls the value up toward the top without making the lower half
 * worthless — a number one is worth 100, number ten about 81, number fifty
 * about 26, number ninety about 1.
 */
export function placementPoints(rank: number, size: number = BOARD_SIZE): number {
  if (rank < 1 || rank > size) return 0;
  const share = (size - rank + 1) / size;
  return Math.round(share * share * 100);
}

export interface ArtistChartInput {
  rows: readonly BillboardRow[];
  /** The artist's own name, so their row is marked. */
  playerName: string;
  /** Artist name → reach (followers/fans), for artists and for the tiebreak. */
  reach?: ReadonlyMap<string, { followers: number; npcId?: string }>;
  /** Last week's table, for the movement column. */
  prev?: readonly ArtistChartRow[] | null;
  size?: number;
}

/**
 * WHO IS BIGGEST RIGHT NOW, as a table.
 *
 * Built from the Hot 100 itself rather than from a separate simulation, so
 * the two tables can never disagree: an artist is on this one because their
 * records are on that one. Reach is a small second term, which is what keeps
 * an established name from vanishing the week they have nothing out, and it
 * breaks ties.
 */
export function readArtistChart(input: ArtistChartInput): ArtistChartRow[] {
  const size = input.size ?? BOARD_SIZE;
  const byArtist = new Map<string, { points: number; entries: number; best: number; isPlayer: boolean }>();

  for (const row of input.rows) {
    const at = byArtist.get(row.artist) ?? {
      points: 0,
      entries: 0,
      best: size + 1,
      isPlayer: row.isPlayer,
    };
    at.points += placementPoints(row.rank, size);
    at.entries += 1;
    at.best = Math.min(at.best, row.rank);
    at.isPlayer = at.isPlayer || row.isPlayer;
    byArtist.set(row.artist, at);
  }

  // Reach keeps names with nothing out from disappearing, and settles ties.
  for (const [name, info] of input.reach ?? []) {
    const at = byArtist.get(name);
    const standing = Math.round(Math.log10(Math.max(100, info.followers)) * 2);
    if (at) at.points += standing;
    else if (standing > 0) {
      byArtist.set(name, { points: standing, entries: 0, best: size + 1, isPlayer: name === input.playerName });
    }
  }

  const lastRank = new Map((input.prev ?? []).map((r) => [r.name, r.rank] as const));

  return [...byArtist.entries()]
    .map(([name, at]) => ({ name, ...at }))
    .sort((a, b) => b.points - a.points || a.best - b.best || a.name.localeCompare(b.name))
    .map((a, i) => ({
      key: `a:${a.name}`,
      rank: i + 1,
      name: a.name,
      points: a.points,
      entries: a.entries,
      best: a.best > size ? null : a.best,
      last: lastRank.get(a.name) ?? null,
      isPlayer: a.isPlayer || a.name === input.playerName,
      npcId: input.reach?.get(a.name)?.npcId,
    }));
}

// ─── One record's run ─────────────────────────────────────────────────────────

/**
 * Everything one of the artist's songs ever did on the chart, in the order it
 * did it. `history` is the raw chart-entry log, newest first or oldest first;
 * this sorts, so callers do not have to.
 */
export function chartRun(
  history: readonly ChartEntry[],
  trackId: string,
  currentWeek?: number
): ChartRun | null {
  const entries = history
    .filter((e) => e.trackId === trackId)
    // One entry per week: a recompute can write the same week twice.
    .filter((e, i, all) => all.findIndex((x) => x.week === e.week) === i)
    .sort((a, b) => a.week - b.week);
  if (entries.length === 0) return null;

  const positions = entries.map((e) => e.position);
  const weeks = entries.map((e) => e.week);
  const last = entries[entries.length - 1];
  return {
    trackId,
    title: last.trackTitle,
    positions,
    weeks,
    peak: Math.min(...positions),
    weeksOn: entries.length,
    weeksTopTen: positions.filter((p) => p <= 10).length,
    debutWeek: weeks[0],
    debutPosition: positions[0],
    current: currentWeek === undefined || last.week === currentWeek ? last.position : null,
  };
}

/** Every run the artist has had, best peak first. */
export function allRuns(history: readonly ChartEntry[], currentWeek?: number): ChartRun[] {
  const ids = [...new Set(history.map((e) => e.trackId))];
  return ids
    .map((id) => chartRun(history, id, currentWeek))
    .filter((r): r is ChartRun => r !== null)
    .sort((a, b) => a.peak - b.peak || b.weeksOn - a.weeksOn);
}

/** How a run reads in one sentence. */
export function runSummary(run: ChartRun): string {
  const weeks = `${run.weeksOn} week${run.weeksOn === 1 ? '' : 's'} on`;
  if (run.peak === 1) {
    const atTop = run.positions.filter((p) => p === 1).length;
    return `Number one for ${atTop} week${atTop === 1 ? '' : 's'}. ${weeks}.`;
  }
  if (run.peak <= 10) return `Peaked at ${run.peak}, ${run.weeksTopTen} of them in the top ten. ${weeks}.`;
  if (run.current === null) return `Peaked at ${run.peak}. ${weeks}, then off.`;
  return `Peaked at ${run.peak}. ${weeks}, and still on it.`;
}

/**
 * The best thing an artist can say about their whole chart career, in one
 * line. Null when they have never charted — the screen says its own thing.
 */
export function careerChartLine(runs: readonly ChartRun[]): string | null {
  if (runs.length === 0) return null;
  const numberOnes = runs.filter((r) => r.peak === 1).length;
  const topTens = runs.filter((r) => r.peak <= 10).length;
  const entries = runs.length;
  if (numberOnes > 0) {
    return `${numberOnes} number-one${numberOnes === 1 ? '' : 's'} and ${entries} charted record${entries === 1 ? '' : 's'}.`;
  }
  if (topTens > 0) {
    return `${topTens} top ten${topTens === 1 ? '' : 's'} from ${entries} charted record${entries === 1 ? '' : 's'}.`;
  }
  const best = Math.min(...runs.map((r) => r.peak));
  return `${entries} charted record${entries === 1 ? '' : 's'}, best of ${best}.`;
}

/** What a bullet is called on the chart. */
export const BULLET_LABEL: Record<ChartBullet, string> = {
  top: 'No. 1',
  'hot-shot-debut': 'Hot shot debut',
  'greatest-gainer': 'Greatest gainer',
  new: 'New',
  reentry: 'Re-entry',
  'new-peak': 'New peak',
  rival: 'Rival',
};
