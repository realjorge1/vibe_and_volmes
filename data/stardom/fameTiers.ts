/**
 * What each new fame tier feels like the week it arrives: the Deck line, the
 * ceremony's sentence, and (from Emerging up) the headline the internet runs.
 * Indexed by FAME_LEVELS level (constants/gameConfig). Tokens: {playerName}.
 */
export interface FameTierBeat {
  level: number;
  /** The Deck line and the ceremony's sentence. */
  line: string;
  /** A moment the internet talks about; none for the quiet early tiers. */
  headline?: string;
  hashtag?: string;
}

export const FAME_TIER_BEATS: readonly FameTierBeat[] = [
  { level: 0, line: 'Nobody knows your name yet. That part is up to you.' },
  {
    level: 1,
    line: 'A few people at the open mic know your name now. Not most of them. Some.',
  },
  {
    level: 2,
    line: 'A stranger sang your hook back to you at a party and didn’t know it was you.',
  },
  {
    level: 3,
    line: 'The underground knows you. Your name is on flyers you didn’t make.',
  },
  {
    level: 4,
    line: 'The blogs started calling you one to watch. Your mom printed one of them out.',
    headline: '{playerName} is the name everybody in music is whispering about',
    hashtag: 'OneToWatch',
  },
  {
    level: 5,
    line: 'Rising Star. Labels call back the same day now, and your phone never stops.',
    headline: '{playerName} is having the kind of year people write about later',
    hashtag: '{playerName}Rising',
  },
  {
    level: 6,
    line: 'Your song played in a grocery store and somebody in the next aisle sang along. You’re mainstream.',
    headline: '{playerName} has officially crossed over',
    hashtag: '{playerName}Everywhere',
  },
  {
    level: 7,
    line: 'Famous. You can’t walk a block without a phone pointed at you.',
    headline: 'You can’t escape {playerName} right now, and nobody is trying to',
    hashtag: '{playerName}',
  },
  {
    level: 8,
    line: 'Superstar. Stadiums sell out before the dates are announced.',
    headline: '{playerName} is the biggest star on the planet this year',
    hashtag: '{playerName}Era',
  },
  {
    level: 9,
    line: 'Legend. Your name is shorthand for a whole era now, and it will be after you.',
    headline: '{playerName} is a legend, and the industry is saying it out loud',
    hashtag: 'Legend{playerName}',
  },
];

export function fameTierBeat(level: number): FameTierBeat {
  return FAME_TIER_BEATS[Math.max(0, Math.min(FAME_TIER_BEATS.length - 1, level))];
}
