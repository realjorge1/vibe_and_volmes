import type { AudioRecorder } from 'react-native-audio-api';
import type { AudioApi } from './engine';

/** Shown when the mic is refused. The screen offers the way to Settings when it sees this. */
export const MIC_REFUSED = 'The studio needs your microphone. Allow it in Settings, then try again.';

/**
 * The mic. A take is written straight to a file, and the live level comes in
 * chunks on the side for the meter. Kept off the old expo-audio recorder so the
 * take's raw sound is available and the engine that records is the one that plays.
 */
export class TakeRecorder {
  private recorder: AudioRecorder | null = null;

  constructor(private readonly api: AudioApi) {}

  /** Returns a message to show, or null once the mic is rolling. */
  async start(onLevel: (peak: number) => void, onFailure?: (message: string) => void): Promise<string | null> {
    const { AudioManager, AudioRecorder: Recorder, FileFormat, FileDirectory, FilePreset } = this.api;
    const permission = await AudioManager.requestRecordingPermissions();
    if (permission !== 'Granted') return MIC_REFUSED;
    try {
      AudioManager.setAudioSessionOptions({
        iosCategory: 'playAndRecord',
        iosMode: 'default',
        iosOptions: ['defaultToSpeaker', 'allowBluetoothA2DP'],
      });
      await AudioManager.setAudioSessionActivity(true);
    } catch {
      // Session setup matters on iOS; Android carries on without it.
    }

    const recorder = new Recorder();
    const shared = { channelCount: 1, directory: FileDirectory.Cache, subDirectory: 'Takes', fileNamePrefix: 'take' };
    // A compact file first, since a song keeps its take. WAV if this phone can't encode that.
    let file = recorder.enableFileOutput({ ...shared, format: FileFormat.M4A, preset: FilePreset.High });
    if (file.status === 'error') {
      file = recorder.enableFileOutput({ ...shared, format: FileFormat.Wav, preset: FilePreset.Medium });
    }
    if (file.status === 'error') return file.message;

    recorder.onAudioReady({ sampleRate: 16000, bufferLength: 1600, channelCount: 1 }, ({ buffer }) => {
      const data = buffer.getChannelData(0);
      let peak = 0;
      for (let i = 0; i < data.length; i++) {
        const v = data[i] < 0 ? -data[i] : data[i];
        if (v > peak) peak = v;
      }
      onLevel(peak);
    });
    recorder.onError((event) => onFailure?.(event.message));

    const started = recorder.start();
    if (started.status === 'error') return started.message;
    this.recorder = recorder;
    return null;
  }

  /** The finished take's file, or a message. */
  stop(): { path: string; durationSec: number } | { error: string } {
    const recorder = this.recorder;
    this.recorder = null;
    if (!recorder) return { error: 'Nothing was recording.' };
    const result = recorder.stop();
    recorder.clearOnAudioReady();
    recorder.clearOnError();
    if (result.status === 'error') return { error: result.message };
    const path = result.paths[0];
    return path ? { path, durationSec: result.duration } : { error: 'The recording saved no file.' };
  }

  cancel() {
    try {
      this.recorder?.stop();
      this.recorder?.clearOnAudioReady();
      this.recorder?.clearOnError();
    } catch {
      // Already stopped.
    }
    this.recorder = null;
  }
}
