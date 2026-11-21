import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ActiveWant } from '../../types/identity';
import { weeksLeft } from '../../systems/identity/wantsEngine';
import { COLORS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { PressableScale } from '../ui/PressableScale';

type Glyph = keyof typeof Ionicons.glyphMap;

/**
 * What the artist wants most urgently, as one quiet line under the Deck
 * header: the goal, the weeks left, and how many more are waiting. Tapping
 * opens the artist's page, where all of them live.
 */
export function WantsStrip({ wants, week, onPress }: { wants: ActiveWant[]; week: number; onPress: () => void }) {
  if (wants.length === 0) return null;
  const next = [...wants].sort((a, b) => weeksLeft(a, week) - weeksLeft(b, week))[0];
  const left = weeksLeft(next, week);
  const fear = next.kind === 'fear';
  const more = wants.length - 1;
  return (
    <PressableScale onPress={onPress} scaleTo={0.98} style={styles.row} accessibilityLabel="Your wants and fears">
      <Ionicons name={next.icon as Glyph} size={14} color={fear ? COLORS.negative : COLORS.positive} />
      <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1} style={styles.text}>
        {next.text}
      </Text>
      <View style={styles.right}>
        <Text variant="label" color={COLORS.textMuted} style={styles.meta}>
          {left === 0 ? 'NOW' : `${left}MO`}
          {more > 0 ? `  +${more}` : ''}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.base + 4,
    paddingVertical: SPACING.sm + 2,
  },
  text: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center' },
  meta: { fontSize: 10, letterSpacing: 0.8 },
});
