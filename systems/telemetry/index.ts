import { noopTelemetry, vendorAdapter, type TelemetryAdapter } from './adapter';
import { clearDiagnostics, noteEvent, noteWeek } from './diagnostics';
import {
  sanitize,
  sessionBucket,
  weekMilestone,
  type TelemetryEventName,
  type TelemetryProps,
} from './events';
import { deleteInstallId, ensureInstallId, hasFired, markFired, peekInstallId } from './installId';

/**
 * ANALYTICS, OFF UNTIL ASKED.
 *
 * `track()` is called from a dozen places in the game and does as little as
 * possible. The order is the whole story:
 *
 *   1. note the event NAME in the local diagnostics ring (memory only, never
 *      uploaded — it is what a beta tester pastes into a message);
 *   2. stop unless the player granted consent AND a vendor is configured.
 *      Nothing is buffered meanwhile: an event that happens before consent is
 *      gone, not queued;
 *   3. sanitize the properties against the one allowlist (events.ts), so free
 *      text cannot travel even from a mistaken call site;
 *   4. hand it to the adapter, which is the no-op in every build today.
 *
 * Consent lives with the other settings (store/settingsStore), is 'unknown'
 * until the player answers, and withdrawing it deletes the install id.
 *
 * The store is read lazily (`require` inside the function) because the store
 * imports the database, and telemetry is imported by screens that mount
 * before a save exists.
 */

function consentGranted(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useSettingsStore } = require('../../store/settingsStore') as typeof import('../../store/settingsStore');
    return useSettingsStore.getState().analyticsConsent === 'granted';
  } catch {
    return false;
  }
}

/**
 * The adapter in use: a vendor's only when consent is granted AND one is
 * configured. Both conditions, every time — there is no cached "on".
 */
export function getTelemetry(): TelemetryAdapter {
  if (!consentGranted()) return noopTelemetry;
  const vendor = vendorAdapter();
  return vendor && vendor.online ? vendor : noopTelemetry;
}

/** True when an event would actually reach a vendor. */
export function telemetryActive(): boolean {
  return getTelemetry().online;
}

/** Record one event. Safe to call from anywhere; never throws. */
export function track(event: TelemetryEventName, props: TelemetryProps = {}): void {
  try {
    noteEvent(event);
    const adapter = getTelemetry();
    if (!adapter.online) return;
    const clean = sanitize(event, props);
    if (!clean.ok) return;
    adapter.identify(ensureInstallId());
    adapter.record(event, clean.props);
  } catch {
    // Telemetry never takes the game down with it.
  }
}

/** An event that is only interesting the first time it ever happens. */
export function trackOnce(event: TelemetryEventName, props: TelemetryProps = {}): void {
  try {
    noteEvent(event);
    if (!consentGranted()) return; // no marks are kept before consent
    if (hasFired(event)) return;
    markFired(event);
    track(event, props);
  } catch {
    /* ignore */
  }
}

/** The player's answer. Granting mints the id; denying deletes everything. */
export function applyConsent(decision: 'granted' | 'denied'): void {
  try {
    if (decision === 'granted') {
      ensureInstallId();
      track('consent_granted');
    } else {
      // Record the denial locally (name only) before there is anything to
      // send, then make sure nothing is left on disk.
      noteEvent('consent_denied');
      getTelemetry().forget();
      deleteInstallId();
    }
  } catch {
    /* ignore */
  }
}

/** Turning analytics off from Settings: forget the install, drop the ring. */
export function withdrawConsent(): void {
  try {
    getTelemetry().forget();
    deleteInstallId();
    clearDiagnostics();
  } catch {
    /* ignore */
  }
}

// ─── Session shape ─────────────────────────────────────────────────────────

let sessionStart = Date.now();

/** Called when the app comes to the foreground. */
export function startSession(now = Date.now()): void {
  sessionStart = now;
  track('app_open');
}

/**
 * Called when the app goes to the background: how long they played, bucketed,
 * and which screen they were on when they put the phone down (the quit point
 * is the single most useful number in a beta).
 */
export function endSession(screen: Parameters<typeof trackScreenOnBackground>[0], now = Date.now()): void {
  track('session_end', { bucket: sessionBucket(now - sessionStart) });
  trackScreenOnBackground(screen);
}

export function trackScreenOnBackground(screen: 'deck' | 'studio' | 'social' | 'life' | 'empire' | 'create' | 'onboarding' | 'ending' | 'other'): void {
  track('last_screen_on_background', { screen });
}

/** Called on every week change: notes the week, counts the milestones. */
export function trackWeek(week: number): void {
  noteWeek(week);
  const milestone = weekMilestone(week);
  if (milestone !== null) track('week_reached', { week: milestone });
}

export { peekInstallId };
export { diagnostics, diagnosticsText } from './diagnostics';
export { endingKind, sanitize, screenForPath } from './events';
export type { TelemetryAdapter } from './adapter';
export type { TelemetryEventName, TelemetryProps } from './events';
