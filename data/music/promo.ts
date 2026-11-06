import type { PromoChannelId, VideoTierId } from '../../types/audio';
import type { MomentSpec } from '../../types/drama';
import type { PlayerStats } from '../../types/player';

/**
 * PROMO: where a release gets pushed, and what each push is good for.
 *
 * Every channel trades money for a different shape of success (a big first
 * week, a long run, a chance to catch fire, the critics, the fans' trust),
 * and some carry a real risk. Costs grow with fame, because so does the
 * room. A release books up to MAX_PROMO channels and one music video.
 */

export interface PromoEffect {
  /** First-week audience multiplier. */
  streamsMult?: number;
  /** Social buzz at release, 0..100 points. */
  buzz?: number;
  /** Playlist support at release, 0..100 points. */
  playlist?: number;
  /** A marketing push that fades week by week, 0..100. */
  marketing?: number;
  /** Added to the song's weekly fade once it peaks (it lasts longer). */
  longevity?: number;
  /** Added chance the song catches fire while it builds. */
  breakout?: number;
  /** Points with the critics. */
  critics?: number;
  /** Stat changes for the artist. */
  stats?: Partial<Record<keyof PlayerStats, number>>;
}

export interface PromoRisk {
  /** Base chance it goes wrong. */
  chance: number;
  /** The worse this stat (0..100), the likelier it goes wrong: adds (60 - stat) / 100. */
  stat?: keyof PlayerStats;
  moment: MomentSpec;
  stats?: Partial<Record<keyof PlayerStats, number>>;
  /** The Deck line when it goes wrong. */
  line: string;
}

export interface PromoChannel {
  id: PromoChannelId;
  label: string;
  icon: string;
  color: string;
  /** What it's good for, in a few words. */
  blurb: string;
  /** Lowest fame level (constants/gameConfig FAME_LEVELS) that gets booked. */
  minFame: number;
  /** Base cost, plus this much per fan, capped. */
  cost: { base: number; perFan: number; cap: number };
  effect: PromoEffect;
  risk?: PromoRisk;
  /** A moment when it lands big (late night, a cover). */
  triumph?: MomentSpec;
}

/** Most promo channels one release can book. */
export const MAX_PROMO = 3;

export const PROMO_CHANNELS: readonly PromoChannel[] = [
  {
    id: 'playlist-pitch',
    label: 'Playlist pitch',
    icon: 'list',
    color: '#3BE8A6',
    blurb: 'Steady plays from editorial playlists.',
    minFame: 0,
    cost: { base: 300, perFan: 0.002, cap: 40_000 },
    effect: { playlist: 35, marketing: 15, longevity: 0.03 },
  },
  {
    id: 'toktalk-push',
    label: 'TokTalk push',
    icon: 'musical-notes',
    color: '#FF4FA3',
    blurb: 'Seed a sound. Might catch fire, might become a joke.',
    minFame: 0,
    cost: { base: 500, perFan: 0.003, cap: 60_000 },
    effect: { buzz: 30, breakout: 0.08, streamsMult: 1.05 },
    risk: {
      chance: 0.18,
      moment: {
        kind: 'meme',
        headline: 'The {playerName} challenge is trending, just not the way they paid for',
        topic: 'the cringe challenge',
        heat: 45,
        valence: -25,
        hashtag: '{playerName}Challenge',
        tags: ['promo'],
      },
      stats: { reputation: -2 },
      line: 'The TokTalk challenge you paid for turned into a joke about you. People are still using the sound, though.',
    },
  },
  {
    id: 'podcast-circuit',
    label: 'Podcast circuit',
    icon: 'mic',
    color: '#A08BFF',
    blurb: 'Long talks. Real fans, a little more respect.',
    minFame: 2,
    cost: { base: 800, perFan: 0.002, cap: 30_000 },
    effect: { buzz: 10, critics: 3, stats: { authenticity: 2, fanLoyalty: 2 } },
    risk: {
      chance: 0.12,
      moment: {
        kind: 'scandal',
        headline: 'A two-hour podcast, and the clip going around is the worst ten seconds of it',
        topic: 'the podcast clip',
        heat: 40,
        valence: -35,
        hashtag: '{playerName}Podcast',
        tags: ['promo'],
      },
      stats: { reputation: -3 },
      line: 'Three hours of good conversation, and the internet found the ten seconds you’d like back.',
    },
  },
  {
    id: 'radio-tour',
    label: 'Radio tour',
    icon: 'radio',
    color: '#FFB347',
    blurb: 'City by city. The song lasts longer.',
    minFame: 3,
    cost: { base: 2_500, perFan: 0.008, cap: 250_000 },
    effect: { playlist: 15, longevity: 0.08, streamsMult: 1.06, stats: { industryRespect: 1 } },
  },
  {
    id: 'late-night',
    label: 'Late-night TV',
    icon: 'tv',
    color: '#36D6FF',
    blurb: 'One live performance, millions watching. No retakes.',
    minFame: 5,
    cost: { base: 15_000, perFan: 0.01, cap: 400_000 },
    effect: { buzz: 35, marketing: 20, streamsMult: 1.15 },
    risk: {
      chance: 0.06,
      stat: 'vocalSkill',
      moment: {
        kind: 'ugly',
        headline: '{playerName}’s late-night performance went sideways, and it’s everywhere',
        topic: 'the late-night performance',
        heat: 55,
        valence: -40,
        hashtag: '{playerName}Live',
        tags: ['promo'],
      },
      stats: { reputation: -3, mentalHealth: -3 },
      line: 'The late-night performance went sideways on live TV. The clip has more views than the song.',
    },
    triumph: {
      kind: 'best',
      headline: '{playerName} owned late night, and the clip is already everywhere',
      topic: 'the late-night performance',
      heat: 55,
      valence: 70,
      hashtag: '{playerName}Live',
      tags: ['promo'],
    },
  },
  {
    id: 'magazine-cover',
    label: 'Magazine cover',
    icon: 'book',
    color: '#FFCE5C',
    blurb: 'A cover story. Prestige, and a photo everyone sees.',
    minFame: 6,
    cost: { base: 25_000, perFan: 0.006, cap: 300_000 },
    effect: { buzz: 25, streamsMult: 1.06, critics: 2, stats: { reputation: 2, charisma: 1 } },
    risk: {
      chance: 0.1,
      moment: {
        kind: 'meme',
        headline: 'The {playerName} cover photo has become the internet’s new favorite template',
        topic: 'the cover photo',
        heat: 45,
        valence: -15,
        hashtag: '{playerName}Cover',
        tags: ['promo'],
      },
      stats: { reputation: -1 },
      line: 'The cover came out, and so did a thousand memes of the photo. You’re a template now.',
    },
    triumph: {
      kind: 'best',
      headline: '{playerName}’s cover story is the one everybody is quoting this week',
      topic: 'the cover story',
      heat: 45,
      valence: 60,
      hashtag: '{playerName}Cover',
      tags: ['promo'],
    },
  },
];

