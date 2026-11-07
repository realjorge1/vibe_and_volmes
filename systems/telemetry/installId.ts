import {
  clearTelemetryData,
  deleteTelemetryValue,
  loadTelemetryValue,
  saveTelemetryValue,
} from '../../database/gameRepository';

/**
 * WHO THE ANALYTICS THINK YOU ARE: a random string, and nothing else.
 *
 * It is created the first time it is needed AFTER consent is granted, never
 * before. It is not derived from anything: not the device id, not the ad id,
 * not an email, not the artist's name, not the install time. Two installs of
 * the game on the same phone would be two different ids, and reinstalling
 * makes a new one.
 *
 * Withdrawing consent deletes it (and every other telemetry row), so the next
 * grant starts a new identity rather than resuming the old one.
 */

const KEY = 'installId';
const ONCE_KEY = 'onceFired';

/** A v4-shaped random id, from Math.random (no crypto module on RN by default). */
function randomId(): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 32; i++) out += hex[Math.floor(Math.random() * 16)];
  return [out.slice(0, 8), out.slice(8, 12), out.slice(12, 16), out.slice(16, 20), out.slice(20)].join('-');
}

/** The id if one exists. Never creates one — reading is not consent. */
export function peekInstallId(): string | null {
  const saved = loadTelemetryValue<string>(KEY);
  return typeof saved === 'string' && saved.length > 0 ? saved : null;
}

/**
 * The id, creating it if needed. ONLY call this behind the consent gate
 * (systems/telemetry/index.ts does); it is the one place an id is minted.
 */
export function ensureInstallId(): string {
  const existing = peekInstallId();
  if (existing) return existing;
  const id = randomId();
  saveTelemetryValue(KEY, id);
  return id;
}

/** Withdrawing consent: the id and every mark we kept alongside it. */
export function deleteInstallId(): void {
  deleteTelemetryValue(KEY);
  deleteTelemetryValue(ONCE_KEY);
  // Belt and braces: nothing else should be in this table, and if a future
  // key appears it should go too.
  clearTelemetryData();
}

/**
 * One-shot funnel events ("first_release" is only first once). Marks live
 * next to the id, so they are deleted with it — a player who turns analytics
 * off leaves nothing behind.
 */
export function hasFired(event: string): boolean {
  const fired = loadTelemetryValue<string[]>(ONCE_KEY);
  return Array.isArray(fired) && fired.includes(event);
}

export function markFired(event: string): void {
  const fired = loadTelemetryValue<string[]>(ONCE_KEY);
  const next = Array.isArray(fired) ? fired : [];
  if (next.includes(event)) return;
  next.push(event);
  saveTelemetryValue(ONCE_KEY, next);
}
