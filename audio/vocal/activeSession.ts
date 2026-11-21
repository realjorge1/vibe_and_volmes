import { Asset } from 'expo-asset';
import { loadAudioApi } from './engine';
import { VocalSession, type SessionApi, type SessionDeps } from './vocalSession';

/** Where a bundled asset ended up, for when the engine can't open one directly. */
export async function localAssetUri(id: number): Promise<string | null> {
  const asset = Asset.fromModule(id);
  await asset.downloadAsync();
  return asset.localUri ?? asset.uri ?? null;
}

/** A session wired to the real engine, or null in a build without one. */
export function createVocalSession(extra: Pick<SessionDeps, 'onTiming'> = {}): VocalSession | null {
  const api = loadAudioApi();
  if (!api) return null;
  return new VocalSession({ api: api as unknown as SessionApi, assetUri: localAssetUri, ...extra });
}

let active: VocalSession | null = null;

/**
 * The song in progress. Screens can't pass something this size between them, and
 * the booth, the Swipe and a run-through all work on the same one.
 */
export function vocalSession(): VocalSession | null {
  if (!active) active = createVocalSession();
  return active;
}

/** The song in progress if there is one. For cleanups, which must not start a new one. */
export function currentVocalSession(): VocalSession | null {
  return active;
}

/** Done with the song: stop the sound and let the memory go. */
export function releaseVocalSession() {
  active?.dispose();
  active = null;
}
