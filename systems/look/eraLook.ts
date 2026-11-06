import type { Era } from '../../types/identity';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useSocialStore } from '../../store/socialStore';
import { useMusicStore } from '../../store/musicStore';
import { useCeremonyStore } from '../../store/ceremonyStore';
import { getAesthetic } from '../../data/eras/eraStyles';
import { createAuthored } from '../social/authored';
import { playerAccount } from '../social/playerAccount';
import { reactToNewLook } from '../drama/publish';
import { hasLook, lookPhoto } from './faces';
import { faceKeyOf } from './portrait';

/**
 * A NEW ERA, A NEW LOOK (store glue).
 *
 * Starting an era changes the portrait on its own (it is derived from the
 * era's look, systems/look/portrait). This is everything around it: the
 * reveal (a ceremony), the artist posting the new look, and the internet's
 * first reactions. With a real photo of the player as the portrait there is
 * no generated look to reveal or post; the internet only says kind things
 * about the new era (systems/drama/discourse).
 */

const CAPTIONS: readonly string[] = [
  'the {era} era starts now.',
  '{era}. new chapter.',
  'welcome to the {era} era',
  'new era. {era} 🖤',
  'it’s {era} season.',
];

export function revealEraLook(previous: Era | null, era: Era): void {
  const player = usePlayerStore.getState().player;
  if (!player) return;
  const week = useGameStore.getState().week;
  const faceKey = faceKeyOf(player);
  const look = player.selfie ? null : lookPhoto(faceKey, era.aesthetic);

  if (look && faceKey) {
    const label = getAesthetic(era.aesthetic)?.label ?? 'New';
    useCeremonyStore.getState().enqueue({
      id: `look-${era.id}`,
      kind: 'look',
      week,
      title: `The ${era.name} era`,
      subtitle: `${label} look`,
      line: 'Same face. New hair, new clothes, new everything. The internet is already zooming in.',
      color: era.color,
      look: { faceKey, from: previous && hasLook(faceKey, previous.aesthetic) ? previous.aesthetic : null, to: era.aesthetic },
    });

    // The artist posts it first.
    const caption = CAPTIONS[week % CAPTIONS.length].replace(/\{era\}/g, era.name);
    const account = playerAccount(player, 'flashpic', useMusicStore.getState().discography).account;
    const post = createAuthored('flashpic', account, caption, week, {
      kind: 'image',
      description: `📸 the ${era.name} era look`,
      scene: `artist:${look.key}`,
    });
    useSocialStore.getState().addAuthored(post);
  }

  reactToNewLook(3);
}
