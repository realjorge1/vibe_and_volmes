import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { COLORS, FONTS } from '../../constants/theme';
import { Text } from '../ui/Typography';

export interface Power {
  label: string;
  /** 0..100 */
  value: number;
  color: string;
}

const SEGMENTS = 10;

/**
 * Fighting-game stat bars: a caps label, ten hard segments (lit up to the
 * value, the last one partly lit), and the number on the right. Spread
 * across the full width.
 */
export function PowerBars({ powers, labelWidth = 78, style }: { powers: readonly Power[]; labelWidth?: number; style?: ViewStyle }) {
  return (
    <View style={[styles.wrap, style]}>
      {powers.map((p) => {
        const v = Math.max(0, Math.min(100, p.value));
        const lit = v / (100 / SEGMENTS);
        return (
          <View key={p.label} style={styles.row} accessibilityLabel={`${p.label} ${Math.round(v)}`}>
            <Text variant="label" color={COLORS.textSecondary} numberOfLines={1} style={[styles.label, { width: labelWidth }]}>
              {p.label.toUpperCase()}
            </Text>
            <View style={styles.bar}>
              {Array.from({ length: SEGMENTS }, (_, i) => {
                const fill = Math.max(0, Math.min(1, lit - i));
                return (
                  <View key={i} style={styles.seg}>
                    {fill > 0 ? (
                      <View
                        style={[
                          styles.segFill,
                          {
                            width: `${Math.round(fill * 100)}%`,
                            backgroundColor: p.color,
                          },
                        ]}
                      />
                    ) : null}
                  </View>
                );
              })}
            </View>
            <Text style={styles.value}>{Math.round(v)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontSize: 9.5, letterSpacing: 1.2 },
  bar: { flex: 1, flexDirection: 'row', gap: 3 },
  seg: {
    flex: 1,
    height: 8,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  segFill: { height: '100%' },
  value: {
    width: 26,
    textAlign: 'right',
    color: COLORS.text,
    fontFamily: FONTS.families.display['700'],
    fontSize: 16,
    lineHeight: 19,
  },
});
