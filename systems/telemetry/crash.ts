import { noteCrash } from './diagnostics';

/**
 * CRASH REPORTING — same seam, same consent gate, nothing wired.
 *
 * A crash report is useful and also the easiest way to leak a player's
 * content by accident: exception messages love carrying the string that broke
 * them ("cannot read property of undefined — 'LIL VIBE'"). So this layer
 * never forwards a message. What a report may contain:
 *
 *   - the error's CLASS name (TypeError, RangeError…)
 *   - a fingerprint: the first stack frame reduced to file:line, with every
 *     path above the app root and every argument stripped
 *   - whether it was fatal
 *   - the in-game week
 *
 * No message, no stack text, no component props, no state, no player content.
 * `reportCrash` is safe to call before consent: it stops at the gate, and the
 * local diagnostics ring only learns that something crashed.
 */

export interface CrashAdapter {
  readonly id: 'noop' | string;
  readonly online: boolean;
  /** A stripped report. Must never throw. */
  capture(report: CrashReport): void;
}

export interface CrashReport {
  /** The error's constructor name, e.g. 'TypeError'. */
  kind: string;
  /** file:line of the first app frame, or 'unknown'. */
  at: string;
  fatal: boolean;
  week: number;
}

const noopCrash: CrashAdapter = {
  id: 'noop',
  online: false,
  capture() {
    /* nothing to report to */
  },
};

/** Where a vendor (Sentry, etc.) would be selected. None configured today. */
function vendorCrash(): CrashAdapter | null {
  return null;
}

function consentGranted(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useSettingsStore } = require('../../store/settingsStore') as typeof import('../../store/settingsStore');
    return useSettingsStore.getState().analyticsConsent === 'granted';
  } catch {
    return false;
  }
}

export function getCrashReporter(): CrashAdapter {
  if (!consentGranted()) return noopCrash;
  const vendor = vendorCrash();
  return vendor && vendor.online ? vendor : noopCrash;
}

/** `/path/to/app/systems/foo.ts:12:3` → `systems/foo.ts:12`. */
export function fingerprint(stack: string | undefined): string {
  if (!stack) return 'unknown';
  for (const raw of stack.split('\n').slice(1)) {
    // Keep only a path-looking chunk with a line number.
    const m = raw.match(/([\w./-]+\.[jt]sx?):(\d+)/);
    if (!m) continue;
    const file = m[1].replace(/^.*?((?:app|systems|components|store|ai|audio|data|hooks|utils|database|modules)\/)/, '$1');
    // Anything outside the app (node_modules, the RN runtime) is not ours.
    if (/node_modules|^\/|^[A-Za-z]:/.test(file)) continue;
    return `${file}:${m[2]}`;
  }
  return 'unknown';
}

/**
 * Turn an error into something safe to send. Exported so the test can prove
 * a message full of player content cannot survive it.
 */
export function stripError(error: unknown, fatal: boolean, week: number): CrashReport {
  const kind =
    error instanceof Error && typeof error.name === 'string' && error.name ? error.name : 'Error';
  const at = error instanceof Error ? fingerprint(error.stack) : 'unknown';
  return {
    // A name is a short identifier by construction, but cap it anyway so a
    // thrown object with a silly `name` cannot smuggle text out.
    kind: kind.slice(0, 40).replace(/[^A-Za-z0-9_]/g, ''),
    at,
    fatal,
    week: Number.isFinite(week) && week > 0 ? Math.floor(week) : 0,
  };
}

/** Report a crash, if the player allowed it and a vendor is wired. */
export function reportCrash(error: unknown, options: { fatal?: boolean; week?: number } = {}): void {
  try {
    // The local dump counts crashes (a number, no text), whatever consent says.
    noteCrash();
    const reporter = getCrashReporter();
    if (!reporter.online) return;
    reporter.capture(stripError(error, options.fatal ?? false, options.week ?? 0));
  } catch {
    // A crash reporter that throws is worse than none.
  }
}
