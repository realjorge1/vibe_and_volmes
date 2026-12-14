/**
 * Design tokens: the single source of truth for the look.
 *
 * A deep indigo-violet canvas, soft violet cards with rounded corners, one
 * vivid purple for the main actions (gradient pills), gold for fame, and
 * clean Inter type in sentence case. Depth comes from the cards, the photos
 * and glossy icons.
 */
export const COLORS = {
  // Canvas: deep indigo, lifted a little toward the top (AmbientBackground).
  bg: '#120E24',
  bgDeep: '#0B0818',
  // Cards: violet glass over the canvas, so they read the same on any part of it.
  surface: 'rgba(150,125,255,0.10)',
  surface2: 'rgba(150,125,255,0.15)',
  surface3: 'rgba(150,125,255,0.22)',
  // Opaque card color, for anything that floats over content (toasts, sheets).
  surfaceSolid: '#1D1838',
  border: 'rgba(255,255,255,0.07)',
  borderLight: 'rgba(255,255,255,0.14)',

  // Brand.
  primary: '#7C4DFF',
  primaryPressed: '#6A3CF0',
  /** The lighter purple for icons, active tabs and links on the dark canvas. */
  primaryLight: '#9E7DFF',
  secondary: '#FF4FA3',
  accent: '#4DA3FF',
  warning: '#FFB347',
  gold: '#FFC53D',

  // Sentiment.
  positive: '#3DDC84',
  negative: '#FF4D6D',
  neutral: '#8F89AD',

  // Text ramp: white, lavender gray, faint.
  text: '#FFFFFF',
  textSecondary: '#ADA7CB',
  textMuted: '#7B7599',
  textDisabled: '#3F3962',

  // Platform colors.
  chirper: '#4DA8FF',
  flashpic: '#FF5FA2',
  tunetok: '#2FE6D2',
  vibestream: '#A08BFF',

  // Overlays / scrims for modals.
  overlay: 'rgba(9,6,20,0.9)',
  scrim: 'rgba(9,6,20,0.66)',

  // Additive tints (hairlines / pressed states / glass highlights).
  glass: 'rgba(255,255,255,0.05)',
  glassStrong: 'rgba(255,255,255,0.09)',
  hairline: 'rgba(255,255,255,0.07)',
} as const;

type Stops = readonly [string, string, ...string[]];

/** Gradient stops, top-left → bottom-right unless a component says otherwise. */
export const GRADIENTS = {
  brand: ['#FF4FA3', '#8B5CFF', '#4DA3FF'],
  /** The main action: a purple pill, lighter on the left. */
  primary: ['#9A6CFF', '#6A3BF2'],
  violet: ['#B79CFF', '#7B5CFF'],
  pink: ['#FF7EBD', '#E8367F'],
  gold: ['#FFE08A', '#FFAA2B'],
  teal: ['#5CF2E0', '#2AA8F0'],
  fire: ['#FFB347', '#FF5470'],
  mint: ['#7CF5C8', '#1FC98A'],
  danger: ['#FF7A8C', '#E3355A'],
  dark: ['#1C1636', '#100C20'],
  card: ['rgba(150,125,255,0.12)', 'rgba(150,125,255,0.08)'],
  cardSolid: ['#221C42', '#1A1533'],
  sheen: ['rgba(255,255,255,0.14)', 'rgba(255,255,255,0)'],
} as const satisfies Record<string, Stops>;

/**
 * THE CARD LADDER — the one thing that gives the game depth.
 *
 * Every card used to be the same flat wash of violet, so a screen was a
 * stack of identical rectangles with nothing leading the eye. A card now
 * sits on one of three steps, and each step is lit: a fill that falls off
 * downward, a hairline along the top edge where the light hits, and a
 * stroke that gets brighter as the card comes forward.
 *
 *   well    recessed — tracks, segmented backs, anything you press INTO
 *   flat    the default row or tile: present, quiet
 *   raised  the thing on the screen that matters most (one per screen)
 *   deep    opaque, for anything floating over content (sheets, the tab bar)
 *
 * `sheen` is drawn as a 1px line inside the top edge, not a border, so the
 * card reads as lit from above rather than outlined.
 */
