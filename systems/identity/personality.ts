import { useGameStore } from '../../store/gameStore';
import { useIdentityStore } from '../../store/identityStore';
import { STARTER_TRAITS, STARTER_TRAIT_COUNT, getTrait } from '../../data/identity/traits';
import { grantTrait } from './traits';
import { traitTag } from './traitTags';

/**
 * "Who are you, really?" A new life doesn't ask for a personality before it
 * starts: the artist plays their first week first, then picks two traits on
 * the You screen. Anyone who never picks gets two from the world by
 * AUTO_PICK_WEEK: people decide who you are for you.
 */

/** On a life whose personality hasn't been chosen yet. */
export const PERSONALITY_PENDING_TAG = 'personality-pending';
/** The You screen starts asking from this week. */
export const ASK_FROM_WEEK = 2;
/** Past this week the world decides. */
export const AUTO_PICK_WEEK = 5;

export function personalityPending(tags: readonly string[] = useGameStore.getState().playerTags): boolean {
  return tags.includes(PERSONALITY_PENDING_TAG);
}

/** Starter traits that don't clash with one another or anything already held. */
export function compatible(ids: readonly string[], held: readonly string[]): boolean {
  const all = [...ids, ...held];
  return ids.every((id) => {
    const def = getTrait(id);
    return !all.some((other) => other !== id && (def?.conflicts?.includes(other) || getTrait(other)?.conflicts?.includes(id)));
  });
}

export type PersonalityResult = { ok: true } | { ok: false; reason: string };

/** The artist picks who they are. */
export function choosePersonality(ids: string[]): PersonalityResult {
  if (!personalityPending()) return { ok: false, reason: 'Already decided' };
  if (ids.length !== STARTER_TRAIT_COUNT) return { ok: false, reason: `Pick ${STARTER_TRAIT_COUNT}` };
  if (!ids.every((id) => STARTER_TRAITS.some((t) => t.id === id))) return { ok: false, reason: 'Unknown trait' };
  if (!compatible(ids, [])) return { ok: false, reason: 'Those two don’t go together' };
  settle(ids, false);
  return { ok: true };
}

/** Week transition: past the deadline, the world picks two that fit together. */
export function autoPickPersonality(week: number, rng: () => number = Math.random): boolean {
  if (!personalityPending() || week < AUTO_PICK_WEEK) return false;
  const held = useGameStore.getState().playerTags;
  for (let tries = 0; tries < 20; tries++) {
    const ids = [...STARTER_TRAITS]
      .sort(() => rng() - 0.5)
      .slice(0, STARTER_TRAIT_COUNT)
      .map((t) => t.id)
      .filter((id) => !held.includes(traitTag(id)));
    if (ids.length === STARTER_TRAIT_COUNT && compatible(ids, [])) {
      settle(ids, true);
      return true;
    }
  }
  useGameStore.getState().removeTag(PERSONALITY_PENDING_TAG);
  return false;
}

function settle(ids: string[], byTheWorld: boolean): void {
  for (const id of ids) grantTrait(id);
  const game = useGameStore.getState();
  game.removeTag(PERSONALITY_PENDING_TAG);
  const names = ids.map((id) => getTrait(id)?.label ?? id);
  const line = byTheWorld
    ? `You never said who you were, so people decided for you: ${names.join(' and ')}. It stuck.`
    : `You know who you are: ${names.join(' and ')}.`;
  for (const id of ids) useIdentityStore.getState().logTrait(game.week, id, line);
  game.addStoryLine(line, 'personal', 'identity:personality');
}
