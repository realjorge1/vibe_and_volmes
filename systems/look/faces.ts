import type { Gender } from '../../types/player';
import type { StockPhoto } from '../../data/photos/photoPack';
import { ARTIST_FACES, ARTIST_LOOKS, type ArtistFace, type ArtistLook, type FaceBox } from '../../data/photos/artistPack';
import { peopleByKey } from '../visuals/people';
import { hashOf } from '../visuals/photoIndex';

/**
 * THE ARTIST'S FACE (pure).
 *
 * The player picks their artist's face from a cast of synthetic portraits
 * (data/photos/artistPack: people-pack faces, all generated, never a real
 * person). Each era wears the same face with its own look: hair, clothes and
 * setting change, the person doesn't. An era whose look hasn't been made yet
 * shows the plain portrait.
 */

export type { ArtistFace, ArtistLook, FaceBox };

export type FaceGender = 'woman' | 'man';

export function faceGender(g: Gender): FaceGender | null {
  return g === 'male' ? 'man' : g === 'female' ? 'woman' : null;
}

const BY_KEY = new Map(ARTIST_FACES.map((f) => [f.key, f]));
const LOOKS = new Map(ARTIST_LOOKS.map((l) => [`${l.of}:${l.aesthetic}`, l]));

export function faceByKey(key: string | null | undefined): ArtistFace | null {
  return key ? (BY_KEY.get(key) ?? null) : null;
}

/** Everyone the player can be, for a gender (a nonbinary artist can be anyone). */
export function castFor(gender: Gender): readonly ArtistFace[] {
  const g = faceGender(gender);
  return g ? ARTIST_FACES.filter((f) => f.gender === g) : ARTIST_FACES;
}

function shuffled(list: readonly ArtistFace[], seed: string): ArtistFace[] {
  return [...list].sort((a, b) => hashOf(`${seed}:${a.key}`) - hashOf(`${seed}:${b.key}`) || a.key.localeCompare(b.key));
}

export interface PageOpts {
  /** Heritage group to show first (an heir looks like family). */
  prefer?: string;
  /** Faces never offered (the parent's own face, say). */
  avoid?: readonly string[];
}

/**
 * One page of faces for the picker: the cast in a seeded shuffle, `size` at
 * a time. "Shuffle" asks for the next page; it wraps around, so the player
 * can keep going.
 */
export function facePage(gender: Gender, seed: string, page: number, size = 6, opts: PageOpts = {}): ArtistFace[] {
  const avoid = new Set(opts.avoid ?? []);
  const pool = castFor(gender).filter((f) => !avoid.has(f.key));
  if (pool.length === 0) return [];
  const order = shuffled(pool, seed);
  if (opts.prefer) {
    order.sort((a, b) => Number(b.origin === opts.prefer) - Number(a.origin === opts.prefer));
  }
  const n = Math.min(size, order.length);
  const pages = Math.ceil(order.length / n);
  const start = (((page % pages) + pages) % pages) * n;
  const out = order.slice(start, start + n);
  // The last page tops up from the front, so every page is full.
  return out.length < n ? [...out, ...order.slice(0, n - out.length)] : out;
}

/** How many different pages "Shuffle" walks through before it repeats. */
export function pageCount(gender: Gender, size = 6, opts: PageOpts = {}): number {
  const avoid = new Set(opts.avoid ?? []);
  const n = castFor(gender).filter((f) => !avoid.has(f.key)).length;
  return n === 0 ? 0 : Math.ceil(n / Math.min(size, n));
}

/** "Randomize me": any face of the gender. */
export function randomFace(gender: Gender, rnd: () => number, avoid: readonly string[] = []): string | null {
  const pool = castFor(gender).filter((f) => !avoid.includes(f.key));
  return pool.length > 0 ? pool[Math.floor(rnd() * pool.length) % pool.length].key : null;
}

/** The face a save from before faces gets: stable for that player. */
export function defaultFace(playerId: string, gender: Gender): string | null {
  const pool = castFor(gender);
  if (pool.length === 0) return null;
  return pool[hashOf(`face:${playerId}`) % pool.length].key;
}

