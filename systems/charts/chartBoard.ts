import type { ChartBoard, ChartDay, ChartRow, NpcSong } from '../../types/calendar';
import { NUMBER_ONE_SCORE } from './chartEngine';

/**
 * The chart, as a board: the artist's songs at the positions the chart engine
 * gave them, and the world's songs filling every other slot in score order.
 * Pure.
 *
 * The world's songs live a life of their own: they debut when a living-world
 * artist releases (bigger names debut higher), climb or slide each week, and
 * fall off.
 *
 * The artist's positions are authoritative here because they are already a
 * rank against THIS pool — `chartEngine.chartPositionFromScore` counts how
 * many of these records out-score the artist's (the field comes from
 * `chartContext.chartField`). So placing the artist at their given position
 * and filling the gaps with the pool in descending score order reconstructs
 * the one true merged ranking. If that rank is ever computed without the
 * field, this board degrades to what it used to be — the artist's songs with
 * the world as company — so the field is the thing to keep wired.
 */

/**
 * THE HOT 100 IS A HUNDRED.
 *
 * The scoring engine has always ranked to 100 (`chartEngine.CHART_SIZE`), so
 * a song could land at 73, be recorded at 73 -- and then not appear on a
 * board that stopped at 50. The bottom half of a real chart is where a
 * developing artist actually lives, so it is the half worth showing.
 */
export const BOARD_SIZE = 100;
/** Keep at least this many world songs in rotation. */
const MIN_POOL = 110;
const MAX_POOL = 170;

export interface WorldRelease {
  npcId: string;
  artist: string;
  followers: number;
  momentum: number;
  title: string;
  /**
   * Filler only: deep catalog rather than a record anyone is pushing. Deep
   * songs fill the cold tail of the board and are scored strictly below
   * `CHART_ENTRY_SCORE`, so they can never out-rank a song that charted.
   */
  deep?: boolean;
}

export interface PlayerEntry {
  trackId: string;
  title: string;
  position: number;
  streams: number;
  peak: number | null;
  weeksOn: number;
}

export interface BoardInput {
  week: number;
  prev: ChartBoard | null;
  pool: NpcSong[];
  playerName: string;
  playerEntries: PlayerEntry[];
  releases: WorldRelease[];
  /**
   * Artists to draw filler songs from when the world was quiet. An entry
   * marked `deep` is catalog rather than a record anyone is pushing.
   */
  filler: WorldRelease[];
  rival?: { id: string; name: string; fans: number; title: string } | null;
  rng: () => number;
}

/**
 * A world song's debut strength from the artist's reach, on the same scale as
 * the player's composite chart score. The ceiling leaves room for the two-week
 * climb in `stepPool` to land inside `MAX_SCORE` rather than being clipped
 * flat against it, which would bunch every big release onto one number.
 */
export function debutScore(followers: number, momentum: number, rng: () => number): number {
  const reach = Math.log10(Math.max(10, followers)) * 11;
  return Math.max(
    12,
    Math.min(MAX_SCORE - 6, reach - 18 + momentum * 0.15 + (rng() * 2 - 1) * 8)
  );
}

/**
 * THE COLD TAIL: what fills the bottom thirty of the board.
 *
 * A real chart's lower half is not a contest, it is catalog -- records that
 * are on it because they exist and people still play them. Those slots have
 * to be filled by something, and that something must not change the contest
 * at the top: a deep-catalog score is capped strictly BELOW
 * `chartEngine.CHART_ENTRY_SCORE` (26), the score a record needs just to
 * scrape onto the chart at all. So no matter how many of these the world
 * carries, they can never out-rank a song of the artist's that charted --
 * widening the board does not make the chart harder to climb.
 */
export function deepScore(followers: number, rng: () => number): number {
  const reach = Math.log10(Math.max(100, followers)); // 2..9ish
  return Math.max(11, Math.min(25, 11 + reach * 1.1 + rng() * 5));
}

