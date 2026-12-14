import Constants from 'expo-constants';

/**
 * ONE PLACE THAT SAYS WHAT IS IN THE BUILD.
 *
 * A feature flag here answers "does this build HAVE the feature at all", which
 * is a different question from the two gates the game already had:
 *
 *   flag (this file)  → is it in the build?        decided by whoever builds it
 *   setting           → does the player want it?   store/settingsStore
 *   availability      → can this phone do it?      requireOptionalNativeModule
 *
 * All three must pass. A flag can only ever take something away, so turning
 * one off is always safe: no save migration, no lost data, no crash. Nothing
 * is deleted when a flag goes off — the code and its tests stay (that is the
 * house rule), the entry point just stops appearing.
 *
 * Resolution order, highest first:
 *   1. a runtime override — tests only (`setFlagForTests`)
 *   2. env, e.g. EXPO_PUBLIC_FF_REALWORLD=1
 *   3. app config, e.g. app.json → extra.features.realWorldLane
 *   4. the default below
 *
 * Env reads must stay written out in full (`process.env.EXPO_PUBLIC_FF_X`):
 * Expo inlines those at build time and a computed lookup would read nothing.
 *
 * `wired` is the honest part. `true` means some call site actually consults
 * the flag, so flipping it changes the game. `false` means it is REGISTERED
 * ONLY: the owner has not confirmed the beta's golden path yet, so the gate
 * is written up in docs/ship-readiness/golden-path.md ("what the gate would
 * touch") instead of being wired in. Flipping an unwired flag does nothing.
 * `systems/__tests__` keeps that claim true.
 */

export type FeatureFlagId =
  | 'realWorldLane'
  | 'cloudAi'
  | 'communityOnline'
  | 'communityPublish'
  | 'phoneNotifications'
  | 'photoSense'
  | 'realPhotos'
  | 'premiumStore'
  | 'dramaLayer'
  | 'liveShows'
  | 'studioFx'
  | 'mogulEmpire'
  | 'ceremonies'
  | 'passivePlan'
  | 'soundLab'
  | 'voiceFirst'
  | 'energyGate'
  | 'brandAppIcons';

export interface FeatureFlag {
  /** What this build does when nothing overrides it. */
  default: boolean;
  /** Why that is the default. */
  why: string;
  /** True only when a call site consults this flag. See the note above. */
  wired: boolean;
  /** Build-time env override, written out so Expo can inline it. */
  env: string | undefined;
}

