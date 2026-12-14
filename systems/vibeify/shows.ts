import type { SocialPost } from '../../types/social';

/**
 * VIBEIFY PODCASTS.
 *
 * Music news did not disappear when the news app became a streaming app — it
 * moved to where a streaming app actually keeps talk: shows and episodes.
 * Every write-up the game already publishes for this platform (a moment going
 * off, another artist's week, a real headline when that lane is on) becomes an
 * episode of the outlet's own show, so nothing the drama and world engines
 * produce is orphaned.
 *
 * Pure: posts in, shows out, no stores and no assets. The article text behind
 * an episode is resolved by `systems/vibeify/notes.ts`, which is the part that
 * has to read the rest of the game.
 */

/** A show's own hash, so this module stays free of the photo pack. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface VibeifyEpisode {
  id: string;
  title: string;
  /** The write-up behind it. */
  post: SocialPost;
  minutes: number;
}

export interface VibeifyShow {
  id: string;
  name: string;
  blurb: string;
  episodes: VibeifyEpisode[];
}

/** A talk show runs 8 to 34 minutes. Stable per episode. */
function minutesOf(post: SocialPost): number {
  return 8 + (hash(`${post.id}:mins`) % 27);
}

/** The headline, in a show's voice rather than a feed's. */
export function episodeTitle(post: SocialPost): string {
  return post.content
    .replace(/^BREAKING:\s*/i, '')
    .replace(/\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]+\s*$/u, '')
    .trim();
}

/**
 * The show notes: the full write-up when the game has one for this post,
 * otherwise the post itself, which is already a paragraph of news.
 */
export function episodeNotes(post: SocialPost, article: readonly string[] | null = null): string[] {
  if (article && article.length > 0) return [...article];
  return [post.content];
}

export function episodeOf(post: SocialPost): VibeifyEpisode {
  return { id: post.id, title: episodeTitle(post), post, minutes: minutesOf(post) };
}

/** What each outlet calls its show. Anything else gets "<name> Daily". */
const SHOW_NAMES: Record<string, string> = {
  'news-1': 'Rap Daily: The Rundown',
  'news-2': 'Pop Wire Weekly',
  'news-3': 'Music Now',
  'ev-ledger': 'The Ledger Briefing',
  'ev-metrowire': 'Metro Wire Hourly',
  'ev-sportsdesk': 'Sports Desk Live',
  'ev-techpulse': 'Tech Pulse',
  'ev-screenreport': 'Screen Report',
  'ev-weathernow': 'Weather Now',
};

const SHOW_BLURBS: Record<string, string> = {
  'news-1': 'Everything that happened in rap this month, in under half an hour.',
  'news-2': 'Pop, charts and the month in stars.',
  'news-3': 'The music business, explained.',
};

export function showNameOf(accountId: string, username: string): string {
  return SHOW_NAMES[accountId] ?? `${username} Daily`;
}

/**
 * Group this platform's write-ups into shows, the busiest first. One show per
 * outlet, newest episode on top.
 */
export function showsFrom(posts: readonly SocialPost[]): VibeifyShow[] {
  const byOutlet = new Map<string, { name: string; blurb: string; episodes: VibeifyEpisode[] }>();
  for (const post of posts) {
    const id = post.account.id;
    let show = byOutlet.get(id);
    if (!show) {
      show = {
        name: showNameOf(id, post.account.username),
        blurb: SHOW_BLURBS[id] ?? `${post.account.username}, on the story as it breaks.`,
        episodes: [],
      };
      byOutlet.set(id, show);
    }
    if (show.episodes.some((e) => e.id === post.id)) continue;
    show.episodes.push(episodeOf(post));
  }
  return [...byOutlet.entries()]
    .map(([id, show]) => ({ id, ...show }))
    .filter((s) => s.episodes.length > 0)
    .sort((a, b) => b.episodes.length - a.episodes.length);
}

/** Every episode across every show, newest first — the "Latest episodes" shelf. */
export function latestEpisodes(
  shows: readonly VibeifyShow[],
  n = 10
): { show: VibeifyShow; episode: VibeifyEpisode }[] {
  return shows
    .flatMap((show) => show.episodes.map((episode) => ({ show, episode })))
    .sort((a, b) => b.episode.post.week - a.episode.post.week)
    .slice(0, n);
}