let songCounter = 0;
function songId(week: number): string {
  songCounter = (songCounter + 1) % 1_000_000;
  return `npcsong-${week}-${songCounter}`;
}

function newSong(r: WorldRelease, week: number, rng: () => number, rivalId?: string): NpcSong {
  return {
    id: songId(week),
    title: r.title,
    artist: r.artist,
    npcId: r.npcId || undefined,
    rivalId,
    score: debutScore(r.followers, r.momentum, rng),
    debutWeek: week,
    peak: null,
    weeksOn: 0,
    lastPos: null,
  };
}

/**
 * The top of the scale for a WORLD record, pinned to what the chart calls
 * number-one material plus a little headroom.
 *
 * A world song's score has to live on the same 0-100 scale as the artist's
 * composite chart score, because the two are ranked against each other. Two
 * things used to break that:
 *
 *  - nothing capped the weekly climb, so scores compounded past 100 while the
 *    artist's composite is clamped to 100 — a number one was not hard, it was
 *    arithmetically impossible;
 *  - the world's ceiling was far above the score the anchors call a number
 *    one, so the field permanently held several records "better than a number
 *    one" and the artist's best possible single could only ever place sixth.
 *
 * Headroom above `NUMBER_ONE_SCORE` is deliberate: the very top of the chart
 * should be a fight the artist can lose. It should not be one they cannot
 * enter.
 */
const MAX_SCORE = NUMBER_ONE_SCORE + 8;

/** How a world song's score moves in a week: climbs for a couple, then slides. */
function growthAt(age: number): number {
  return age <= 2 ? 1.04 : 0.86;
}

/** A song is out of circulation once it's this cold, or this old. */
function stillRunning(score: number, age: number): boolean {
  return score >= 10 && age <= 40;
}

/**
 * The field the artist is ranked against, projected one week forward without
 * the board's random jitter so the rank is deterministic. Shares `growthAt`
 * with `stepPool`, which is the point: this is the same pool, one week on.
 */
export function projectPoolScores(pool: readonly NpcSong[], week: number): number[] {
  const scores: number[] = [];
  for (const s of pool) {
    const age = week - s.debutWeek;
    const score = Math.min(MAX_SCORE, s.score * growthAt(age));
    if (stillRunning(score, age)) scores.push(score);
  }
  return scores.sort((a, b) => b - a);
}

/** One week of the world's songs: age, decay, debut, refill. */
export function stepPool(input: BoardInput): NpcSong[] {
  const { week, rng } = input;
  // Songs climb for a couple of weeks, then slide.
  let pool = input.pool
    .map((s) => {
      const age = week - s.debutWeek;
      return {
        ...s,
        score: Math.min(MAX_SCORE, s.score * (growthAt(age) + (rng() * 2 - 1) * 0.05)),
      };
    })
    .filter((s) => stillRunning(s.score, week - s.debutWeek));

  const have = new Set(pool.map((s) => `${s.artist}|${s.title}`));
  for (const r of input.releases) {
    const key = `${r.artist}|${r.title}`;
    if (have.has(key)) continue;
    pool.push(newSong(r, week, rng));
    have.add(key);
  }
  // The rival always has something out (that's the point of a rival).
  if (input.rival) {
    const theirs = pool.filter((s) => s.rivalId === input.rival!.id);
    if (theirs.length === 0 || theirs.every((s) => week - s.debutWeek > 8)) {
      pool.push(
        newSong(
          { npcId: '', artist: input.rival.name, followers: input.rival.fans, momentum: 10, title: input.rival.title },
          week,
          rng,
          input.rival.id
        )
      );
    }
  }
  let i = 0;
  while (pool.length < MIN_POOL && input.filler.length > 0 && i < input.filler.length * 2) {
    const r = input.filler[i % input.filler.length];
    i += 1;
    const key = `${r.artist}|${r.title}`;
    if (have.has(key)) continue;
    // Filler is mid-chart catalog, not a debut event.
    const s = newSong(r, week - Math.floor(rng() * 6), rng);
    const score = r.deep ? deepScore(r.followers, rng) : s.score * (0.5 + rng() * 0.5);
    pool.push({ ...s, score });
    have.add(key);
  }
  pool.sort((a, b) => b.score - a.score);
  pool = pool.slice(0, MAX_POOL);
  return pool;
}

