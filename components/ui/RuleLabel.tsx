import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING } from '../../constants/theme';
import { Text } from './Typography';

interface Props {
  children: string;
  /** Kept for callers; section breaks are one quiet color now. */
  color?: string;
  style?: ViewStyle;
}

/** A centered section break: a small caps label between two fading rules. */
export function RuleLabel({ children, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.08)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.rule}
      />
      <Text variant="label" color={COLORS.textMuted} style={styles.text}>
        {children}
      </Text>
      <LinearGradient
        colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.rule}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.xl - 4,
    marginBottom: SPACING.base,
  },
  rule: { flex: 1, height: 1 },
  text: { fontSize: 10 },
});
