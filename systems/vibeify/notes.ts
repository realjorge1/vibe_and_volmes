import type { SocialPost } from '../../types/social';
import { newsArticle } from '../social/everyday';
import { celebArticle } from '../social/celebFeed';
import { episodeNotes } from './shows';

/**
 * The article behind a podcast episode. This is the one part of Vibeify's
 * podcast side that has to read the rest of the game, so it is kept out of
 * `shows.ts` and that module stays pure.
 */

/** The full write-up for a post, when the game wrote one. */
export function articleOf(post: SocialPost): string[] | null {
  return newsArticle(post) ?? celebArticle(post);
}

/** What an episode's notes page prints. */
export function notesOf(post: SocialPost): string[] {
  return episodeNotes(post, articleOf(post));
}
