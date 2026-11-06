import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export interface ChannelSpec {
  id: string;
  name: string;
  description: string;
}

/** A bundled photo (asset uri + subject) or a drawn monogram. */
export interface ImageSpec {
  uri?: string;
  focusX?: number;
  focusY?: number;
  text?: string;
  bg?: string;
  fg?: string;
}

export interface NotificationSpec {
  id: number;
  channelId: string;
  smallIcon: 'chirp' | 'vibegram' | 'toktalk' | 'pulsenews' | 'career';
  color?: string;
  title: string;
  body: string;
  subText?: string;
  largeIcon?: ImageSpec;
  picture?: ImageSpec;
  group?: string;
  link: string;
  whenMs?: number;
  summaryId?: number;
  summaryTitle?: string;
  summaryLines?: string[];
  summaryLink?: string;
}

interface PhoneNotificationsNative {
  areEnabled(): boolean;
  ensureChannels(channels: ChannelSpec[]): void;
  post(spec: NotificationSpec): Promise<void>;
  cancel(ids: number[]): void;
  cancelAll(): void;
}

/**
 * REAL NOTIFICATIONS, WHERE THERE ARE ANY.
 *
 * The native side is Android-only and only exists in a build that includes
 * this module. Everywhere else — iOS, web, Expo Go, an older build, the test
 * runner — there is no native module, and the game shows its own in-app
 * banner instead (systems/notifications/deliver).
 *
 * Nothing outside this file touches the native object. Every function below
 * answers safely when it is missing: no throw, no rejected promise, no
 * platform check at the call site. That is what keeps an iOS build honest —
 * the worst that happens there is that notifications quietly do nothing.
 */

const native: PhoneNotificationsNative | null =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<PhoneNotificationsNative>('PhoneNotifications') ?? null
    : null;

/** Can this build post real notifications at all? (Not whether the OS allows it.) */
export function notificationsAvailable(): boolean {
  return !!native;
}

/** Has the player allowed notifications at the OS level? False when we cannot know. */
export function areNotificationsEnabled(): boolean {
  if (!native) return false;
  try {
    return native.areEnabled() === true;
  } catch {
    return false;
  }
}

/** Register the app's channels. A no-op without the native module. */
export function ensureNotificationChannels(channels: ChannelSpec[]): boolean {
  if (!native) return false;
  try {
    native.ensureChannels(channels);
    return true;
  } catch {
    return false;
  }
}

/** Post one notification. Resolves false instead of rejecting when it could not. */
export async function postNotification(spec: NotificationSpec): Promise<boolean> {
  if (!native) return false;
  try {
    await native.post(spec);
    return true;
  } catch {
    return false;
  }
}

/** Take these notifications out of the shade. */
export function cancelNotifications(ids: readonly number[]): void {
  if (!native || ids.length === 0) return;
  try {
    native.cancel([...ids]);
  } catch {
    /* already gone */
  }
}

/** Clear everything this app posted. */
export function cancelAllNotifications(): void {
  if (!native) return;
  try {
    native.cancelAll();
  } catch {
    /* nothing posted */
  }
}
