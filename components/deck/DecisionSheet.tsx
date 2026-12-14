import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import type { EventChoice, GameEvent } from '../../types/events';
import type { ChoiceOutcome } from '../../hooks/useWeekEngine';
import { getTrait } from '../../data/identity/traits';
import { choiceCost } from '../../systems/events/eventEngine';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { EffectChips } from '../ui/EffectChips';
import { EventCard } from '../events/EventCard';
import { MoveRow } from '../events/MoveRow';
import { ComeBackNote } from '../identity/ComeBackNote';
import { LAND, gSpring, gTiming, motionOn, useRiseIn } from '../motion/gameMotion';

interface Props {
  visible: boolean;
  /** The decision in front of the artist now (the next one, once one is answered). */
  event: GameEvent | null;
  index: number;
  total: number;
  availableChoices: EventChoice[];
  lockedChoices: EventChoice[];
  onChoose: (choiceId: string) => ChoiceOutcome | null;
  onClose: () => void;
}

const NOOP = () => {};

/** The verdict that lands on an outcome, from what the numbers did. */
const VERDICT: Record<ChoiceOutcome['tone'], { word: string; color: string }> = {
  great: { word: 'Big move!', color: COLORS.gold },
  good: { word: 'Good call', color: COLORS.positive },
  bad: { word: 'That hurt', color: COLORS.negative },
  none: { word: 'Noted', color: COLORS.text },
};

const OUT_MS = 180;

/**
 * A decision, picked up off the table: the card opens over the Deck with
 * its story and the moves. Pick one and the outcome lands right there, with
 * what it did in numbers; then on to the next one, or back to the table.
 * The Deck's numbers wait under it and count when it closes.
 */
export function DecisionSheet(props: Props) {
  // The body mounts with each opening, so every visit starts fresh.
  return (
    <Modal visible={props.visible} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={props.onClose}>
      {props.visible ? <SheetBody {...props} /> : null}
    </Modal>
  );
}

function SheetBody({ event, index, total, availableChoices, lockedChoices, onChoose, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [outcome, setOutcome] = useState<ChoiceOutcome | null>(null);
  /** Something was answered on this visit: what follows rises in. */
  const [answeredAny, setAnsweredAny] = useState(false);
  /** The decision already answered (a double tap must not answer the next one too). */
  const answered = useRef<string | null>(null);
  const scrim = useSharedValue(motionOn() ? 0 : 1);
  const rise = useSharedValue(motionOn() ? 0 : 1);

  useEffect(() => {
    scrim.set(gTiming(1, 220));
    rise.set(gTiming(1, 340));
  }, [scrim, rise]);

  const close = () => {
    if (!motionOn()) {
      onClose();
      return;
    }
    scrim.set(gTiming(0, OUT_MS));
    rise.set(gTiming(0, OUT_MS));
    setTimeout(onClose, OUT_MS);
  };

  const choose = (choiceId: string) => {
    if (!event || answered.current === event.id) return;
    answered.current = event.id;
    const result = onChoose(choiceId);
    setAnsweredAny(true);
    if (result) setOutcome(result);
  };

  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));
  const sheetStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, rise.get() * 1.6),
    transform: [{ translateY: (1 - rise.get()) * 56 }],
  }));

  const moves = [
    ...availableChoices.map((choice) => ({ choice, locked: false })),
    ...lockedChoices.map((choice) => ({ choice, locked: true })),
  ];

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Back Home" />
      </Animated.View>
      <Animated.View style={[styles.sheet, { maxHeight: height - insets.top - SPACING.lg, paddingBottom: insets.bottom + SPACING.base }, sheetStyle]}>
        <View style={styles.grip} />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} bounces={false}>
          {outcome ? (
            <Outcome
              key={`out-${outcome.event.id}`}
              outcome={outcome}
              next={event}
              index={index}
              total={total}
              onNext={() => setOutcome(null)}
              onDone={close}
            />
          ) : event ? (
            <Decide key={`ev-${event.id}`} first={!answeredAny}>
              <EventCard event={event} progress={total > 1 ? `${index}/${total}` : undefined}>
                <View style={styles.moves}>
                  {moves.map(({ choice, locked }) => {
                    const trait = !locked && choice.requiresTrait ? getTrait(choice.requiresTrait) : undefined;
                    return (
                      <MoveRow
                        key={choice.id}
                        text={choice.text}
                        locked={locked}
                        onPress={locked ? NOOP : () => choose(choice.id)}
                        trait={trait ? { label: trait.label, color: trait.color } : undefined}
                        cost={choiceCost(choice)}
                      />
                    );
                  })}
                </View>
              </EventCard>
            </Decide>
          ) : null}
        </ScrollView>
      </Animated.View>
    </>
  );
}

