import '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import {
  analyzePhoto,
  photoSenseAvailable,
  preparePhotoSense,
  readCameraInfo,
} from '../../../modules/photo-sense';
import { prepareSense, readDevicePhoto, senseAvailable } from '../sense';

/**
 * Photo reading is Android + ML Kit, in a build that includes the module.
 * On iOS, in Expo Go, on a phone without Play services, or before the model
 * has downloaded, there is nothing to ask — and the game must still produce a
 * read for the comments, from the file's details and the caption.
 *
 * Same two cases as the notification module: absent, and present-but-throwing.
 */

test('with the module absent, every wrapper answers safely', async () => {
  assert.equal(photoSenseAvailable(), false, 'the test runner has no native module');
  assert.equal(await preparePhotoSense(), false, 'must resolve false, never reject');
  assert.equal(await analyzePhoto('file:///tmp/a.jpg'), null);
  assert.equal(await readCameraInfo('file:///tmp/a.jpg'), null);
});

test('with the module absent, a photo is still read from file and caption', async () => {
  assert.equal(senseAvailable(), false);
  prepareSense(); // must not throw with nothing to prepare

  const read = await readDevicePhoto(
    'file:///data/app/real-photos/real123456.jpg',
    { uri: 'file:///DCIM/Camera/IMG_20240101_120000.jpg', w: 3000, h: 4000 },
    'me and the dog at the studio'
  );
  assert.ok(read, 'a read is always produced');
  assert.equal(typeof read.kind, 'string');
  assert.ok(read.confidence >= 0 && read.confidence <= 1);
  assert.notEqual(read.via, 'vision', 'there is no vision read without the module');

  // No original file either (a stock pick): still a read, never a throw.
  const bare = await readDevicePhoto('file:///data/app/real-photos/real999999.jpg', null, '');
  assert.ok(bare);
  assert.equal(typeof bare.kind, 'string');
});

/** Re-require the module with a throwing native on a platform claiming Android. */
function withThrowingNative<T>(body: (mod: typeof import('../../../modules/photo-sense')) => T): T {
  const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
  const original = loader._load;
  const throwing = {
    prepare: () => Promise.reject(new Error('no play services')),
    analyze: () => Promise.reject(new Error('model missing')),
    camera: () => {
      throw new Error('boom');
    },
  };
  loader._load = function (request: string, ...rest: unknown[]) {
    if (request === 'expo') return { requireOptionalNativeModule: () => throwing };
    if (request === 'react-native') return { Platform: { OS: 'android', Version: 34 } };
    return original.call(this, request, ...rest);
  };
  const path = require.resolve('../../../modules/photo-sense');
  const cached = require.cache[path];
  delete require.cache[path];
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return body(require('../../../modules/photo-sense'));
  } finally {
    delete require.cache[path];
    if (cached) require.cache[path] = cached;
    loader._load = original;
  }
}

test('with a native module that throws, every wrapper still answers safely', async () => {
  const pending = withThrowingNative((mod) => {
    assert.equal(mod.photoSenseAvailable(), true, 'the module is present in this case');
    return Promise.all([
      mod.preparePhotoSense(),
      mod.analyzePhoto('file:///tmp/a.jpg'),
      mod.readCameraInfo('file:///tmp/a.jpg'),
    ]);
  });
  const [prepared, analyzed, camera] = await pending;
  assert.equal(prepared, false);
  assert.equal(analyzed, null);
  assert.equal(camera, null);
});

test('a native read that comes back not-ok is treated as no read', async () => {
  const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
  const original = loader._load;
  loader._load = function (request: string, ...rest: unknown[]) {
    if (request === 'expo') {
      return {
        requireOptionalNativeModule: () => ({
          prepare: () => Promise.resolve(false),
          // ok: false is how the native side reports "could not read this one".
          analyze: () => Promise.resolve({ ok: false }),
          camera: () => Promise.resolve({ ok: false }),
        }),
      };
    }
    if (request === 'react-native') return { Platform: { OS: 'android', Version: 34 } };
    return original.call(this, request, ...rest);
  };
  const path = require.resolve('../../../modules/photo-sense');
  const cached = require.cache[path];
  delete require.cache[path];
  let pending: Promise<unknown[]>;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../../../modules/photo-sense') as typeof import('../../../modules/photo-sense');
    pending = Promise.all([mod.analyzePhoto('file:///tmp/a.jpg'), mod.readCameraInfo('file:///tmp/a.jpg')]);
  } finally {
    delete require.cache[path];
    if (cached) require.cache[path] = cached;
    loader._load = original;
  }
  assert.deepEqual(await pending, [null, null]);
});
