import type { IdentitySnapshot } from '../../types/identity';
import type { ActivityCategory } from '../../types/life';
import type { StepProgress, WeeklyChallengeDef, WeeklyStep } from '../../types/weekly';
import { formatFanCount, formatMoney, formatStreams } from '../../utils/statHelpers';

/**
 * The weekly challenges: one runs each real-world week, the same for every
 * player (systems/meta/weeklyChallenge.ts picks it from the clock). Each is
 * three steps, easiest first, and every step counts from the moment the week
 * began for the artist, so it can be finished from any point in a career in
 * a normal week of play. Targets that depend on size (fans, streams, money)
 * scale with the career they started from.
 *
 * Adding one: append it below. The schedule runs every challenge once per
 * pass through the pool, so more challenges means longer before one repeats.
 */

type S = IdentitySnapshot;

const num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

/** Two significant figures, so a target reads like a person set it. */
export function roundGoal(n: number): number {
  if (n < 10) return Math.max(1, Math.round(n));
  const mag = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / mag) * mag;
}

/** How many entries of a capped, week-stamped log are new since the week began. */
export function newSince(now: readonly number[], base: readonly number[], baseWeek: number): number {
  const later = now.filter((w) => w > baseWeek).length;
  const sameNow = now.filter((w) => w === baseWeek).length;
  const sameBase = base.filter((w) => w === baseWeek).length;
  return later + Math.max(0, sameNow - sameBase);
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

// ─── Step builders ────────────────────────────────────────────────────────────

/** A count that goes up from where it stood when the week began. */
function more(label: WeeklyStep['label'], read: (s: S) => number, need: number | ((b: S) => number)): WeeklyStep {
  return {
    label,
    progress: (now, base): StepProgress => ({
      have: Math.max(0, num(read(now)) - num(read(base))),
      need: Math.max(1, typeof need === 'function' ? need(base) : need),
    }),
  };
}

/** Entries in a capped log (shows, posts, charity) since the week began. */
function logged(label: string, weeks: (s: S) => readonly number[], need: number): WeeklyStep {
  return {
    label,
    progress: (now, base) => ({ have: newSince(weeks(now) ?? [], weeks(base) ?? [], base.week), need }),
  };
}

const released = (n: number) => more(n === 1 ? 'Release a song' : `Release ${n} songs`, (s) => s.releases, n);

const collab = (n: number) =>
  more(n === 1 ? 'Release a song with a feature' : `Release ${n} songs with features`, (s) => s.collabs, n);

const video = (n: number) =>
  more(n === 1 ? 'Release a song with a music video' : `Release ${n} songs with music videos`, (s) => s.videos, n);

const promo = (n: number) =>
  more(n === 1 ? 'Release a song with a promo run' : `Release ${n} songs with promo runs`, (s) => s.promoted, n);

const wants = (n: number) => more(n === 1 ? 'Fulfill a want' : `Fulfill ${n} wants`, (s) => s.wantsMet, n);

const era = () => more('Start a new era', (s) => s.eras, 1);

/** Live shows of any kind: gigs, tour stops, festivals. */
function shows(n: number, minScore = 0): WeeklyStep {
  const label =
    minScore > 0
      ? `Score ${minScore}+ on stage${n > 1 ? ` ${n} times` : ''}`
      : n === 1
        ? 'Play a show'
        : `Play ${n} shows`;
  return logged(label, (s) => (s.showLog ?? []).filter((x) => x.score >= minScore).map((x) => x.week), n);
}

const posts = (n: number) =>
  logged(n === 1 ? 'Post on your phone' : `Post ${n} times on your phone`, (s) => s.postWeeks, n);

const gaveBack = (n: number) =>
  logged(n === 1 ? 'Give back once (Life)' : `Give back ${n} times (Life)`, (s) => s.charityWeeks, n);

const ACTIVITY_NAME: Record<ActivityCategory, string> = {
  music: 'Music',
  'mind-body': 'Mind & Body',
  nightlife: 'Nightlife',
  love: 'Love',
  money: 'Money',
  risky: 'Risky',
  beef: 'Beef',
  charity: 'Give back',
  jail: 'Inside',
};

/** Activities from one category of the Life tab. */
function did(category: ActivityCategory, n: number): WeeklyStep {
  const name = ACTIVITY_NAME[category];
  return more(
    `Do ${n === 1 ? 'a' : n} ${name} ${plural(n, 'activity', 'activities')} (Life)`,
    (s) => num(s.activityCounts?.[category]),
    n
  );
}

/** Love activities when single, time with the partner when not (both count). */
const love = (n: number) =>
  more(n === 1 ? 'Make time for love (Life)' : `Make time for love ${n} times (Life)`, (s) => num(s.activityCounts?.love), n);

/** Time with anyone in the artist's life (Life · People). */
const people = (n: number) =>
  more(
    n === 1 ? 'Spend time with someone (Relationships)' : `Spend time with people ${n} times (Relationships)`,
    (s) => num(s.activityCounts?.people),
    n
  );

/** Activities of any kind. */
const anyActivities = (n: number) =>
  more(
    `Do ${n} activities of any kind (Life)`,
    (s) => (Object.keys(ACTIVITY_NAME) as ActivityCategory[]).reduce((a, k) => a + num(s.activityCounts?.[k]), 0),
    n
  );

/** A share of the fans they had, never less than a floor. */
export const fanGoal = (b: S, pct: number, floor: number) => roundGoal(Math.max(floor, num(b.stats?.fans) * pct));

const fansUp = (pct: number, floor: number) =>
  more((b) => `Win ${formatFanCount(fanGoal(b, pct, floor))} new fans`, (s) => num(s.stats?.fans), (b) => fanGoal(b, pct, floor));

const streamGoal = (b: S, pct: number, floor: number) => roundGoal(Math.max(floor, num(b.totalStreams) * pct));

const streamsUp = (pct: number, floor: number) =>
  more((b) => `${formatStreams(streamGoal(b, pct, floor))} new streams`, (s) => s.totalStreams, (b) => streamGoal(b, pct, floor));

/**
 * About what a career earns in a game week at each fame level (from the
 * playtest bot), so money goals mean the same effort at any size.
 */
const WEEKLY_INCOME = [400, 600, 1_200, 3_000, 8_000, 25_000, 70_000, 200_000, 600_000, 1_500_000];
const incomeOf = (b: S) => WEEKLY_INCOME[Math.max(0, Math.min(WEEKLY_INCOME.length - 1, num(b.fameLevel)))];

/** Earn about `weeks` game weeks' worth of typical income. */
export const earnGoal = (b: S, weeks: number) => roundGoal(incomeOf(b) * weeks);

const earn = (weeks: number) =>
  more((b) => `Earn ${formatMoney(earnGoal(b, weeks))}`, (s) => s.lifetimeEarnings, (b) => earnGoal(b, weeks));

/** Grow the bank balance (what's left after spending). */
const savings = (weeks: number) =>
  more((b) => `Grow your savings by ${formatMoney(earnGoal(b, weeks))}`, (s) => s.money, (b) => earnGoal(b, weeks));

/** A release the critics loved; a newcomer's bar is lower, their craft is still growing. */
function critics(min: number): WeeklyStep {
  const bar = (b: S) => (num(b.fameLevel) <= 2 ? min - 10 : min);
  return {
    label: (b) => `Release a song the critics score ${bar(b)}+`,
    progress: (now, base) => ({
      have: now.releases > base.releases && num(now.lastCritics) >= bar(base) ? 1 : 0,
      need: 1,
    }),
  };
}

/** Below this fame a song rarely reaches the Hot 100, so the step asks for fans instead. */
export const CHART_FAME = 3;

function chartOrFans(pct: number, floor: number): WeeklyStep {
  const fans = fansUp(pct, floor);
  return {
    label: (b) => (num(b.fameLevel) >= CHART_FAME ? 'Get a new song on the Hot 100' : (fans.label as (b: S) => string)(b)),
    progress: (now, b) =>
      num(b.fameLevel) >= CHART_FAME ? { have: Math.max(0, num(now.charted) - num(b.charted)), need: 1 } : fans.progress(now, b),
  };
}

// ─── The pool ─────────────────────────────────────────────────────────────────

export const WEEKLY_CHALLENGES: WeeklyChallengeDef[] = [
  // Music
  { id: 'studio-rat', title: 'Studio Rat', blurb: 'Live in the booth this week.', icon: 'disc', color: '#8B6CFF', theme: 'music', steps: [released(1), released(2), released(3)] },
  { id: 'pen-game', title: 'Pen Game', blurb: 'Sharpen the craft, then prove it.', icon: 'create', color: '#A08BFF', theme: 'music', steps: [did('music', 2), released(1), did('music', 4)] },
  { id: 'collab-season', title: 'Collab Season', blurb: 'Two names on the cover sell twice.', icon: 'people', color: '#FF4FA3', theme: 'music', steps: [collab(1), fansUp(0.08, 120), collab(2)] },
  { id: 'video-star', title: 'Video Star', blurb: 'Give the song something to watch.', icon: 'videocam', color: '#FF7EBD', theme: 'music', steps: [video(1), promo(1), fansUp(0.08, 120)] },
  { id: 'stream-machine', title: 'Stream Machine', blurb: 'Make the numbers move.', icon: 'pulse', color: '#36D6FF', theme: 'music', steps: [released(1), streamsUp(0.15, 5_000), streamsUp(0.35, 15_000)] },
  { id: 'hot-streak', title: 'Hot Streak', blurb: 'One song is a moment. Keep them coming.', icon: 'flame', color: '#FF8A3D', theme: 'music', steps: [released(1), released(2), chartOrFans(0.15, 250)] },
  { id: 'critics-pick', title: "Critics' Pick", blurb: 'Make the reviewers pay attention.', icon: 'ribbon', color: '#FFCE5C', theme: 'music', steps: [released(1), critics(70), fansUp(0.08, 120)] },
  { id: 'hype-machine', title: 'Hype Machine', blurb: 'Nothing drops quietly anymore.', icon: 'megaphone', color: '#FFB347', theme: 'music', steps: [promo(1), posts(2), fansUp(0.1, 150)] },
  { id: 'catalog-kid', title: 'Catalog Kid', blurb: 'Old songs, new ears.', icon: 'albums', color: '#5CF2E0', theme: 'music', steps: [streamsUp(0.1, 3_000), released(1), streamsUp(0.25, 10_000)] },
  { id: 'back-to-back', title: 'Back to Back', blurb: 'Two releases, no breathing room.', icon: 'repeat', color: '#8B6CFF', theme: 'music', steps: [released(2), fansUp(0.1, 150), streamsUp(0.2, 8_000)] },
  { id: 'hit-factory', title: 'Hit Factory', blurb: 'Quantity has a quality all its own.', icon: 'stats-chart', color: '#8B6CFF', theme: 'music', steps: [released(2), streamsUp(0.25, 10_000), chartOrFans(0.12, 200)] },
  { id: 'all-in', title: 'All In', blurb: 'Bet on yourself.', icon: 'diamond', color: '#8B6CFF', theme: 'music', steps: [promo(1), video(1), fansUp(0.12, 200)] },
  { id: 'feature-fever', title: 'Feature Fever', blurb: 'Everybody wants a verse.', icon: 'git-merge', color: '#FF4FA3', theme: 'music', steps: [collab(1), posts(1), streamsUp(0.15, 5_000)] },

  // Live
  { id: 'road-dog', title: 'Road Dog', blurb: 'Every stage counts.', icon: 'bus', color: '#FF8A3D', theme: 'live', steps: [shows(1), shows(2), shows(3)] },
  { id: 'crowd-pleaser', title: 'Crowd Pleaser', blurb: 'Leave them chanting your name.', icon: 'mic', color: '#FF4FA3', theme: 'live', steps: [shows(1), shows(1, 70), shows(1, 85)] },
  { id: 'open-mic-night', title: 'Open Mic Night', blurb: 'Start small, play loud.', icon: 'musical-note', color: '#3BE8A6', theme: 'live', steps: [did('music', 1), shows(1), fansUp(0.06, 100)] },
  { id: 'encore', title: 'Encore', blurb: 'One good night deserves another.', icon: 'flash', color: '#FFCE5C', theme: 'live', steps: [shows(2), shows(1, 80), posts(1)] },
  { id: 'weekend-warrior', title: 'Weekend Warrior', blurb: 'Go out, then go on.', icon: 'moon', color: '#A08BFF', theme: 'live', steps: [did('nightlife', 1), shows(1), fansUp(0.06, 100)] },
  { id: 'studio-to-stage', title: 'Studio to Stage', blurb: 'Write it Monday, play it Friday.', icon: 'mic-circle', color: '#36D6FF', theme: 'live', steps: [released(1), shows(1, 70), posts(1)] },
  { id: 'main-stage-energy', title: 'Main Stage Energy', blurb: 'Own the room.', icon: 'sunny', color: '#FFB347', theme: 'live', steps: [released(1), shows(1, 75), fansUp(0.08, 120)] },
  { id: 'headliner-mindset', title: 'Headliner Mindset', blurb: "Play like it's a stadium.", icon: 'podium', color: '#FFCE5C', theme: 'live', steps: [shows(2), shows(1, 80), fansUp(0.1, 150)] },
  { id: 'tour-diary', title: 'Tour Diary', blurb: 'Post from every stop.', icon: 'paper-plane', color: '#FFB347', theme: 'live', steps: [shows(1), posts(2), shows(3)] },

  // Life
  { id: 'self-care', title: 'Self-Care Week', blurb: 'Rest is part of the work.', icon: 'leaf', color: '#7CF5C8', theme: 'life', steps: [did('mind-body', 1), did('mind-body', 3), wants(1)] },
  { id: 'night-owl', title: 'Night Owl', blurb: 'The city is open late.', icon: 'moon', color: '#A08BFF', theme: 'life', steps: [did('nightlife', 1), did('nightlife', 3), fansUp(0.05, 80)] },
  { id: 'hustler', title: 'Hustler', blurb: "Money doesn't sleep.", icon: 'cash', color: '#3BE8A6', theme: 'money', steps: [did('money', 1), earn(4), did('money', 3)] },
  { id: 'give-back', title: 'Give Back', blurb: 'Use the platform for something.', icon: 'heart-circle', color: '#FF7EBD', theme: 'life', steps: [gaveBack(1), gaveBack(2), fansUp(0.05, 80)] },
  { id: 'glow-up', title: 'Glow Up', blurb: 'New week, new you.', icon: 'barbell', color: '#36D6FF', theme: 'life', steps: [did('mind-body', 2), posts(2), fansUp(0.06, 100)] },
  { id: 'balance', title: 'Balance', blurb: 'A little of everything.', icon: 'infinite', color: '#5CF2E0', theme: 'life', steps: [did('music', 1), did('mind-body', 1), love(1)] },
  { id: 'lover-era', title: 'Lover Era', blurb: 'Put your heart on the line.', icon: 'heart', color: '#FF4FA3', theme: 'people', steps: [love(1), love(2), released(1)] },
  { id: 'live-a-little', title: 'Live a Little', blurb: 'Say yes to everything.', icon: 'dice', color: '#FF5470', theme: 'life', steps: [did('risky', 1), did('nightlife', 1), fansUp(0.06, 100)] },
  { id: 'the-grind', title: 'The Grind', blurb: 'No days off.', icon: 'hammer', color: '#FFB347', theme: 'life', steps: [anyActivities(3), anyActivities(6), released(1)] },
  { id: 'fresh-start', title: 'Fresh Start', blurb: 'Clear your head, then make something.', icon: 'flower', color: '#7CF5C8', theme: 'life', steps: [did('mind-body', 2), wants(1), released(1)] },
  { id: 'side-quest', title: 'Side Quest', blurb: 'Do something nobody asked for.', icon: 'compass', color: '#5CF2E0', theme: 'life', steps: [did('money', 1), did('nightlife', 1), did('mind-body', 1)] },
  { id: 'night-and-day', title: 'Night & Day', blurb: 'Party at night, work by day.', icon: 'contrast', color: '#A08BFF', theme: 'life', steps: [did('nightlife', 2), did('mind-body', 2), released(1)] },

  // People and identity
  { id: 'want-it-all', title: 'Want It All', blurb: 'Chase what you want.', icon: 'sparkles', color: '#FFCE5C', theme: 'identity', steps: [wants(1), wants(2), wants(3)] },
  { id: 'reinvention', title: 'Reinvention', blurb: 'A new look, a new sound.', icon: 'color-palette', color: '#FF7EBD', theme: 'identity', steps: [era(), released(1), fansUp(0.1, 150)] },
  { id: 'good-vibes', title: 'Good Vibes Only', blurb: 'Kindness is a flex.', icon: 'happy', color: '#7CF5C8', theme: 'identity', steps: [gaveBack(1), did('mind-body', 1), wants(1)] },
  { id: 'heart-on-sleeve', title: 'Heart on Sleeve', blurb: 'Write what you lived.', icon: 'heart-half', color: '#FF7EBD', theme: 'people', steps: [love(1), released(1), posts(1)] },
  { id: 'people-person', title: 'People Person', blurb: 'Your circle is your career.', icon: 'chatbubble-ellipses', color: '#FF4FA3', theme: 'people', steps: [did('nightlife', 1), people(2), posts(2)] },
  { id: 'family-time', title: 'Family Time', blurb: 'The people who knew you before the music.', icon: 'home', color: '#7CF5C8', theme: 'people', steps: [people(1), people(3), wants(1)] },
  { id: 'new-chapter', title: 'New Chapter', blurb: 'Turn the page in public.', icon: 'book', color: '#A08BFF', theme: 'identity', steps: [era(), posts(2), wants(1)] },

  // Social
  { id: 'extremely-online', title: 'Extremely Online', blurb: 'Feed the timeline.', icon: 'chatbubbles', color: '#36D6FF', theme: 'social', steps: [posts(1), posts(3), posts(5)] },
  { id: 'feed-the-fans', title: 'Feed the Fans', blurb: 'They want to hear from you.', icon: 'camera', color: '#FF4FA3', theme: 'social', steps: [posts(2), released(1), fansUp(0.08, 120)] },
  { id: 'behind-the-scenes', title: 'Behind the Scenes', blurb: 'Let them in.', icon: 'aperture', color: '#A08BFF', theme: 'social', steps: [posts(1), did('music', 1), posts(3)] },
  { id: 'fan-service', title: 'Fan Service', blurb: 'Show up for the people who show up.', icon: 'people-circle', color: '#3BE8A6', theme: 'social', steps: [shows(1), posts(2), fansUp(0.08, 120)] },
  { id: 'viral-hunt', title: 'Viral Hunt', blurb: 'Throw it all at the wall.', icon: 'trending-up', color: '#FF8A3D', theme: 'social', steps: [posts(3), released(1), streamsUp(0.2, 8_000)] },
  { id: 'main-character', title: 'Main Character', blurb: 'Everyone is watching. Give them something.', icon: 'eye', color: '#FF5470', theme: 'social', steps: [did('nightlife', 1), posts(2), fansUp(0.1, 150)] },

  // Money
  { id: 'bag-secured', title: 'Bag Secured', blurb: 'Get paid.', icon: 'cash', color: '#3BE8A6', theme: 'money', steps: [earn(3), earn(8), earn(15)] },
  { id: 'merch-table', title: 'Merch Table', blurb: 'Sell the shirt, sell the dream.', icon: 'shirt', color: '#FFCE5C', theme: 'money', steps: [did('money', 1), shows(1), earn(6)] },
  { id: 'rainy-day', title: 'Rainy Day', blurb: 'Put something away.', icon: 'wallet', color: '#5CF2E0', theme: 'money', steps: [did('money', 1), savings(2), savings(5)] },
  { id: 'big-week', title: 'Big Week', blurb: 'Everything at once.', icon: 'rocket', color: '#FF4FA3', theme: 'mixed', steps: [shows(1), earn(5), fansUp(0.1, 150)] },
  { id: 'business-mind', title: 'Business Mind', blurb: 'Think like a label.', icon: 'briefcase', color: '#5CF2E0', theme: 'money', steps: [did('money', 2), promo(1), earn(8)] },

  // Mixed
  { id: 'triple-threat', title: 'Triple Threat', blurb: 'Studio, stage, screen.', icon: 'star', color: '#FFCE5C', theme: 'mixed', steps: [released(1), shows(1), posts(1)] },
  { id: 'grind-season', title: 'Grind Season', blurb: 'Heads down, volume up.', icon: 'construct', color: '#FF8A3D', theme: 'mixed', steps: [did('music', 2), released(1), shows(1)] },
  { id: 'local-legend', title: 'Local Legend', blurb: 'Make the hometown proud.', icon: 'home', color: '#3BE8A6', theme: 'mixed', steps: [did('music', 2), shows(1), fansUp(0.08, 120)] },
  { id: 'for-the-culture', title: 'For the Culture', blurb: 'Give something back to the scene.', icon: 'globe', color: '#36D6FF', theme: 'mixed', steps: [gaveBack(1), released(1), posts(1)] },
  { id: 'overachiever', title: 'Overachiever', blurb: 'Why pick one?', icon: 'trophy', color: '#FFCE5C', theme: 'mixed', steps: [released(2), shows(2), wants(2)] },
  { id: 'on-the-rise', title: 'On the Rise', blurb: "Everybody's talking.", icon: 'arrow-up-circle', color: '#36D6FF', theme: 'mixed', steps: [fansUp(0.05, 100), fansUp(0.15, 250), fansUp(0.3, 500)] },
  { id: 'full-send', title: 'Full Send', blurb: 'No half measures this week.', icon: 'thunderstorm', color: '#FF5470', theme: 'mixed', steps: [released(1), shows(1, 75), fansUp(0.15, 250)] },
];

const BY_ID = new Map(WEEKLY_CHALLENGES.map((c) => [c.id, c]));

export function getWeeklyChallenge(id: string): WeeklyChallengeDef | undefined {
  return BY_ID.get(id);
}
