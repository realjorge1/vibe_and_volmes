import type { Platform } from '../../types/social';

/**
 * In-game platform identities. The underlying `Platform` union is kept
 * (chirper/flashpic/tunetok/vibestream) so nothing downstream churns;
 * this is the *presentation* layer that gives each its own feel —
 * emotionally mirroring Twitter / IG / TikTok-gossip / music streaming.
 *
 * `vibestream` is Vibeify, the streaming app. It is not a feed, so its
 * `vibe` stays 'news': the posts the generators still write for this
 * platform are news copy, and Vibeify carries them as podcast episodes
 * (systems/vibeify/shows.ts).
 */
export interface PlatformIdentity {
  id: Platform;
  /** Display name shown everywhere in the UI. */
  name: string;
  tagline: string;
  color: string;
  /** Engagement verbs, platform-flavored. */
  likeIcon: string;
  repostIcon: string;
  replyIcon: string;
  /** How its feed reads — drives sort + density. */
  vibe: 'timeline' | 'visual' | 'viral' | 'news';
  /** A music app rather than a social feed: no composer, no mentions. */
  streaming?: boolean;
  /**
   * Home-screen app icon, in two versions.
   *
   * `colors` + `mark` are the game's own neutral face: a parody name on a
   * generic layout is one thing, a logo shape or a signature gradient is
   * another. See docs/ship-readiness/lookalike-review.md.
   *
   * `brand` is the look-alike face — the app as it actually appears on a
   * phone's home screen — used when the `brandAppIcons` flag is on (it is,
   * by default: the owner's call on the realism bar). Flip the flag off and
   * every icon falls back to the neutral face above, with nothing else in
   * the game changing.
   */
  icon: {
    colors: readonly [string, string, ...string[]];
    mark: 'quote' | 'photos' | 'note' | 'pulse' | 'wave';
    brand: BrandFace;
  };
}

/**
 * A look-alike app icon: the face gradient, and the brand glyph the icon
 * fonts already ship, drawn on it.
 */
export interface BrandFace {
  /** The face, top-left → bottom-right. */
  colors: readonly [string, string, ...string[]];
  /** `logo-instagram`, or `mci:spotify` for a Material Community glyph. */
  glyph: string;
  /** The glyph's color on the face. */
  tint: string;
  /** How much of the face the glyph covers (default 0.56). */
  scale?: number;
  /**
   * The split-colour trick on a dark face: the glyph drawn twice behind
   * itself, offset up-left and down-right, so it reads as two mis-registered
   * layers under a white one. [up-left, down-right].
   */
  chroma?: readonly [string, string];
  /** The face is dark, so the icon keeps its own soft glow instead of a sheen. */
  dark?: boolean;
}

export const PLATFORMS: Record<Platform, PlatformIdentity> = {
  chirper: {
    id: 'chirper',
    name: 'Chirp',
    tagline: 'where the discourse never sleeps',
    color: '#4DA8FF',
    likeIcon: '♥',
    repostIcon: '↻',
    replyIcon: '💬',
    vibe: 'timeline',
    icon: {
      colors: ['#8CC9FF', '#4DA8FF', '#1E5FB8'],
      mark: 'quote',
      brand: { colors: ['#5FB6F5', '#1D9BF0', '#0B74BC'], glyph: 'logo-twitter', tint: '#FFFFFF', scale: 0.58 },
    },
  },
  flashpic: {
    id: 'flashpic',
    name: 'VibeGram',
    tagline: 'the aesthetic. the lifestyle. the flex.',
    color: '#FF5FA2',
    likeIcon: '❤',
    repostIcon: '↗',
    replyIcon: '🗨',
    vibe: 'visual',
    icon: {
      colors: ['#FF9BC8', '#FF5FA2', '#8B3FD0'],
      mark: 'photos',
      brand: {
        // The warm corner-to-corner run every photo app copied: yellow into
        // orange, through magenta, out to indigo.
        colors: ['#FEDA75', '#FA7E1E', '#D62976', '#962FBF', '#4F5BD5'],
        glyph: 'logo-instagram',
        tint: '#FFFFFF',
        scale: 0.6,
      },
    },
  },
  tunetok: {
    id: 'tunetok',
    name: 'TokTalk',
    tagline: 'if it’s not viral here it didn’t happen',
    color: '#2FE6D2',
    likeIcon: '🤍',
    repostIcon: '⇆',
    replyIcon: '💬',
    vibe: 'viral',
    icon: {
      colors: ['#2A2A33', '#101014', '#050507'],
      mark: 'note',
      brand: {
        colors: ['#1C1C22', '#0B0B0E', '#000000'],
        glyph: 'logo-tiktok',
        tint: '#FFFFFF',
        scale: 0.56,
        chroma: ['#25F4EE', '#FE2C55'],
        dark: true,
      },
    },
  },
  vibestream: {
    id: 'vibestream',
    name: 'Vibeify',
    tagline: 'every song. every number. yours.',
    color: '#A08BFF',
    likeIcon: '♥',
    repostIcon: '↪',
    replyIcon: '➕',
    vibe: 'news',
    streaming: true,
    icon: {
      colors: ['#C7B2FF', '#8B6CFF', '#4B2BA8'],
      mark: 'wave',
      brand: {
        colors: ['#1A1A1A', '#0D0D0D', '#000000'],
        glyph: 'mci:spotify',
        tint: '#1ED760',
        scale: 0.66,
        dark: true,
      },
    },
  },
};

export const PLATFORM_ORDER: Platform[] = [
  'chirper',
  'flashpic',
  'tunetok',
  'vibestream',
];

export function platformOf(id: Platform): PlatformIdentity {
  return PLATFORMS[id];
}
