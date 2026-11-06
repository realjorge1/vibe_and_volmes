import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Tile3D } from '../fx/Tile3D';
import { PressableScale } from './PressableScale';
import { Text } from './Typography';

/**
 * A door to another screen, inside the tab it belongs to: a clay icon, what
 * it is, one line of why, and the value (or a chevron) on the right.
 */
export function DoorRow({
  icon,
  color,
  title,
  sub,
  value,
  onPress,
  style,
}: {
  icon: string;
  color: string;
  title: string;
  sub: string;
  value?: string;
  onPress: () => void;
  style?: ViewStyle;
}) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.98} style={[styles.row, style]} accessibilityLabel={title}>
      <Tile3D icon={icon} color={color} size={36} />
      <View style={styles.flex}>
        <Text variant="subheading">{title}</Text>
        <Text variant="caption" muted numberOfLines={1}>
          {sub}
        </Text>
      </View>
      {value ? (
        <Text variant="caption" weight="semibold" color={COLORS.textSecondary}>
          {value}
        </Text>
      ) : null}
      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg - 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    marginBottom: SPACING.sm + 2,
  },
  flex: { flex: 1 },
});
