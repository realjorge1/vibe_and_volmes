/**
 * "Console" design tokens: the single source of truth for the look.
 *
 * A calm deep-navy canvas (a console home screen, not a nightclub), neutral
 * glass surfaces that let one accent per screen carry the color, and the
 * brand accents (violet, pink, cyan, gold) used sparingly. Depth comes from
 * shadows and key art, never from glows.
 */
export const COLORS = {
  // Canvas: deep navy, lit softly from the top by AmbientBackground.
  bg: '#060A14',
  bgDeep: '#03060D',
  // Surfaces are neutral glass, so the screen's accent does the talking.
  surface: 'rgba(255,255,255,0.045)',
  surface2: 'rgba(255,255,255,0.075)',
  surface3: 'rgba(255,255,255,0.11)',
  // Opaque surface for anything that floats over content (toasts, sheets).
  surfaceSolid: '#0E1527',
  border: 'rgba(255,255,255,0.07)',
  borderLight: 'rgba(255,255,255,0.14)',

  // Brand.
  primary: '#8B6CFF',
  primaryPressed: '#6E4DF5',
  secondary: '#FF4FA3',
  accent: '#36D6FF',
  warning: '#FFB347',
  gold: '#FFCE5C',

  // Sentiment.
  positive: '#3BE8A6',
  negative: '#FF5470',
  neutral: '#8792AD',

  // Text ramp: white, cool gray, faint.
  text: '#FFFFFF',
  textSecondary: '#A9B3C9',
  textMuted: '#6A7591',
  textDisabled: '#2F374B',

  // Platform colors.
  chirper: '#4DA8FF',
  flashpic: '#FF5FA2',
  tunetok: '#2FE6D2',
  vibestream: '#A08BFF',

  // Overlays / scrims for modals.
  overlay: 'rgba(3,6,13,0.9)',
  scrim: 'rgba(3,6,13,0.66)',

  // Additive tints (hairlines / pressed states / glass highlights).
  glass: 'rgba(255,255,255,0.05)',
  glassStrong: 'rgba(255,255,255,0.09)',
  hairline: 'rgba(255,255,255,0.07)',
} as const;

type Stops = readonly [string, string, ...string[]];

/** Gradient stops, top-left → bottom-right unless a component says otherwise. */
export const GRADIENTS = {
  brand: ['#FF4FA3', '#8B6CFF', '#36D6FF'],
  primary: ['#A68CFF', '#6A45F5'],
  violet: ['#B79CFF', '#7B5CFF'],
  pink: ['#FF7EBD', '#E8367F'],
  gold: ['#FFE48F', '#FFAE3B'],
  teal: ['#5CF2E0', '#2AA8F0'],
  fire: ['#FFB347', '#FF5470'],
  mint: ['#7CF5C8', '#1FC98A'],
  danger: ['#FF7A8C', '#E3355A'],
  dark: ['#121A2E', '#080D1A'],
  card: ['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.03)'],
  cardSolid: ['#141D33', '#0C1324'],
  sheen: ['rgba(255,255,255,0.14)', 'rgba(255,255,255,0)'],
} as const satisfies Record<string, Stops>;

/**
 * The game layer: what makes a control feel like a console/mobile game
 * control instead of an app control. Chunky keys sit on a darker "lip"
 * (their extruded bottom edge) and sink into it when pressed; HUD capsules
 * are recessed into the frame; focus is a hard white frame (a PS5 tile
 * taking focus), never a glow.
 */