/**
 * Faces for an heir: someone new (never the parent's face) who could be
 * family (the parent's heritage group first).
 */
export function heirFaces(gender: Gender, parentKey: string | null | undefined, seed: string, page = 0, size = 6): ArtistFace[] {
  const parent = faceByKey(parentKey);
  return facePage(gender, seed, page, size, { prefer: parent?.origin, avoid: parent ? [parent.key] : [] });
}

// --- Looks ------------------------------------------------------------------------------

/** The plain portrait (the face as picked). */
export function portraitPhoto(key: string | null | undefined): StockPhoto | null {
  return faceByKey(key) ? peopleByKey(key) : null;
}

/** The face in an era look, or null when that look hasn't been made. */
export function lookPhoto(key: string | null | undefined, aesthetic: string | null | undefined): ArtistLook | null {
  return key && aesthetic ? (LOOKS.get(`${key}:${aesthetic}`) ?? null) : null;
}

export function hasLook(key: string | null | undefined, aesthetic: string | null | undefined): boolean {
  return lookPhoto(key, aesthetic) !== null;
}

/** Era looks made for a face. */
export function looksOf(key: string | null | undefined): string[] {
  return key ? ARTIST_LOOKS.filter((l) => l.of === key).map((l) => l.aesthetic) : [];
}

export interface ShownPhoto {
  photo: StockPhoto;
  /** Where the face sits in this photo (null: unknown, crop to the photo's focus). */
  face: FaceBox | null;
  /** True when this is an era look, not the plain portrait. */
  eraLook: boolean;
}

/** What the artist looks like in an era: its look if made, else the plain portrait. */
export function shownPhoto(key: string | null | undefined, aesthetic: string | null | undefined): ShownPhoto | null {
  const look = lookPhoto(key, aesthetic);
  if (look) return { photo: look, face: look.face, eraLook: true };
  const base = portraitPhoto(key);
  const f = faceByKey(key);
  return base && f ? { photo: base, face: f.face, eraLook: false } : null;
}

// --- Crops ------------------------------------------------------------------------------

export interface CropRect {
  width: number;
  height: number;
  left: number;
  top: number;
}

/**
 * Where to draw a photo inside a box so the face is the subject: the
 * hairline-to-chin height fills `fill` of the box height (avatars ~0.5,
 * hero cards ~0.3), centred a touch above the face so hair stays in. The
 * photo always covers the box.
 */
export function faceCrop(photo: { w: number; h: number }, face: FaceBox, boxW: number, boxH: number, fill = 0.5): CropRect {
  const aspect = photo.w / Math.max(1, photo.h);
  const [cx, cy, fh] = face;
  let height = Math.max((boxH * fill) / Math.max(0.05, fh), boxH, boxW / aspect);
  let width = height * aspect;
  if (width < boxW) {
    width = boxW;
    height = width / aspect;
  }
  const left = Math.min(0, Math.max(boxW - width, boxW / 2 - cx * width));
  const top = Math.min(0, Math.max(boxH - height, boxH / 2 - (cy - fh * 0.1) * height));
  return { width, height, left, top };
}

/**
 * Where a photo with no known face lands in a box: covering it, aimed at the
 * photo's own focus point. The same crop expo-image does with contentFit
 * "cover", worked out in numbers so a shader can draw it too.
 */
export function coverRect(photo: { w: number; h: number; focus: readonly [number, number] }, boxW: number, boxH: number): CropRect {
  const scale = Math.max(boxW / Math.max(1, photo.w), boxH / Math.max(1, photo.h));
  const width = photo.w * scale;
  const height = photo.h * scale;
  const left = Math.min(0, Math.max(boxW - width, boxW / 2 - photo.focus[0] * width));
  const top = Math.min(0, Math.max(boxH - height, boxH / 2 - photo.focus[1] * height));
  return { width, height, left, top };
}
