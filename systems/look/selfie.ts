import { Directory, File, Paths } from 'expo-file-system';
import type { PlayerSelfie } from '../../types/player';
import { usePlayerStore } from '../../store/playerStore';
import { copyExists, deleteCopy, importPhoto, type DeviceAsset } from '../social/deviceGallery';
import { registerRealPhotos, unregisterRealPhoto } from '../social/realPhotos';

/**
 * A REAL PHOTO OF THE PLAYER AS THE ARTIST (native glue).
 *
 * Optional: the player can pick a photo of themselves from their phone's
 * gallery (the same permission flow as posting, systems/social/deviceGallery)
 * and the artist wears it as their portrait. The private copy lives in its
 * own folder, apart from posted photos (whose unused copies get cleaned up),
 * and never leaves the phone: no AI, no sync, no sharing.
 *
 * It is registered as a real photo, so the protection engine
 * (systems/social/protect) knows it; and while it is the portrait, nothing
 * about the artist's looks can be negative (systems/look/realFace).
 */

const DIRNAME = 'portrait';

function portraitDir(): Directory {
  const dir = new Directory(Paths.document, DIRNAME);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

function register(s: PlayerSelfie): void {
  registerRealPhotos([{ key: s.key, uri: s.uri, w: s.w, h: s.h, at: s.at }]);
}

/** Copy the picked photo into the portrait folder and make it the artist's face. */
export async function chooseSelfie(asset: DeviceAsset): Promise<PlayerSelfie | null> {
  const photo = await importPhoto(asset);
  if (!photo) return null;
  let uri = photo.uri;
  try {
    const dest = new File(portraitDir(), `${photo.key}.jpg`);
    if (dest.exists) dest.delete();
    new File(photo.uri).move(dest);
    uri = dest.uri;
  } catch {
    // Left where it was: still private, still on the phone.
  }
  const selfie: PlayerSelfie = { key: photo.key, uri, w: photo.w, h: photo.h, at: photo.at };
  const old = usePlayerStore.getState().player?.selfie;
  if (old) forget(old);
  register(selfie);
  usePlayerStore.getState().setLook({ selfie });
  return selfie;
}

function forget(s: PlayerSelfie): void {
  unregisterRealPhoto(s.key);
  deleteCopy(s.uri);
}

/** Back to the artist's own (synthetic) face; the private copy is deleted. */
export function clearSelfie(): void {
  const s = usePlayerStore.getState().player?.selfie;
  if (s) forget(s);
  usePlayerStore.getState().setLook({ selfie: null });
}

/**
 * On load: re-register the photo, or drop it if the copy is gone. Call after
 * the real-photo store loads (it resets the registry).
 */
export function restoreSelfie(): void {
  const s = usePlayerStore.getState().player?.selfie;
  if (!s) return;
  if (copyExists(s.uri)) register(s);
  else usePlayerStore.getState().setLook({ selfie: null });
}

/** A life ends: the next artist is someone else, so the photo goes too. */
export function deletePortraitFiles(): void {
  const s = usePlayerStore.getState().player?.selfie;
  if (s) unregisterRealPhoto(s.key);
  try {
    const dir = new Directory(Paths.document, DIRNAME);
    if (!dir.exists) return;
    for (const entry of dir.list()) {
      if (entry instanceof File) {
        try {
          entry.delete();
        } catch {
          /* skip */
        }
      }
    }
  } catch {
    /* best effort */
  }
}
