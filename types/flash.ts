/**
 * Flash events: the small, unasked-for things that happen to a person in a
 * month. You trip in the shower. Your phone goes in the toilet. Someone you
 * have never met leaves money in your jacket.
 *
 * They are not decisions — there is nothing to choose. They happen, they move
 * a number or two, and they land as a line in the month's recap. Their job is
 * to make a life feel like it is being lived around the career rather than
 * only inside it, so there are a lot of them and most are small.
 */

export type FlashKind =
  | 'home'
  | 'body'
  | 'money'
  | 'street'
  | 'phone'
  | 'food'
  | 'animals'
  | 'strangers'
  | 'family'
  | 'city'
  | 'studio'
  | 'fame'
  | 'absurd';

/** How it reads. Not every flash moves a number; some are only weather. */
export type FlashTone = 'good' | 'bad' | 'odd';

/** What has to be true of the artist's life for this to be possible at all. */
export type FlashNeed = 'own-place' | 'car' | 'partner' | 'kid' | 'pet' | 'free' | 'released';

export interface FlashStat {
  stat: string;
  delta: number;
}

export interface FlashEvent {
  id: string;
  kind: FlashKind;
  tone: FlashTone;
  /** One line, past tense, as it reads in the recap. */
  text: string;
  /**
   * Dollars, plus or minus. Fixed by default: a cab is a cab whoever you are,
   * and a superstar shrugging off a $40 parking ticket is the joke working.
   */
  money?: number;
  /** Money that should grow with the artist: gifts, tips, claims, damages. */
  scale?: boolean;
  stats?: FlashStat[];
  /** Fans won or lost. Scaled against the fanbase when `scale` is set. */
  fans?: number;
  /** Relative chance against its neighbours. Default 10. */
  weight?: number;
  /** Fame gates, in stars (0–5). */
  minStars?: number;
  maxStars?: number;
  /** A life this needs: a place of your own, a car, someone to come home to. */
  needs?: FlashNeed;
  /** It leaves something behind for the world to pick up later. */
  thread?: string;
}

/** A flash event after the artist's standing has been applied to it. */
export interface FlashOutcome {
  id: string;
  text: string;
  kind: FlashKind;
  tone: FlashTone;
  money: number;
  fans: number;
  stats: FlashStat[];
  thread?: string;
}
