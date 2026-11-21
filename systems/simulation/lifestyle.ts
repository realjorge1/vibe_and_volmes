/**
 * Recurring lifestyle burn for a lifestyle tier: rent, bills, living. The
 * tier follows where the artist lives (data/life/homes.ts). Pure, so the UI
 * and the asset engine can price a home without the weekly tick.
 */
/** Fans at which the music pays the rent and the side job goes. */
export const SIDE_JOB_ENDS_AT = 100_000;
/** What the side job brings home in a month: rent on a shared flat, and a little over. */
export const SIDE_JOB_PAY = 1_100;
/** The song-free month's take-home fades over this share of the way to quitting. */
const SIDE_JOB_FULL_UNTIL = 20_000;

/**
 * What the side job pays this month. Nobody with 300 fans is living on streams
 * (a thousand plays is about $3), so a new artist works: it covers a shared flat
 * and leaves a little over to save. As the fans come, the shifts go, until the
 * music has to carry it alone.
 */
export function sideJobPay(fans: number): number {
  if (fans >= SIDE_JOB_ENDS_AT) return 0;
  if (fans <= SIDE_JOB_FULL_UNTIL) return SIDE_JOB_PAY;
  return Math.round(SIDE_JOB_PAY * (1 - (fans - SIDE_JOB_FULL_UNTIL) / (SIDE_JOB_ENDS_AT - SIDE_JOB_FULL_UNTIL)));
}

export function lifestyleBurn(weeklyBurn: number, lifestyleTier: number): number {
  return Math.round(weeklyBurn * (1 + lifestyleTier * 0.6));
}
