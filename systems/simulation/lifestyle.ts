/**
 * Recurring lifestyle burn for a lifestyle tier: rent, bills, living. The
 * tier follows where the artist lives (data/life/homes.ts). Pure, so the UI
 * and the asset engine can price a home without the weekly tick.
 */
/**
 * Fans at which nobody believes the artist is still doing shifts. A hard
 * ceiling only — in practice the job goes when the music covers the bills,
 * which almost always happens first.
 */
export const SIDE_JOB_ENDS_AT = 400_000;
/** What the side job brings home in a month: rent on a shared flat, and a little over. */
export const SIDE_JOB_PAY = 1_100;
/**
 * What the side job pays this month. Nobody with 300 fans is living on streams
 * (a thousand plays is about $3), so a new artist works: it covers a shared
 * flat and leaves a little over to save.
 *
 * The job goes when the MUSIC CAN CARRY IT, not at a fan milestone. It used
 * to end on fan count alone, which withdrew $1,100 a month at 100k fans while
 * streaming was still bringing in about a hundred — so the artist's balance
 * fell for a year and a half starting the exact month they "made it".
 *
 * The shape now:
 *   - music earning less than the bills → a full month's wage, as before, so
 *     a new artist can still put something aside;
 *   - music between the bills and the bills plus a month's wage → the shifts
 *     come off one dollar at a time, exactly as fast as the music replaces
 *     them, so the artist's take is FLAT across the whole handover;
 *   - past that → the notice goes in.
 * Because the taper band is exactly a month's wage wide, there is no income
 * at which quitting costs the artist money. `quitHandover` proves it.
 *
 * `musicIncome` and `burn` are this month's, already known by the time the
 * economy tick runs (royalties land before it).
 */
export function sideJobPay(fans: number, musicIncome = 0, burn = 0): number {
  if (fans >= SIDE_JOB_ENDS_AT) return 0;
  // Still not paying the bills: work the full month.
  if (musicIncome <= burn) return SIDE_JOB_PAY;
  // Handing over: drop a dollar of shifts for every dollar the music brings.
  const taken = musicIncome - burn;
  return Math.round(Math.max(0, SIDE_JOB_PAY - taken));
}

export function lifestyleBurn(weeklyBurn: number, lifestyleTier: number): number {
  return Math.round(weeklyBurn * (1 + lifestyleTier * 0.6));
}
