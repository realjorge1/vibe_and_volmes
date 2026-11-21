import { Directory, File, Paths } from 'expo-file-system';
import { SONGS_DIR } from '../../constants/audioConfig';
import { getBeat } from '../../data/beats/beatCatalog';
import type { VocalRecording, MixSettings, TuneLevel } from '../../types/audio';
import { vocalSession } from './activeSession';
import { DEFAULT_SETTINGS, type VocalSettings } from './vocalSession';
import { encodeWav } from './wav';

/**
 * The finished song as one real file: your voice on the beat you chose, mixed
 * and printed. This is what plays under Released Songs and what saves to your
 * phone. It needs the native audio engine, so a build without one (Expo Go)
 * plays the beat and the vocal side by side instead (see useSongPlayer).
 *
 * It runs on the JS thread and a 100-second song is about 18 MB of WAV, so it's
 * done once, right after release, and never again.
 */

export interface MasterInput {
  songId: string;
  beatId: string | null;
  take: VocalRecording | null;
  tune?: TuneLevel;
  lock?: boolean;
  mix?: Partial<MixSettings> | null;
}

/** Longest a render is allowed before the song falls back to side-by-side playback. */
const RENDER_LIMIT_MS = 60_000;

function mastersDir(): Directory {
  const dir = new Directory(Paths.document, SONGS_DIR, 'masters');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

async function render(input: MasterInput): Promise<string | null> {
  const session = vocalSession();
  const beat = getBeat(input.beatId);
  if (!session || !beat || !input.take) return null;

  await session.prepare({ id: input.take.id, uri: input.take.uri, sync: input.take.sync });
  const settings: VocalSettings = {
    ...DEFAULT_SETTINGS,
    tune: input.tune ?? 'off',
    lock: input.lock ?? true,
    mix: input.mix ?? null,
  };
  try {
    await session.ensureTune(settings.tune);
  } catch {
    settings.tune = 'off';
  }

  const { song } = await session.render(beat, settings);
  const bytes = encodeWav([song.getChannelData(0), song.getChannelData(1)], session.sampleRate);
  const file = new File(mastersDir(), `${input.songId}.wav`);
  if (file.exists) file.delete();
  file.create();
  file.write(bytes);
  return file.uri;
}

/** The file's uri, or null if this build or this song can't make one. Never throws. */
export async function renderMaster(input: MasterInput): Promise<string | null> {
  try {
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), RENDER_LIMIT_MS));
    return await Promise.race([render(input), timeout]);
  } catch {
    return null;
  }
}
