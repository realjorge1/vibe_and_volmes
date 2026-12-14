import type { Player } from '../../types/player';
import type { StockPhoto } from '../../data/photos/photoPack';
import type { FaceBox } from '../../data/photos/artistPack';
import { usePlayerStore } from '../../store/playerStore';
import { useIdentityStore } from '../../store/identityStore';
import { usePeopleStore } from '../../store/peopleStore';
import { setArtistLook } from '../visuals/artist';
import { defaultFace } from './faces';
import { DEFAULT_APPEARANCE, illustratedPhoto } from './illustrated';
import { studioPortrait, STUDIO_FACE } from './studioPortrait';

/** The illustrated artist portrait shared by the game UI and social photo planners. */

export interface CurrentLook {
  photo: StockPhoto;
  /** Where the face sits (null for a real photo: crop to its centre). */
  face: FaceBox | null;
  /** The player's own photo from their phone. */
  real: boolean;
  /** Legacy cast identifier used by the simulation. */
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

export type LookSubject = Pick<Player, 'id' | 'gender' | 'portraitId' | 'selfie' | 'appearance'>;

/** The look for a player in an era (pure over its inputs). */
export function lookFor(player: LookSubject, aesthetic: string | null): CurrentLook | null {
  const faceKey = faceKeyOf(player);
  const illustrated = illustratedPhoto(player.appearance) ?? illustratedPhoto(DEFAULT_APPEARANCE);
  return illustrated ? { photo: studioPortrait(illustrated), face: STUDIO_FACE, real: false, faceKey, aesthetic, eraLook: false } : null;
}

/** The look worn now: the era's, or the one picked at creation before the first era. */
export function currentAesthetic(): string | null {
  return useIdentityStore.getState().currentEra()?.aesthetic ?? usePlayerStore.getState().player?.startLook ?? null;
}

export function currentLook(): CurrentLook | null {
  const player = usePlayerStore.getState().player;
  return player ? lookFor(player, currentAesthetic()) : null;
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

// Keep the planners current: any change to the artist, their era or their family.
usePlayerStore.subscribe(syncArtistLook);
useIdentityStore.subscribe(syncArtistLook);
usePeopleStore.subscribe(syncArtistLook);
