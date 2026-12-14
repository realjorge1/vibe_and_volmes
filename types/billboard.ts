/**
 * THE CHART AS A PUBLICATION.
 *
 * `types/calendar.ts` holds the chart as the simulation keeps it: a board of
 * rows with positions. These are the shapes the *reader* sees — the furniture
 * a real chart carries around every row, the honours a week hands out, and
 * the shape of one record's whole run.
 *
 * Nothing here is persisted. It is all derived from the board and the
 * artist's chart history, so there is no save migration and no second source
 * of truth about where a song landed.
 */

/** Which of the chart's tables is being read. */
export type BillboardChartId = 'hot100' | 'artists';

/**
 * The little marks a chart puts next to a row. They are not decoration: each
 * one is the answer to "why is this row worth looking at".
 */
export type ChartBullet =
  /** Number one. */
  | 'top'
  /** The highest-placed record that was not on the chart last week. */
  | 'hot-shot-debut'
  /** The biggest climb of the week. */
  | 'greatest-gainer'
  /** New this week (but not the highest new entry). */
  | 'new'
  /** Back after falling off. */
  | 'reentry'
  /** Higher than this record has ever been. */
  | 'new-peak'
  /** The artist's rival. */
  | 'rival';

/** One row of the Hot 100, with everything the row has to print. */
export interface BillboardRow {
  /** Stable across weeks for the same record: `t:<trackId>` or `n:<songId>`. */
  key: string;
  rank: number;
  title: string;
  artist: string;
  /** Where it was last week; null if it was not on the chart. */
  last: number | null;
  peak: number;
  /** Weeks on the chart, this one included. */
  weeks: number;
  isPlayer: boolean;
  isRival: boolean;
  bullets: ChartBullet[];
  trackId?: string;
  npcSongId?: string;
  streams?: number;
}

/** The week's named honours — the four rows a chart writes about. */
export interface ChartHonors {
  numberOne: BillboardRow | null;
  hotShotDebut: BillboardRow | null;
  greatestGainer: BillboardRow | null;
  biggestFall: BillboardRow | null;
}

/** One artist's standing on the artists chart. */
export interface ArtistChartRow {
  key: string;
  rank: number;
  name: string;
  /** Chart points this week (see `systems/charts/billboard.artistPoints`). */
  points: number;
  /** How many of their records are on the Hot 100 right now. */
  entries: number;
  /** Their highest-placed record this week, or null if they have none on it. */
  best: number | null;
  last: number | null;
  isPlayer: boolean;
  npcId?: string;
}

/** A record's whole life on the chart, oldest week first. */
export interface ChartRun {
  trackId: string;
  title: string;
  /** One point per charted week, oldest first. */
  positions: number[];
  /** The week each position belongs to, same order. */
  weeks: number[];
  peak: number;
  /** Weeks spent on the chart. */
  weeksOn: number;
  /** Weeks spent in the top ten. */
  weeksTopTen: number;
  debutWeek: number;
  debutPosition: number;
  /** Where it sits now, or null once it has fallen off. */
  current: number | null;
}
