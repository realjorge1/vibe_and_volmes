import type { Player } from '../../types/player';
import type { StockPhoto } from '../../data/photos/photoPack';
import type { FaceBox } from '../../data/photos/artistPack';
import { usePlayerStore } from '../../store/playerStore';
import { useIdentityStore } from '../../store/identityStore';
import { usePeopleStore } from '../../store/peopleStore';
import { setArtistLook } from '../visuals/artist';
import { asStockPhoto } from '../social/realPhotos';
import { defaultFace, shownPhoto } from './faces';

/**
 * The artist's portrait right now (store glue): their era look, the plain
 * portrait before their first era, or a real photo of the player if they
 * chose one. Every screen that shows the artist reads it from here (or
 * through components/look/ArtistPortrait), and the photo planners get it
 * through systems/visuals/artist.
 */

export interface CurrentLook {
  photo: StockPhoto;
  /** Where the face sits (null for a real photo: crop to its centre). */
  face: FaceBox | null;
  /** The player's own photo from their phone. */
  real: boolean;
  /** The synthetic face behind it (kept even while a real photo is shown). */
  faceKey: string | null;
  /** The era look being worn (aesthetic id), if any. */
  aesthetic: string | null;
  /** The era's own look photo (false: the plain portrait, or a real photo). */
  eraLook: boolean;
}

/** The synthetic face of a player (saves from before faces get a stable one). */
export function faceKeyOf(player: Pick<Player, 'id' | 'gender' | 'portraitId'>): string | null {
  return player.portraitId ?? defaultFace(player.id, player.gender);
}

export type LookSubject = Pick<Player, 'id' | 'gender' | 'portraitId' | 'selfie'>;

/** The look for a player in an era (pure over its inputs). */
export function lookFor(player: LookSubject, aesthetic: string | null): CurrentLook | null {
  const faceKey = faceKeyOf(player);
  if (player.selfie) {
    return { photo: asStockPhoto(player.selfie), face: null, real: true, faceKey, aesthetic, eraLook: false };
  }
  const shown = shownPhoto(faceKey, aesthetic);
  if (!shown) return null;
  return { photo: shown.photo, face: shown.face, real: false, faceKey, aesthetic, eraLook: shown.eraLook };
}

/** The look worn now: the era's, or the one picked at creation before the first era. */
export function currentAesthetic(): string | null {
  return useIdentityStore.getState().currentEra()?.aesthetic ?? usePlayerStore.getState().player?.startLook ?? null;
}

export function currentLook(): CurrentLook | null {
  const player = usePlayerStore.getState().player;
  return player ? lookFor(player, currentAesthetic()) : null;
}

/** The portrait is a real photo of the player: nothing about their looks may be negative. */
export function hasRealFace(): boolean {
  return !!usePlayerStore.getState().player?.selfie;
}

/** Faces nobody else may wear: the artist's, and any family member who carries a face (an heir's parent). */
function reservedFaces(player: Player | null): string[] {
  const out: string[] = [];
  const own = player ? faceKeyOf(player) : null;
  if (own) out.push(own);
  for (const p of usePeopleStore.getState().people) {
    if (p.face?.startsWith('face:')) out.push(p.face.slice(5));
  }
  return out;
}

/** Push the current look to the photo planners (avatars, fan pages). */
export function syncArtistLook(): void {
  const player = usePlayerStore.getState().player;
  const look = player ? lookFor(player, currentAesthetic()) : null;
  setArtistLook(look ? { photo: look.photo, face: look.face, real: look.real } : null, reservedFaces(player));
}

/** A save from before faces: give the artist the face they'll keep. */
export function ensurePortrait(): void {
  const player = usePlayerStore.getState().player;
  if (!player || player.portraitId) return;
  const key = defaultFace(player.id, player.gender);
  if (key) usePlayerStore.getState().setLook({ portraitId: key });
}

// Keep the planners current: any change to the artist, their era or their family.
usePlayerStore.subscribe(syncArtistLook);
useIdentityStore.subscribe(syncArtistLook);
usePeopleStore.subscribe(syncArtistLook);
