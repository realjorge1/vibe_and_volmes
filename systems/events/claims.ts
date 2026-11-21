/**
 * NO EVENT SAYS SOMETHING THAT ISN'T TRUE OF THIS ARTIST.
 *
 * Event text is written for "an artist", so left alone a nobody with one song
 * reads about crowds at their shows, a note from their label and what their
 * team thinks. Each telling of an event is read for what it takes for granted
 * (a song out, having played live, a label, a team) and only told to an artist
 * it is true of. An event whose every telling assumes something missing simply
 * waits. It works the way `canCast` does for people, so new content is covered
 * without anyone remembering to add a trigger.
 *
 * Only the situation itself is read (title and description). Choices and
 * outcomes happen afterwards, so "bring them on stage at your next show" isn't
 * a claim about the past.
 */

export interface StoryFacts {
  hasSong: boolean;
  playedLive: boolean;
  hasLabel: boolean;
  hasTeam: boolean;
}

type Claim = keyof StoryFacts;

const PATTERNS: readonly (readonly [Claim, RegExp])[] = [
  ['hasSong', /\byour (latest |new |last |biggest |old )?(song|single|track|hit)\b|\{song\}|\{hit\}/i],
  [
    'playedLive',
    /\b(your (next |last |first |big )?(show|shows|set|concert|gig|gigs|tour)|every show|at the show|after the show|the tour|on tour|sold[- ]out show|the crowd|crowds? at|on stage|soundcheck|your mic)\b/i,
  ],
  ['hasLabel', /\byour label\b|\bthe label (wants|is|has|just|moved|sent|called|spent|thinks|says)\b|\{label\}/i],
  ['hasTeam', /\byour (team|manager|management|publicist|agent|stylist)\b/i],
];

const cache = new Map<string, readonly Claim[]>();

/** What a piece of text takes for granted. */
export function claimsIn(text: string): readonly Claim[] {
  const hit = cache.get(text);
  if (hit) return hit;
  const found = PATTERNS.filter(([, re]) => re.test(text)).map(([claim]) => claim);
  cache.set(text, found);
  return found;
}

/** Is this telling true of this artist? With no facts to check against, yes. */
export function tellingHolds(
  telling: { title?: string; description: string },
  facts: StoryFacts | undefined
): boolean {
  if (!facts) return true;
  return claimsIn(`${telling.title ?? ''} ${telling.description}`).every((claim) => facts[claim]);
}