export const GAME = {
  /** Height of a chunky key's extruded bottom edge. */
  lip: 3,
  /** Focus / selection frame. */
  focus: '#FFFFFF',
  /** Recessed wells (HUD capsules, segmented tracks). */
  well: 'rgba(0,0,0,0.38)',
  wellEdge: 'rgba(255,255,255,0.08)',
  /** Solid slabs (the dock, scene panels). */
  slab: ['#141C33', '#0A1020'],
  /** Hard drop shadow for text over photos: a cast shadow, not a glow. */
  textShadow: {
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
} as const;

/** The darker edge a chunky key of `color` sits on. */
export function lipOf(color: string): string {
  return shade(color, -0.5);
}

/**
 * Elevation. `boxShadow` (new architecture) is drawn only outside the view,
 * so it stays clean behind translucent glass.
 */
export const SHADOW = {
  none: {},
  sm: { boxShadow: '0px 4px 12px rgba(0,0,0,0.35)' },
  md: { boxShadow: '0px 10px 24px rgba(0,0,0,0.45)' },
  lg: { boxShadow: '0px 18px 40px rgba(0,0,0,0.55)' },
} as const;

/** Motion — springy and physical, like a console UI. */
export const MOTION = {
  fast: 120,
  base: 220,
  slow: 420,
  spring: { damping: 15, stiffness: 190, mass: 0.9 },
  springSoft: { damping: 18, stiffness: 120, mass: 1 },
  pressScale: 0.965,
} as const;

/**
 * Master switch for every animation in the app. Off for now; flip to true to
 * bring them all back. With it off, the root layout puts Reanimated in
 * reduced-motion mode (every animation jumps straight to its end state),
 * screens and modals change with no transition, and the motion that isn't
 * Reanimated holds still: the stage's clock, number count-ups, photo
 * cross-fades, video clips and the week-turn overlay.
 */
export const ANIMATIONS_ENABLED = false;

/**
 * Motion for the big reveals only, on even while ANIMATIONS_ENABLED is off:
 * a release's first numbers, chart day, award envelopes, certification
 * plaques, a new fame tier. Everything else stays still. These animations opt
 * out of the forced reduced motion one by one (see components/ceremony/motion).
 * Flip to false to still them too.
 */
export const CEREMONY_MOTION = true;

/**
 * Game motion: the small moves that answer something the player just did,
 * on even while ANIMATIONS_ENABLED is off. A new month's card dealt onto the
 * table, a number counting to its new value, the portrait reacting to an
 * outcome, the portrait's light shifting when the artist's condition changes.
 *
 * The rules that keep it smooth (components/motion/gameMotion):
 * everything runs on the UI thread, only opacity and transforms move, the
 * curves decelerate without bouncing, nothing loops or idles, and nothing
 * plays unless the player caused it. The phone's own Reduce Motion setting
 * turns it off too. Flip to false to still all of it.
 */
export const GAME_MOTION = true;

/** An `entering` animation that only plays when ANIMATIONS_ENABLED is on. */
export function ifAnimated<T>(animation: T): T | undefined {
  return ANIMATIONS_ENABLED ? animation : undefined;
}

export const FONTS = {
  sizes: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    '2xl': 30,
    '3xl': 40,
    '4xl': 52,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    black: '900' as const,
  },
  tracking: {
    tight: -1.0,
    snug: -0.3,
    normal: 0,
    wide: 0.6,
    wider: 1.6,
  },
  /**
   * Loaded in app/_layout.tsx; resolved per weight by the Text component.
   * Display (titles, numbers, buttons): Barlow Condensed, a tight sporty
   * face that reads like a console UI. Body (stories, labels): Barlow.
   */
  families: {
    display: {
      '400': 'BarlowCondensed_400Regular',
      '500': 'BarlowCondensed_500Medium',
      '600': 'BarlowCondensed_600SemiBold',
      '700': 'BarlowCondensed_700Bold',
      '800': 'BarlowCondensed_800ExtraBold',
      '900': 'BarlowCondensed_900Black',
    },
    body: {
      '400': 'Barlow_400Regular',
      '500': 'Barlow_500Medium',
      '600': 'Barlow_600SemiBold',
      '700': 'Barlow_700Bold',
      '800': 'Barlow_800ExtraBold',
      '900': 'Barlow_900Black',
    },
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
  xl: 32,
  '2xl': 44,
  '3xl': 64,
} as const;

export const RADIUS = {
  sm: 6,
  md: 12,
  lg: 18,
  xl: 24,
  full: 999,
} as const;

/** `#RGB`, `#RRGGBB`, `rgb()` or `rgba()` → the same color at `alpha`. */
export function withAlpha(color: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  if (color.startsWith('#')) {
    let hex = color.slice(1);
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    const n = parseInt(hex.slice(0, 6), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b] = m[1].split(',').map((s) => s.trim());
    return `rgba(${r},${g},${b},${a})`;
  }
  return color;
}

/** Mix a hex color toward white (amount > 0) or black (amount < 0). */
export function shade(color: string, amount: number): string {
  if (!color.startsWith('#')) return color;
  let hex = color.slice(1);
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const n = parseInt(hex.slice(0, 6), 16);
  const target = amount > 0 ? 255 : 0;
  const t = Math.min(1, Math.abs(amount));
  const mix = (c: number) => Math.round(c + (target - c) * t);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