export interface VideoTier {
  id: VideoTierId;
  label: string;
  blurb: string;
  minFame: number;
  cost: { base: number; perFan: number; cap: number };
  effect: PromoEffect;
  risk?: PromoRisk;
  /** The premiere, when the video is big enough to be news. */
  premiere?: MomentSpec;
}

export const VIDEO_TIERS: readonly VideoTier[] = [
  {
    id: 'visualizer',
    label: 'Visualizer',
    blurb: 'A looping clip for the streaming page.',
    minFame: 0,
    cost: { base: 300, perFan: 0, cap: 300 },
    effect: { buzz: 5, longevity: 0.02 },
  },
  {
    id: 'indie-video',
    label: 'Music video',
    blurb: 'A real shoot, a real director, a few locations.',
    minFame: 2,
    cost: { base: 8_000, perFan: 0.01, cap: 150_000 },
    effect: { buzz: 15, breakout: 0.05, longevity: 0.04, streamsMult: 1.06 },
  },
  {
    id: 'big-budget',
    label: 'Big-budget video',
    blurb: 'Sets, stunts, a premiere. Everybody watches the first day.',
    minFame: 5,
    cost: { base: 120_000, perFan: 0.02, cap: 1_500_000 },
    effect: { buzz: 30, breakout: 0.05, longevity: 0.06, streamsMult: 1.15 },
    risk: {
      chance: 0.1,
      moment: {
        kind: 'scandal',
        headline: '{playerName}’s new video is being called tone-deaf, and the director isn’t answering calls',
        topic: 'the video',
        heat: 50,
        valence: -40,
        hashtag: '{playerName}Video',
        tags: ['promo'],
      },
      stats: { reputation: -3 },
      line: 'The video premiered and the concept got torn apart. Everyone watched it, at least.',
    },
    premiere: {
      kind: 'best',
      headline: '{playerName} premiered the video of the year, and nobody is talking about anything else',
      topic: 'the video premiere',
      heat: 55,
      valence: 65,
      hashtag: '{playerName}Video',
      tags: ['promo'],
    },
  },
];

export function getPromoChannel(id: string): PromoChannel | undefined {
  return PROMO_CHANNELS.find((c) => c.id === id);
}

export function getVideoTier(id: string | null | undefined): VideoTier | undefined {
  return id ? VIDEO_TIERS.find((v) => v.id === id) : undefined;
}
