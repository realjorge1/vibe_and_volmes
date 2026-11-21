import React from 'react';
import { View, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from './Typography';

export interface Segment<T extends string> {
  key: T;
  label: string;
}

interface Props<T extends string> {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (key: T) => void;
  style?: ViewStyle;
}

/**
 * Text tabs, like a console's top menu: words evenly across the width, the
 * selected one white and the rest dim. No track, no pill, nothing to read
 * but the words. Folds dense screens (Life, Empire, modals) into views.
 */
export function SegmentedControl<T extends string>({ segments, value, onChange, style }: Props<T>) {
  return (
    <View style={[styles.row, style]}>
      {segments.map((s) => {
        const active = s.key === value;
        return (
          <Pressable
            key={s.key}
            onPress={() => onChange(s.key)}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={s.label}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.label, { color: active ? COLORS.text : COLORS.textMuted }]}
            >
              {s.label.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING.sm + 2, paddingHorizontal: 2 },
  label: { fontFamily: FONTS.families.display['700'], fontSize: 17, lineHeight: 22, letterSpacing: 1 },
});
