/**
 * THE ONLY THINGS TELEMETRY CAN EVER SAY.
 *
 * One file, one allowlist. An event has a name from `TELEMETRY_EVENTS` and
 * properties whose NAMES are listed here and whose VALUES are numbers,
 * booleans, or one of a short list of allowed strings. There is no property
 * whose value is free text, and `sanitize` drops anything that is not on the
 * list — so an artist name, a song title, a lyric, a caption, a city, a
 * photo, a file path or a money amount cannot be sent even by a future call
 * site that tries.
 *
 * That is deliberate: the funnel questions ("where do players stop?") are all
 * answerable with counts and buckets, and anything richer would be personal
 * data we have no business holding. Numbers are bucketed before they get here
 * where the raw value would be identifying.
 *
 * Tests: systems/telemetry/__tests__/telemetry.test.ts throws the whole
 * contents of a career at this and expects every bit of it to be refused.
 */

export const TELEMETRY_EVENTS = [
  // Funnel: does a new player get in and get going?
  'app_open',
  'onboarding_step',
  'onboarding_done',
  'first_advance',
  // Retention: how far does a career get?
  'week_reached',
  'session_end',
  // The core loop's milestones.
  'first_song_recorded',
  'first_release',
  'studio_opened',
  'ending_reached',
  // Where they were when they put the phone down.
  'last_screen_on_background',
  // Which setting they changed — the key only, never the value's content.
  'setting_changed',
  // The consent decision itself.
  'consent_granted',
  'consent_denied',
] as const;

export type TelemetryEventName = (typeof TELEMETRY_EVENTS)[number];

/** A property value that may leave the device. Nothing else is allowed. */
export type TelemetryValue = number | boolean | string;

export type TelemetryProps = Record<string, TelemetryValue>;

/** Screens we distinguish — a fixed list, so no route string can travel. */
export const SCREENS = ['deck', 'studio', 'social', 'life', 'empire', 'create', 'onboarding', 'ending', 'other'] as const;
export type TelemetryScreen = (typeof SCREENS)[number];

/** Session-length buckets. Never a raw duration, which is close to a fingerprint. */
export const SESSION_BUCKETS = ['under_1m', '1_3m', '3_10m', '10_30m', 'over_30m'] as const;
export type SessionBucket = (typeof SESSION_BUCKETS)[number];

/** The weeks worth counting. A raw week number is fine, but these are the gates. */
export const WEEK_MILESTONES = [10, 25, 50, 100, 200] as const;

/** Settings whose change we count. The KEY only — never what it was set to. */
export const SETTING_KEYS = ['aiCloudEnabled', 'phoneNotifications', 'realWorld', 'analyticsConsent'] as const;

/** How a career ended, in the game's own vocabulary (data/life/endings.ts). */
export const ENDING_KINDS = ['retired', 'burnout', 'cancelled', 'died', 'other'] as const;
export type EndingKind = (typeof ENDING_KINDS)[number];

/** An ending's id and kind reduced to one of the five words above. */
export function endingKind(id: string, kind: string): EndingKind {
  if (id === 'burnout') return 'burnout';
  if (id === 'cancelled') return 'cancelled';
  if (kind === 'died') return 'died';
  if (kind === 'retired') return 'retired';
  return 'other';
}

/**
 * Each allowed property: which events may carry it, and what a legal value
 * looks like. `enum` means the value must be one of those exact strings;
 * `int` means a whole number inside `range`; `bool` means true/false.
 */
interface PropSpec {
  kind: 'int' | 'bool' | 'enum';
  range?: readonly [number, number];
  values?: readonly string[];
  /** Events allowed to carry it; empty means any event may. */
  on?: readonly TelemetryEventName[];
}

