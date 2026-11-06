import type { DiscourseLook } from '../drama/discourse';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useIdentityStore } from '../../store/identityStore';
import { useStatusStore } from '../../store/statusStore';
import { getAesthetic } from '../../data/eras/eraStyles';
import { liveTeamEffects } from '../team/teamActions';
import { pieceFor, styleScore, type StyleRead } from './style';
import { lookPhoto } from './faces';
import { faceKeyOf } from './portrait';

/**
 * The wardrobe and the look as the rest of the game reads them (store glue
 * over the pure style engine): the style score right now, what the artist is
 * wearing, and what the internet sees (a fresh era look, the fit, and
 * whether the portrait is a real photo of the player).
 */

/** A new era look stays the talk of the internet for this many weeks. */
export const LOOK_FRESH_WEEKS = 6;
/** Below this, an outfit isn't worth naming in a post. */
const NAMEABLE_STYLE = 4;

export function wardrobeRead(): StyleRead {
  const status = useStatusStore.getState();
  return styleScore({
    owned: status.owned.map((o) => o.itemId),
    aesthetic: useIdentityStore.getState().currentEra()?.aesthetic ?? null,
    stylist: liveTeamEffects().carpetEdge > 0,
    wearing: status.wearing,
  });
}

/** Pick what to wear (null: let the wardrobe choose for the era). */
export function wearOutfit(id: string | null): void {
  useStatusStore.getState().setWearing(id);
  useStatusStore.getState().save();
}

/** How the internet sees the artist's look this week. */
export function discourseLook(): DiscourseLook | undefined {
  const player = usePlayerStore.getState().player;
  if (!player) return undefined;
  const era = useIdentityStore.getState().currentEra();
  const week = useGameStore.getState().week;
  const read = wardrobeRead();
  const fit = read.fit && read.fit.wardrobe.style >= NAMEABLE_STYLE ? pieceFor(read.fit, player.gender) : null;
  const look = era && !player.selfie ? lookPhoto(faceKeyOf(player), era.aesthetic) : null;
  return {
    label: era ? (getAesthetic(era.aesthetic)?.label.toLowerCase() ?? null) : null,
    era: era?.name ?? null,
    fresh: !!era && week - era.startedWeek < LOOK_FRESH_WEEKS,
    fit,
    realFace: !!player.selfie,
    photo: look?.key ?? null,
  };
}