export const FEATURE_FLAGS: Record<FeatureFlagId, FeatureFlag> = {
  realWorldLane: {
    default: false,
    why:
      'OFF FOR LAUNCH. The only outbound network path in a stock build, and it ' +
      'puts live third-party headlines in front of the player with no consent ' +
      'step. Nothing about the player is sent, but Google sees the device IP, ' +
      'and a screened feed can still surface something the store would not ' +
      'want next to a game rated for teens. The made-up world plays fine alone. ' +
      'Read through store/settingsStore.isRealWorldOn(), which every ' +
      'real-world path goes through.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_REALWORLD,
  },
  cloudAi: {
    default: true,
    why:
      'A build-level kill switch over the AI layer, not a behaviour change: ' +
      'cloud AI already needs extra.backendUrl AND the player\'s toggle AND ' +
      'budget, and no backend URL ships, so the stock build never calls out. ' +
      'This exists so the owner can hard-disable the path in a build without ' +
      'relying on config being empty.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_CLOUD_AI,
  },
  communityOnline: {
    default: true,
    why:
      'Reading community legends/charts from the backend. Already inert ' +
      'without extra.backendUrl (systems/sync/index.ts picks localSync), so ' +
      'the default preserves current behaviour.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_COMMUNITY_ONLINE,
  },
  communityPublish: {
    default: false,
    why:
      'OFF BY CONSTRUCTION. Uploading a retired career publishes player free ' +
      'text (artist name, tagline, signature moment) for other players to ' +
      'read — user-generated content with no consent step and no moderation ' +
      'or reporting story. Nothing calls it today; this makes sure wiring it ' +
      'later is a deliberate act. See data-flow-audit.md R2/R3.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_COMMUNITY_PUBLISH,
  },
  phoneNotifications: {
    default: true,
    why:
      'Real Android notifications. Already needs the native module, the OS ' +
      'permission and the player\'s setting; the flag is for a beta build that ' +
      'wants the game silent.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_PHONE_NOTIFICATIONS,
  },
  photoSense: {
    default: true,
    why:
      'On-device ML Kit reading of a posted photo so comments fit what it ' +
      'shows. Degrades to the caption and the file\'s details with the flag ' +
      'off (that path already exists for builds without the module).',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_PHOTO_SENSE,
  },
  realPhotos: {
    default: true,
    why:
      'Posting the player\'s own gallery photos. The biggest single privacy ' +
      'surface in the game, so it gets its own switch — with it off the game ' +
      'never asks for photo access and uses its own camera roll.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_REAL_PHOTOS,
  },
  premiumStore: {
    default: true,
    why:
      'The cosmetic store. Billing is a disabled seam (systems/premium/' +
      'billing.ts), so nothing can be bought; the flag is here because a ' +
      'store with no purchase path invites questions in review.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_PREMIUM_STORE,
  },
  dramaLayer: {
    default: true,
    why:
      'Beef, discourse, scandals, romance and obsessed-fan DMs — the mature ' +
      'themes the first-run notice names. One switch to take the whole layer ' +
      'out if a store asks for a tamer build.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_DRAMA,
  },
  liveShows: {
    default: true,
    why:
      'The live-show mini-game. Off-golden-path for a first beta measuring ' +
      'whether the week loop holds.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_LIVE_SHOWS,
  },
  studioFx: {
    default: true,
    why:
      'Live DJ effects via react-native-audio-api, which only exists in a dev ' +
      'or release build. Playback and recording already fall back to ' +
      'expo-audio without it.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_STUDIO_FX,
  },
  mogulEmpire: {
    default: true,
    why:
      'Owning a label and running ventures. Already behind progressive ' +
      'disclosure (systems/guide/disclosure.ts), so most beta players never ' +
      'see it; the flag is for cutting the late game entirely.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_MOGUL,
  },
  ceremonies: {
    default: true,
    why: 'Award shows and certifications — a late-career payoff, cuttable for a short beta.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_CEREMONIES,
  },
  passivePlan: {
    default: true,
    why:
      'The daily plan and the away-simulation recap. Cuttable for a beta that ' +
      'only wants to measure the in-session week loop.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_PASSIVE_PLAN,
  },
  soundLab: {
    default: false,
    why:
      'OFF FOR EVERY PLAYER. The go/no-go test screen for voice-first recording: ' +
      'it shows raw timings and exists to be read by the developer. Turn it on ' +
      'for a local build with EXPO_PUBLIC_FF_SOUND_LAB=1 in .env.local.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_SOUND_LAB,
  },
  voiceFirst: {
    default: true,
    why:
      'Record first, then try the take on any beat. Off puts the Studio back on ' +
      'the old beat-first flow, which stays in the build as the way back if the ' +
      'new audio fails on a device. A build with no native audio engine uses the ' +
      'old flow anyway.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_VOICE_FIRST,
  },
  energyGate: {
    default: true,
    why:
      'Advancing costs energy and stops at zero, so a life takes months rather ' +
      'than a weekend. Turn it off for a local test build that needs to move ' +
      'fast with EXPO_PUBLIC_FF_ENERGY_GATE=0: the month still costs energy, the ' +
      'calendar just stops waiting for it.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_ENERGY_GATE,
  },
  brandAppIcons: {
    default: true,
    why:
      'The phone\'s four apps wear icons close to the real ones they parody, ' +
      'because a fake phone with invented marks is the thing that breaks the ' +
      'illusion first — this is the owner\'s call on the realism bar. The glyphs ' +
      'are the brand shapes the icon fonts already ship (Ionicons logo-twitter, ' +
      'logo-instagram, logo-tiktok; MaterialCommunityIcons spotify). Off puts ' +
      'back the neutral marks from the look-alike pass (a quote, a stack of ' +
      'photos, a note, four bars) on the game\'s own violet palette, which is ' +
      'the build to ship if counsel asks for it: see ' +
      'docs/ship-readiness/lookalike-review.md.',
    wired: true,
    env: process.env.EXPO_PUBLIC_FF_BRAND_APP_ICONS,
  },
};

/** "true" / "1" / true → on; "false" / "0" / false → off; anything else → no opinion. */
function parse(value: unknown): boolean | null {
  if (value === true || value === 'true' || value === '1') return true;
  if (value === false || value === 'false' || value === '0') return false;
  return null;
}

function configured(): Record<string, unknown> {
  const extra = (Constants.expoConfig?.extra as Record<string, unknown> | undefined) ?? {};
  return (extra.features as Record<string, unknown> | undefined) ?? {};
}

/** Resolved once at startup: env, then app config, then the default. */
const resolved: Record<string, boolean> = (() => {
  const fromConfig = configured();
  const out: Record<string, boolean> = {};
  for (const [id, flag] of Object.entries(FEATURE_FLAGS)) {
    out[id] = parse(flag.env) ?? parse(fromConfig[id]) ?? flag.default;
  }
  return out;
})();

/** Tests only. The game has no runtime flag flipping. */
const overrides = new Map<FeatureFlagId, boolean>();

/** Is this feature in the build? */
export function isEnabled(id: FeatureFlagId): boolean {
  const override = overrides.get(id);
  return override ?? resolved[id] ?? FEATURE_FLAGS[id].default;
}

/**
 * Force a flag for the duration of a test, so a feature's own tests can keep
 * covering it after it is flagged off for the beta. Never called by the game.
 */
export function setFlagForTests(id: FeatureFlagId, value: boolean): void {
  overrides.set(id, value);
}

/** Drop every test override. */
export function resetFlagsForTests(): void {
  overrides.clear();
}

/** Every flag and where its value came from — for a diagnostics dump. */
export function flagReport(): { id: FeatureFlagId; on: boolean; source: 'test' | 'env' | 'config' | 'default' }[] {
  const fromConfig = configured();
  return (Object.keys(FEATURE_FLAGS) as FeatureFlagId[]).map((id) => {
    const flag = FEATURE_FLAGS[id];
    const source = overrides.has(id)
      ? 'test'
      : parse(flag.env) !== null
        ? 'env'
        : parse(fromConfig[id]) !== null
          ? 'config'
          : 'default';
    return { id, on: isEnabled(id), source };
  });
}
