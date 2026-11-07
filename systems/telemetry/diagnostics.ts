import Constants from 'expo-constants';
import { isTelemetryEvent, type TelemetryEventName } from './events';

/**
 * WHAT A BETA TESTER CAN HAND BACK.
 *
 * A ring buffer of the last 50 event NAMES, in memory only, with the app
 * version and the week they are on. No properties, no content, no ids,
 * nothing typed, nothing about a photo — just the shape of what happened, so
 * "it froze after I released a song" becomes a sequence somebody can read.
 *
 * It is NOT the analytics pipeline:
 *   - it is never uploaded, by this code or any adapter;
 *   - it never touches the disk, so closing the game forgets it;
 *   - it works with no vendor configured and with consent not granted,
 *     because the only way it leaves the phone is the player choosing to
 *     share the text from Settings.
 */

const SIZE = 50;

interface Entry {
  name: TelemetryEventName;
  /** ms since the session started, so no wall-clock time travels. */
  t: number;
}

const ring: Entry[] = [];
const startedAt = Date.now();
let currentWeek = 0;
let crashes = 0;

export function noteEvent(name: string): void {
  if (!isTelemetryEvent(name)) return;
  ring.push({ name, t: Date.now() - startedAt });
  if (ring.length > SIZE) ring.splice(0, ring.length - SIZE);
}

/** The week the player is on, so the dump says where they were. */
export function noteWeek(week: number): void {
  if (Number.isFinite(week) && week > 0) currentWeek = Math.floor(week);
}

/** A crash happened. A count, never the error — see telemetry/crash.ts. */
export function noteCrash(): void {
  crashes += 1;
}

export function appVersion(): string {
  const v = Constants.expoConfig?.version;
  return typeof v === 'string' && v ? v : 'unknown';
}

export interface Diagnostics {
  version: string;
  week: number;
  sessionSec: number;
  crashes: number;
  events: { name: TelemetryEventName; t: number }[];
}

export function diagnostics(now = Date.now()): Diagnostics {
  return {
    version: appVersion(),
    week: currentWeek,
    sessionSec: Math.round((now - startedAt) / 1000),
    crashes,
    events: ring.map((e) => ({ name: e.name, t: e.t })),
  };
}

/** The dump as the player sees it, ready to paste into a message. */
export function diagnosticsText(now = Date.now()): string {
  const d = diagnostics(now);
  const lines = [
    `Vibe & Volumes ${d.version}`,
    `week ${d.week || '-'} · session ${d.sessionSec}s · crashes ${d.crashes}`,
    `events (newest last):`,
    ...d.events.map((e) => `  ${(e.t / 1000).toFixed(1)}s ${e.name}`),
  ];
  if (d.events.length === 0) lines.push('  (none yet)');
  return lines.join('\n');
}

/** For tests, and for "turn it off" leaving nothing in memory either. */
export function clearDiagnostics(): void {
  ring.length = 0;
  currentWeek = 0;
  crashes = 0;
}
