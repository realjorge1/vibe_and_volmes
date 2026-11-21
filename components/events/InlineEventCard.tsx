import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { EventChoice, GameEvent } from '../../types/events';
import { SPACING, ifAnimated } from '../../constants/theme';
import { EventCard } from './EventCard';
import { MoveRow } from './MoveRow';
import { getTrait } from '../../data/identity/traits';
import { choiceCost } from '../../systems/events/eventEngine';

interface Props {
  event: GameEvent;
  availableChoices: EventChoice[];
  lockedChoices: EventChoice[];
  onChoose: (choiceId: string) => void;
  /** 1-based position in this week's inbox. */
  index: number;
  total: number;
}

const NOOP = () => {};

/**
 * The live item, rendered inline at the foot of the career column: one
 * scene holding what came in and the moves open to the artist. This is the
 * whole loop: the player never leaves the Deck to answer it, and the outcome
 * appears directly above the next one.
 */
export function InlineEventCard({
  event,
  availableChoices,
  lockedChoices,
  onChoose,
  index,
  total,
}: Props) {
  const moves = [
    ...availableChoices.map((choice) => ({ choice, locked: false })),
    ...lockedChoices.map((choice) => ({ choice, locked: true })),
  ];

  return (
    <Animated.View entering={ifAnimated(FadeInDown.duration(450).springify().damping(15))}>
      <EventCard event={event} progress={total > 1 ? `${index}/${total}` : undefined}>
        <View style={styles.moves}>
          {moves.map(({ choice, locked }, i) => {
            const trait = !locked && choice.requiresTrait ? getTrait(choice.requiresTrait) : undefined;
            return (
              <Animated.View
                key={choice.id}
                entering={ifAnimated(FadeInDown.delay(120 + i * 70).duration(380))}
              >
                <MoveRow
                  text={choice.text}
                  locked={locked}
                  onPress={locked ? NOOP : () => onChoose(choice.id)}
                  trait={trait ? { label: trait.label, color: trait.color } : undefined}
                  cost={choiceCost(choice)}
                />
              </Animated.View>
            );
          })}
        </View>
      </EventCard>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  moves: { gap: SPACING.sm, marginTop: SPACING.base },
});
