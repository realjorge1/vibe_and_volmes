import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { GameEvent } from '../../types/events';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { formatDate } from '../../utils/formatters';
import { Text } from '../ui/Typography';
import { EffectChips } from '../ui/EffectChips';

interface Props {
  event: GameEvent;
  /** The option the player took, if it could still be resolved. */
  choiceText: string;
  /** The outcome: the payoff line, and the loudest text in the block. */
  flavorText: string;
  /** What it actually did, in numbers. */
  effects?: string[];
}

/**
 * A decision the player already made this week, kept in the column right
 * where they made it: what happened, what they chose, what it did. Quiet on
 * purpose, so the live scene stays the only loud thing on screen.
 */
export function ResolvedEventCard({ event, choiceText, flavorText, effects = [] }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text variant="label" color={COLORS.textMuted} numberOfLines={1} style={styles.title}>
          {event.title.toUpperCase()}
        </Text>
        <Ionicons name="checkmark" size={14} color={COLORS.positive} />
      </View>
      {event.callback ? (
        <Text variant="caption" color={COLORS.gold} style={styles.line}>
          {`From ${formatDate(event.callback.week)}: ${event.callback.note}`}
        </Text>
      ) : null}
      {choiceText ? (
        <Text variant="caption" color={COLORS.textMuted} style={styles.line}>
          {choiceText}
        </Text>
      ) : null}
      {flavorText ? (
        <Text variant="body" style={styles.line}>
          {flavorText}
        </Text>
      ) : null}
      <EffectChips effects={effects} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: RADIUS.md,
    padding: SPACING.base,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  title: { flex: 1, fontSize: 10.5, letterSpacing: 1 },
  line: { marginTop: SPACING.xs + 2 },
});
