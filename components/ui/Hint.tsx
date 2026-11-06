import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { HintScreen } from '../../systems/guide/hints';
import { useHint } from '../../hooks/useGuide';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Tile3D } from '../fx/Tile3D';
import { PressableScale } from './PressableScale';
import { Text } from './Typography';

/**
 * One light hint for this screen, when there is one: a slim glass row with
 * a clay icon, a sentence, and a close button. Closed hints never return.
 */
export function Hint({ screen, pendingCount, style }: { screen: HintScreen; pendingCount?: number; style?: ViewStyle }) {
  const { hint, dismiss } = useHint(screen, pendingCount);
  if (!hint) return null;
  return (
    <View style={[styles.row, style]}>
      <Tile3D icon={hint.icon} color={COLORS.primary} size={28} />
      <Text variant="caption" color={COLORS.textSecondary} style={styles.text}>
        {hint.text}
      </Text>
      <PressableScale onPress={dismiss} scaleTo={0.85} style={styles.close} accessibilityLabel="Close hint">
        <Ionicons name="close" size={15} color={COLORS.textMuted} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    paddingVertical: SPACING.sm,
    paddingLeft: SPACING.sm,
    paddingRight: 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: withAlpha(COLORS.primary, 0.28),
    backgroundColor: withAlpha(COLORS.primary, 0.08),
    marginBottom: SPACING.sm,
  },
  text: { flex: 1, lineHeight: 17 },
  close: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
});
