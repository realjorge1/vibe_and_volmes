import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { COLORS, FONTS, shade } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { ProgressBar } from '../kit/Bits';

export interface Power {
  label: string;
  /** 0..100 */
  value: number;
  color: string;
}

/**
 * Stat bars: the name, a rounded bar lit up to the value, and the number on
 * the right. Spread across the full width.
 */
export function PowerBars({ powers, labelWidth = 78, style }: { powers: readonly Power[]; labelWidth?: number; style?: ViewStyle }) {
  return (
    <View style={[styles.wrap, style]}>
      {powers.map((p) => {
        const v = Math.max(0, Math.min(100, p.value));
        return (
          <View key={p.label} style={styles.row} accessibilityLabel={`${p.label} ${Math.round(v)}`}>
            <Text numberOfLines={1} style={[styles.label, { width: labelWidth }]}>
              {p.label}
            </Text>
            <ProgressBar value={v / 100} height={7} colors={[shade(p.color, 0.25), p.color]} style={styles.bar} />
            <Text style={styles.value}>{Math.round(v)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 9 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12.5, lineHeight: 17 },
  bar: { flex: 1 },
  value: {
    width: 28,
    textAlign: 'right',
    color: COLORS.text,
    fontFamily: FONTS.families.body['700'],
    fontSize: 13.5,
    lineHeight: 18,
  },
});
