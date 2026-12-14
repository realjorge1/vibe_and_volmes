import type { StockPhoto } from '../../data/photos/photoPack';
import { ARTIST_FACES, ARTIST_LOOKS, type FaceBox } from '../../data/photos/artistPack';
import { illustratedPhotoByKey } from '../look/illustrated';

/**
 * The artist's face as the photo planners see it: the profile picture on the
 * artist's own accounts, and (only when it's a synthetic face) the photo fan
 * pages and stans post. Kept current by systems/look/portrait, so the pure
 * planners (scenes.ts) can read it without touching a store.
 *
 * A real photo of the player is only ever the artist's own avatar: it never
 * appears in anyone else's post, meme or screenshot (systems/social/protect).
 */

export interface ArtistLookState {
  photo: StockPhoto;
  /** Where the face sits, for tight avatar crops (null: use the photo's focus). */
  face: FaceBox | null;
  /** A real photo of the player (from their phone). */
  real: boolean;
}

let current: ArtistLookState | null = null;
let version = 0;
const listeners = new Set<() => void>();

/** Faces the crowd must never wear: the artist's own, and the parent an heir remembers. */
let reserved: ReadonlySet<string> = new Set();

export function setArtistLook(next: ArtistLookState | null, reservedFaces: readonly string[] = []): void {
  const same =
    (current?.photo.key ?? null) === (next?.photo.key ?? null) &&
    current?.real === next?.real &&
    reserved.size === reservedFaces.length &&
    reservedFaces.every((k) => reserved.has(k));
  if (same) return;
  current = next;
  reserved = new Set(reservedFaces);
  version++;
  for (const l of listeners) l();
}

export function artistLook(): ArtistLookState | null {
  return current;
}

/** The look other accounts may post: a synthetic face only, never the player's real photo. */
export function artistPhotoForPosts(): StockPhoto | null {
  return current && !current.real ? current.photo : null;
}

const LEGACY_LOOKS = new Set([...ARTIST_FACES, ...ARTIST_LOOKS].map((photo) => photo.key));
const CAST_BOX = new Map<string, FaceBox>(ARTIST_FACES.map((f) => [f.key, f.face]));

/** Where the face sits in a cast portrait (for tight avatar crops), or null. */
export function castFaceBox(key: string): FaceBox | null {
  return CAST_BOX.get(key) ?? null;
}

/** Resolve a saved illustrated look, or replace a legacy player photo with the current avatar. */
export function artistPhotoByKey(key: string): StockPhoto | null {
  return illustratedPhotoByKey(key) ?? (LEGACY_LOOKS.has(key) ? artistPhotoForPosts() : null);
}

export function isReservedFace(key: string): boolean {
  return reserved.has(key);
}

export function artistLookVersion(): number {
  return version;
}

export function subscribeArtistLook(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
