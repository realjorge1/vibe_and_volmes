import { clamp } from '../../utils/random';

/**
 * HOW FAST A FAN BASE CAN GROW.
 *
 * Songs win fans with their plays, and plays scale with the fans an artist
 * already has, so left alone that loop compounds without end: every release
 * would add a fixed share of the fan base at any size, and a busy career runs
 * off past the world's population. Real careers don't work like that: an
 * unknown's breakthrough can multiply their following, while a superstar's
 * new hit adds a few percent to a crowd that is already listening.
 *
 * So a week's fan gain is soft-capped by a share of the fan base that shrinks
 * as the artist grows, and the whole thing flattens toward the size of the
 * world's music audience. Small gains pass through almost untouched; only
 * the runaway ones are bent. Pure math.
 */

/** The world's music audience: a fan base can approach it, never pass it. */
export const FAN_CEILING = 1_500_000_000;

/** Below this many fans the cap is measured as if the artist had this many. */
const CAP_FLOOR = 200;

/** Where the cap stops falling fast: the edge of the mainstream. */
const MAINSTREAM_FANS = 625_000;

/**
 * The most a fan base can grow in one week, as a share of itself. Steep while
 * an artist is breaking (about 100% for an unknown, 10% at 100K fans), then
 * gentle once they're known (3.6% at 1M, 2.3% at 10M, 1.4% at 100M).
 *
 * Tuned with the playtest bot (scripts/playtest) against "start small, grow
 * over years". At the cap every week, an artist would pass 1M fans in about
 * 5 years, 50M in about 18 and 200M in about 26; a steady, average career
 * reaches the mainstream in its first decade, and only standout ones become
 * superstars.
 */
export function weeklyGrowthCap(fans: number): number {
  const f = Math.max(fans, 1_000);
  const breaking = Math.pow(f / 1_000, -0.5);
  const known = 0.04 * Math.pow(f / MAINSTREAM_FANS, -0.2);
  return clamp(Math.max(breaking, known), 0.002, 1);
}

/**
 * Bend a week's raw fan gain toward the cap (`gain / (1 + gain / cap)`), then
 * shrink it by how much of the world is still left to win. Losses pass as-is.
 */
export function dampFanGain(fans: number, gained: number): number {
  if (gained <= 0) return gained;
  const base = Math.max(CAP_FLOOR, fans);
  const cap = base * weeklyGrowthCap(fans);
  const soft = gained / (1 + gained / cap);
  const room = clamp(1 - fans / FAN_CEILING, 0, 1);
  return Math.round(soft * room);
}

/**
 * HOW A FAN BASE GOES AWAY.
 *
 * Nothing in the game used to take fans back at scale — a few events gave up
 * a few hundred, against millions. So a fan base only ever rose, which meant
 * the career-arc engine could never see a fall, which meant the Plateau, the
 * Decline, the Comeback and the Legacy were states the simulation could not
 * enter. The third act of a music career did not exist.
 *
 * An audience drifts when it's given nothing. After a stretch of silence the
 * fan base starts shedding a share of itself each month, ramping up the longer
 * the silence runs, and loyal fans stay longest — which is what `fanLoyalty`
 * is for. One release stops it dead.
 */

/**
 * Months of quiet an audience will wait through before it starts drifting.
 *
 * A YEAR, deliberately. This has to be longer than a working artist's release
 * cadence or it punishes the normal rhythm of a career rather than silence:
 * at six months the playtest bot — which releases about every five months —
 * was shedding fans through its whole working life, and the fame ladder came
 * out measurably slower than before erosion existed at all. Twelve months
 * clearly separates "between records" from "gone".
 */
export const AUDIENCE_PATIENCE = 12;
/** Months of silence at which the drift is at full strength. */
const EROSION_RAMP = 36;
/** The most a fan base can shed in one month, before loyalty. */
const MAX_EROSION = 0.045;

/**
 * Fans lost this month to silence. Zero while the artist is still releasing,
 * or inside the audience's patience. Never more than `MAX_EROSION` of the
 * base, and roughly halved for a fiercely loyal following.
 *
 * `monthsSinceRelease` counts from the artist's most recent release;
 * `fanLoyalty` is 0-100.
 */
export function fanErosion(fans: number, monthsSinceRelease: number, fanLoyalty: number): number {
  if (fans <= CAP_FLOOR) return 0;
  const quiet = monthsSinceRelease - AUDIENCE_PATIENCE;
  if (quiet <= 0) return 0;
  const ramp = clamp(quiet / (EROSION_RAMP - AUDIENCE_PATIENCE), 0, 1);
  // A devoted fan base drifts at about half the rate of an indifferent one.
  const loyalty = 1 - clamp(fanLoyalty, 0, 100) / 200;
  return Math.round(fans * MAX_EROSION * ramp * loyalty);
}

/**
 * What a story's money comes to. Prices stay what they are; a windfall can't be
 * more than this artist could really earn from one moment. Their name is the
 * asset, so it grows with the fans.
 */
export function storyMoney(authored: number, fans: number): number {
  if (authored <= 0) return authored;
  return Math.min(authored, 500 + Math.round(fans * 2));
}

/** The authored payoff that counts as the biggest thing that can happen in a month. */
const BIGGEST_STORY = 300_000;

/**
 * What a story is worth to THIS artist. Event text is written with one number
 * ("+15,000 fans"), which is a miracle at 3K fans and nothing at all at 30M.
 * That number now says how BIG the moment is; what it pays is that size of
 * the most this fan base could grow in a month. So a viral clip multiplies an
 * unknown and nudges a superstar, and stories can't outrun the music.
 */
export function storyFans(authored: number, fans: number): number {
  if (!authored) return 0;
  const size = Math.min(1, Math.pow(Math.abs(authored) / BIGGEST_STORY, 0.4));
  const base = Math.max(CAP_FLOOR, fans);
  const paid = Math.max(1, Math.round(base * weeklyGrowthCap(fans) * size));
  return authored > 0 ? paid : -paid;
}
