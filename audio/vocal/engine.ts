/**
 * The native audio engine, loaded so a build without it degrades instead of
 * crashing. It only exists in a dev or release build, never Expo Go.
 */

export type AudioApi = typeof import('react-native-audio-api');

let cachedApi: AudioApi | null | undefined;
let usable: boolean | undefined;

/** The audio engine's module, or null when the package isn't there at all. */
export function loadAudioApi(): AudioApi | null {
  if (cachedApi !== undefined) return cachedApi;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedApi = require('react-native-audio-api') as AudioApi;
  } catch {
    cachedApi = null;
  }
  return cachedApi;
}

/** Can this build actually run the voice-first studio? Asks the native side once. */
export function voiceEngineAvailable(): boolean {
  if (usable !== undefined) return usable;
  const api = loadAudioApi();
  if (!api) {
    usable = false;
    return false;
  }
  try {
    // Constructing a context throws when the native side isn't linked in.
    const probe = new api.AudioContext();
    void probe.close();
    usable = true;
  } catch {
    usable = false;
  }
  return usable;
}