export const PROPERTY_ALLOWLIST: Record<string, PropSpec> = {
  /** Onboarding step index (0-based). */
  step: { kind: 'int', range: [0, 10], on: ['onboarding_step'] },
  /** A week milestone from WEEK_MILESTONES. */
  week: { kind: 'int', range: [1, 100_000], on: ['week_reached'] },
  /** How long the session lasted, bucketed. */
  bucket: { kind: 'enum', values: SESSION_BUCKETS, on: ['session_end'] },
  /** Which screen, from the fixed list. */
  screen: { kind: 'enum', values: SCREENS, on: ['last_screen_on_background'] },
  /** Which setting changed, by key. */
  key: { kind: 'enum', values: SETTING_KEYS, on: ['setting_changed'] },
  /** How the career ended. */
  ending: { kind: 'enum', values: ENDING_KINDS, on: ['ending_reached'] },
  /** The in-game week an event happened in — context for any event. */
  at_week: { kind: 'int', range: [1, 100_000] },
  /** Whether the thing being reported succeeded. */
  ok: { kind: 'bool' },
};

export interface SanitizeResult {
  ok: boolean;
  /** What will be sent (empty object when there is nothing to send). */
  props: TelemetryProps;
  /** Every property that was refused, and why — for the tests and the log. */
  dropped: { name: string; reason: string }[];
}

export function isTelemetryEvent(name: string): name is TelemetryEventName {
  return (TELEMETRY_EVENTS as readonly string[]).includes(name);
}

/**
 * Keep what is allowed, drop everything else. Never throws: a bad call site
 * loses its properties, it does not lose the player's week.
 */
export function sanitize(event: string, props: TelemetryProps = {}): SanitizeResult {
  const dropped: { name: string; reason: string }[] = [];
  if (!isTelemetryEvent(event)) {
    return { ok: false, props: {}, dropped: [{ name: event, reason: 'unknown event' }] };
  }

  const out: TelemetryProps = {};
  for (const [name, value] of Object.entries(props)) {
    const spec = PROPERTY_ALLOWLIST[name];
    if (!spec) {
      dropped.push({ name, reason: 'property not on the allowlist' });
      continue;
    }
    if (spec.on && !spec.on.includes(event)) {
      dropped.push({ name, reason: `not allowed on ${event}` });
      continue;
    }
    if (spec.kind === 'bool') {
      if (typeof value !== 'boolean') dropped.push({ name, reason: 'not a boolean' });
      else out[name] = value;
      continue;
    }
    if (spec.kind === 'int') {
      const [lo, hi] = spec.range ?? [0, Number.MAX_SAFE_INTEGER];
      if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) {
        dropped.push({ name, reason: 'not a whole number' });
      } else if (value < lo || value > hi) {
        dropped.push({ name, reason: 'out of range' });
      } else {
        out[name] = value;
      }
      continue;
    }
    // enum: the value must be one of the exact listed strings, which is what
    // makes free text impossible — there is no "any string" property.
    if (typeof value !== 'string' || !(spec.values ?? []).includes(value)) {
      dropped.push({ name, reason: 'not one of the allowed values' });
      continue;
    }
    out[name] = value;
  }

  return { ok: true, props: out, dropped };
}

/** The bucket a session of this many milliseconds belongs to. */
export function sessionBucket(ms: number): SessionBucket {
  const minutes = ms / 60_000;
  if (minutes < 1) return 'under_1m';
  if (minutes < 3) return '1_3m';
  if (minutes < 10) return '3_10m';
  if (minutes < 30) return '10_30m';
  return 'over_30m';
}

/**
 * A route path reduced to one of the fixed screen names. The path itself
 * never travels: a route can carry params (a post id, an account handle), and
 * this returns one of nine words instead.
 */
export function screenForPath(path: string | null | undefined): TelemetryScreen {
  const p = (path ?? '').toLowerCase();
  if (!p || p === '/') return 'other';
  if (p.includes('onboarding')) return 'onboarding';
  if (p.includes('ending')) return 'ending';
  if (p.includes('(create)') || /\/(beat|lyrics|record|mix|finalize|release)\b/.test(p)) return 'create';
  if (p.includes('studio')) return 'studio';
  if (p.includes('social') || p.includes('phone-app')) return 'social';
  if (p.includes('life')) return 'life';
  if (p.includes('empire')) return 'empire';
  if (p.includes('(game)') || p === '/index') return 'deck';
  return 'other';
}

/** The milestone this week crosses, or null. Call it once per week change. */
export function weekMilestone(week: number): number | null {
  return (WEEK_MILESTONES as readonly number[]).includes(week) ? week : null;
}