/** Place the artist's songs, fill the rest with the world, by position. */
export function buildBoard(input: BoardInput): { board: ChartBoard; pool: NpcSong[] } {
  const pool = stepPool(input);
  const slots: (ChartRow | null)[] = Array.from({ length: BOARD_SIZE }, () => null);
  const prevPos = new Map<string, number>();
  for (const row of input.prev?.rows ?? []) {
    if (row.trackId) prevPos.set(`t:${row.trackId}`, row.pos);
    if (row.npcSongId) prevPos.set(`n:${row.npcSongId}`, row.pos);
  }

  const mine = [...input.playerEntries].sort((a, b) => a.position - b.position);
  for (const e of mine) {
    if (e.position > BOARD_SIZE) continue;
    let idx = e.position - 1;
    while (idx < BOARD_SIZE && slots[idx]) idx += 1;
    if (idx >= BOARD_SIZE) continue;
    slots[idx] = {
      pos: idx + 1,
      title: e.title,
      artist: input.playerName,
      trackId: e.trackId,
      isPlayer: true,
      isRival: false,
      lastPos: prevPos.get(`t:${e.trackId}`) ?? null,
      peak: Math.min(e.peak ?? idx + 1, idx + 1),
      weeksOn: e.weeksOn,
      streams: e.streams,
    };
  }

  let next = 0;
  const placed = new Map<string, number>();
  for (let idx = 0; idx < BOARD_SIZE; idx++) {
    if (slots[idx]) continue;
    const song = pool[next];
    next += 1;
    if (!song) break;
    const pos = idx + 1;
    placed.set(song.id, pos);
    slots[idx] = {
      pos,
      title: song.title,
      artist: song.artist,
      npcSongId: song.id,
      isPlayer: false,
      isRival: !!song.rivalId,
      lastPos: prevPos.get(`n:${song.id}`) ?? null,
      peak: song.peak === null ? pos : Math.min(song.peak, pos),
      weeksOn: song.weeksOn + 1,
    };
  }

  const nextPool = pool.map((s) => {
    const pos = placed.get(s.id);
    if (pos === undefined) return { ...s, lastPos: null };
    return { ...s, lastPos: pos, peak: s.peak === null ? pos : Math.min(s.peak, pos), weeksOn: s.weeksOn + 1 };
  });

  return {
    board: { week: input.week, rows: slots.filter((r): r is ChartRow => r !== null) },
    pool: nextPool,
  };
}

/**
 * Is this chart week worth stopping for? The loudest thing that happened to
 * one of the artist's songs, or null for a quiet week.
 */
export function chartDayBeat(
  entries: { trackId: string; position: number }[],
  lastWeek: Map<string, number>
): ChartDay['beat'] | null {
  let best: ChartDay['beat'] | null = null;
  const rank: Record<ChartDay['beat'], number> = {
    'number-one': 6,
    'top-10': 5,
    debut: 4,
    climb: 3,
    fall: 2,
    steady: 1,
  };
  for (const e of entries) {
    const last = lastWeek.get(e.trackId);
    let beat: ChartDay['beat'];
    if (e.position === 1 && last !== 1) beat = 'number-one';
    else if (e.position <= 10 && (last === undefined || last > 10)) beat = 'top-10';
    else if (last === undefined) beat = 'debut';
    else if (last - e.position >= 5) beat = 'climb';
    else if (e.position - last >= 8) beat = 'fall';
    else beat = 'steady';
    if (!best || rank[beat] > rank[best]) best = beat;
  }
  return best === 'steady' ? null : best;
}
