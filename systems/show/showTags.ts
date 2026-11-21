/**
 * Has this artist ever played in front of people? Events about "your shows"
 * wait for this (systems/events/claims.ts). Its own file so the week engine,
 * the activities and the shows can all use it without importing each other.
 */
export const PLAYED_LIVE_TAG = 'played-live';

/** Activities that put the artist in front of an audience. */
export const LIVE_ACTIVITIES: ReadonlySet<string> = new Set(['open-mic', 'busking']);