/** The next decision rises in after an outcome (the first one comes in with the sheet). */
function Decide({ first, children }: { first: boolean; children: React.ReactNode }) {
  const rise = useRiseIn(0, 18, !first);
  return <Animated.View style={rise}>{children}</Animated.View>;
}

function Outcome({
  outcome,
  next,
  index,
  total,
  onNext,
  onDone,
}: {
  outcome: ChoiceOutcome;
  next: GameEvent | null;
  index: number;
  total: number;
  onNext: () => void;
  onDone: () => void;
}) {
  const verdict = VERDICT[outcome.tone];
  const stamp = useSharedValue(motionOn() ? 0 : 1);
  useEffect(() => {
    stamp.set(gSpring(1, 60, LAND));
  }, [stamp]);
  const stampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, stamp.get() * 2),
    transform: [{ scale: 1.3 - 0.3 * stamp.get() }],
  }));
  const body = useRiseIn(140);
  const actions = useRiseIn(240);

  return (
    <View style={styles.outcome}>
      <Text variant="label" color={COLORS.textMuted} numberOfLines={1} style={styles.eyebrow}>
        {outcome.event.title}
      </Text>
      <Animated.View style={[styles.stampWrap, stampStyle]}>
        <Text style={[styles.verdict, { color: verdict.color }]}>{verdict.word}</Text>
      </Animated.View>
      <Animated.View style={body}>
        {outcome.choiceText ? (
          <Text variant="caption" color={COLORS.textMuted} style={styles.choice}>
            {`You: ${outcome.choiceText}`}
          </Text>
        ) : null}
        {outcome.flavorText ? <Text style={styles.flavor}>{outcome.flavorText}</Text> : null}
        <EffectChips effects={outcome.effects} />
        {outcome.planted ? <ComeBackNote /> : null}
      </Animated.View>
      <Animated.View style={[styles.actions, actions]}>
        {next ? (
          <>
            <Button label={`Next · ${index} of ${total}`} icon="arrow-forward" variant="brand" size="lg" fullWidth onPress={onNext} />
            <Button label="Later" variant="ghost" fullWidth onPress={onDone} />
          </>
        ) : (
          <Button label="Done" icon="checkmark" variant="brand" size="lg" fullWidth onPress={onDone} />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(9,6,20,0.78)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  grip: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    marginTop: SPACING.sm,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  content: { padding: SPACING.base, paddingTop: SPACING.md },
  moves: { gap: SPACING.sm, marginTop: SPACING.base },
  outcome: { paddingHorizontal: SPACING.xs, paddingTop: SPACING.sm },
  eyebrow: { fontSize: 12.5, letterSpacing: 0 },
  stampWrap: { alignSelf: 'flex-start', marginTop: SPACING.sm },
  verdict: {
    fontFamily: FONTS.families.body['800'],
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -1,
  },
  choice: { marginTop: SPACING.md },
  flavor: {
    marginTop: SPACING.sm,
    color: COLORS.text,
    fontFamily: FONTS.families.body['500'],
    fontSize: 18,
    lineHeight: 26,
  },
  actions: { gap: SPACING.sm, marginTop: SPACING.xl },
});
