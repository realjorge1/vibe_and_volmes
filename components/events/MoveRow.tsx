import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { formatMoney } from '../../utils/formatters';

interface Props {
  text: string;
  onPress: () => void;
  /** Out of reach for now: dimmed, with a lock where the chevron goes. */
  locked?: boolean;
  /** A move only this personality gets: labelled with the trait. */
  trait?: { label: string; color: string };
  /** What it costs up front, shown before you commit. */
  cost?: number;
}

/** One move in an incoming item: a plain plate that brightens under the finger. */
export function MoveRow({ text, onPress, locked, trait, cost = 0 }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={locked}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!locked }}
      accessibilityLabel={trait ? `${trait.label}: ${text}` : text}
    >
      {({ pressed }) => (
        <View style={[styles.plate, pressed && !locked && styles.platePressed, locked && styles.plateLocked]}>
          <View style={styles.text}>
            {trait ? (
              <Text variant="label" color={trait.color} style={styles.trait}>
                {trait.label.toUpperCase()}
              </Text>
            ) : null}
            <Text variant="body" weight="medium" color={locked ? COLORS.textMuted : COLORS.text}>
              {text}
            </Text>
            {cost > 0 ? (
              <Text variant="caption" weight="semibold" color={locked ? COLORS.negative : COLORS.gold} style={styles.cost}>
                {locked ? `Needs ${formatMoney(cost)}` : formatMoney(cost)}
              </Text>
            ) : null}
          </View>
          <Ionicons
            name={locked ? 'lock-closed' : 'chevron-forward'}
            size={locked ? 14 : 17}
            color={COLORS.textMuted}
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  plate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md + 1,
    paddingLeft: SPACING.base,
    paddingRight: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface2,
  },
  platePressed: { backgroundColor: COLORS.surface3 },
  plateLocked: { backgroundColor: COLORS.surface },
  text: { flex: 1 },
  trait: { fontSize: 10, marginBottom: 2 },
  cost: { marginTop: 2 },
});
