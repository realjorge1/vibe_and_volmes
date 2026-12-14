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
import { currentLook } from './portrait';


const CAPTIONS: readonly string[] = [
  'the {era} era starts now.',
  '{era}. new chapter.',
  'welcome to the {era} era',
  'new era. {era} 🖤',
  'it’s {era} season.',
];

export function revealEraLook(_previous: Era | null, era: Era): void {
  const player = usePlayerStore.getState().player;
  if (!player) return;
  const week = useGameStore.getState().week;
  const look = currentLook()?.photo;

  if (look) {
    const label = getAesthetic(era.aesthetic)?.label ?? 'New';
    useCeremonyStore.getState().enqueue({
      id: `look-${era.id}`,
      kind: 'look',
      week,
      title: `The ${era.name} era`,
      subtitle: `${label} look`,
      line: 'Your new era starts here.',
      color: era.color,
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