export const SURFACE = {
  well: {
    fill: ['rgba(96,76,170,0.26)', 'rgba(96,76,170,0.16)'],
    stroke: 'rgba(0,0,0,0.22)',
    sheen: 'rgba(255,255,255,0.06)',
  },
  flat: {
    fill: ['rgba(154,129,255,0.13)', 'rgba(140,116,240,0.06)'],
    stroke: 'rgba(255,255,255,0.09)',
    sheen: 'rgba(255,255,255,0.17)',
  },
  raised: {
    fill: ['rgba(168,143,255,0.22)', 'rgba(130,104,235,0.09)'],
    stroke: 'rgba(255,255,255,0.14)',
    sheen: 'rgba(255,255,255,0.3)',
  },
  deep: {
    fill: ['#241E46', '#171230'],
    stroke: 'rgba(255,255,255,0.09)',
    sheen: 'rgba(255,255,255,0.14)',
  },
} as const satisfies Record<string, { fill: Stops; stroke: string; sheen: string }>;

export type SurfaceTone = keyof typeof SURFACE;

/**
 * The game layer, kept small: the focus frame for a picked card, recessed
 * wells (tracks, inactive pills), the opaque slab (tab bar, sheets) and a
 * cast shadow for text over photos.
 */
export const GAME = {
  /** Kept for callers; buttons are flat pills now. */
  lip: 0,
  /** Focus / selection frame: the purple of everything picked. */
  focus: '#9E7DFF',
  /** Recessed wells (progress tracks, segmented tracks). */
  well: 'rgba(150,125,255,0.16)',
  wellEdge: 'rgba(255,255,255,0.06)',
  /** Solid slabs (the tab bar, scene panels). */
  slab: ['#1A1533', '#120E24'],
  /** Hard drop shadow for text over photos: a cast shadow, not a glow. */
  textShadow: {
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
} as const;

/** The darker edge of `color` (pressed states, icon depth). */
export function lipOf(color: string): string {
  return shade(color, -0.5);
}

/**
 * Elevation. `boxShadow` (new architecture) is drawn only outside the view,
 * so it stays clean behind translucent cards.
 */
export const SHADOW = {
  none: {},
  sm: { boxShadow: '0px 4px 12px rgba(0,0,0,0.3)' },
  md: { boxShadow: '0px 10px 24px rgba(0,0,0,0.4)' },
  lg: { boxShadow: '0px 18px 40px rgba(0,0,0,0.5)' },
  /** Under the purple pill: a soft cast of its own color, below it. */
  pill: { boxShadow: '0px 8px 18px rgba(108,59,242,0.35)' },
} as const;

/** Motion. */
export const MOTION = {
  fast: 120,
  base: 220,
  slow: 420,
  spring: { damping: 15, stiffness: 190, mass: 0.9 },
  springSoft: { damping: 18, stiffness: 120, mass: 1 },
  pressScale: 0.97,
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
    tight: -0.8,
    snug: -0.3,
    normal: 0,
    wide: 0.4,
    wider: 1.2,
  },
  /**
   * Loaded in app/_layout.tsx; resolved per weight by the Text component.
   * One family, Inter, for everything: titles and numbers set tight, body
   * text at its natural spacing. `display` and `body` stay separate keys so
   * a second face can come back without touching every caller.
   */
  families: {
    display: {
      '400': 'Inter_400Regular',
      '500': 'Inter_500Medium',
      '600': 'Inter_600SemiBold',
      '700': 'Inter_700Bold',
      '800': 'Inter_800ExtraBold',
      '900': 'Inter_900Black',
    },
    body: {
      '400': 'Inter_400Regular',
      '500': 'Inter_500Medium',
      '600': 'Inter_600SemiBold',
      '700': 'Inter_700Bold',
      '800': 'Inter_800ExtraBold',
      '900': 'Inter_900Black',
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
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

/** The screen's side gutter. */
export const GUTTER = SPACING.base;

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

/**
 * "WANTS & FEARS" → "Wants & Fears": the old all-caps section names read in
 * the new sentence-style headings. Mixed-case text passes through untouched.
 */
export function titleCase(s: string): string {
  if (s !== s.toUpperCase()) return s;
  const small = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'vs']);
  return s
    .toLowerCase()
    .split(' ')
    .map((w, i) => (i > 0 && small.has(w) ? w : w.replace(/^([^a-z0-9]*)([a-z])/, (_, p: string, c: string) => p + c.toUpperCase())))
    .join(' ');
}
