import '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import {
  areNotificationsEnabled,
  cancelAllNotifications,
  cancelNotifications,
  ensureNotificationChannels,
  notificationsAvailable,
  postNotification,
  type NotificationSpec,
} from '../../../modules/phone-notifications';
import { clearAppFromShade, clearShade, nativeNotificationsOn } from '../deliver';
import { askNotificationPermissionOnce, requestNotificationPermission } from '../open';

/**
 * The notification module is Android-only, and only exists in a build that
 * includes it. Everywhere else — iOS, web, Expo Go, an older build, this test
 * runner — every wrapper has to answer safely rather than throw or reject,
 * because the callers are fire-and-forget: a rejected promise in the weekly
 * tick would take the week with it.
 *
 * Two cases, because they fail differently:
 *   1. the module is ABSENT (what iOS and Expo Go see)
 *   2. the module is PRESENT but every call throws (a half-broken build, or
 *      Android refusing a channel)
 */

const SPEC: NotificationSpec = {
  id: 1,
  channelId: 'vv.chirp',
  smallIcon: 'chirp',
  title: 'A title',
  body: 'A body',
  link: 'vibeandvolumes://notification?id=x',
};

test('with the module absent, every wrapper answers safely', async () => {
  assert.equal(notificationsAvailable(), false, 'the test runner has no native module');
  assert.equal(areNotificationsEnabled(), false);
  assert.equal(ensureNotificationChannels([{ id: 'c', name: 'C', description: 'd' }]), false);
  assert.equal(await postNotification(SPEC), false, 'must resolve false, never reject');
  // Void wrappers must simply not throw.
  cancelNotifications([1, 2, 3]);
  cancelNotifications([]);
  cancelAllNotifications();
});

test('with the module absent, delivery falls back instead of failing', async () => {
  assert.equal(nativeNotificationsOn(), false);
  clearAppFromShade('chirper');
  clearShade();
  // The permission helpers are called on first launch and from Settings.
  assert.equal(await requestNotificationPermission(), false);
  await askNotificationPermissionOnce();
});

/**
 * Re-require the module with a native object that throws on every call, and
 * on a platform that claims to be Android, so the guards inside the wrappers
 * are the only thing standing between the caller and the exception.
 */
function withThrowingNative<T>(body: (mod: typeof import('../../../modules/phone-notifications')) => T): T {
  const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
  const original = loader._load;
  const throwing = {
    areEnabled: () => {
      throw new Error('boom');
    },
    ensureChannels: () => {
      throw new Error('boom');
    },
    post: () => Promise.reject(new Error('boom')),
    cancel: () => {
      throw new Error('boom');
    },
    cancelAll: () => {
      throw new Error('boom');
    },
  };
  loader._load = function (request: string, ...rest: unknown[]) {
    if (request === 'expo') return { requireOptionalNativeModule: () => throwing };
    if (request === 'react-native') return { Platform: { OS: 'android', Version: 34 } };
    return original.call(this, request, ...rest);
  };
  const path = require.resolve('../../../modules/phone-notifications');
  const cached = require.cache[path];
  delete require.cache[path];
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return body(require('../../../modules/phone-notifications'));
  } finally {
    delete require.cache[path];
    if (cached) require.cache[path] = cached;
    loader._load = original;
  }
}

test('with a native module that throws, every wrapper still answers safely', async () => {
  const promises = withThrowingNative((mod) => {
    assert.equal(mod.notificationsAvailable(), true, 'the module is present in this case');
    assert.equal(mod.areNotificationsEnabled(), false, 'a throwing areEnabled reads as "not allowed"');
    assert.equal(mod.ensureNotificationChannels([{ id: 'c', name: 'C', description: 'd' }]), false);
    // No throw from the void wrappers.
    mod.cancelNotifications([1]);
    mod.cancelAllNotifications();
    // Resolve the rejected post inside the patched window, then assert outside.
    return mod.postNotification(SPEC);
  });
  assert.equal(await promises, false, 'a rejected native post must resolve false');
});
