import React from 'react';
import { View, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, GRADIENTS, SURFACE } from '../../constants/theme';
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
 * Tabs in one recessed track: the whole control is a groove cut into the
 * screen, and the open view is a lit purple pill sitting in it. That reads
 * as one control with a position, rather than as several loose pills.
 */
export function SegmentedControl<T extends string>({ segments, value, onChange, style }: Props<T>) {
  return (
    <View style={[styles.track, style]}>
      {segments.map((s) => {
        const active = s.key === value;
        return (
          <Pressable
            key={s.key}
            onPress={() => onChange(s.key)}
            style={({ pressed }) => [styles.item, pressed && !active && styles.pressed]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={s.label}
          >
            {active ? (
              <LinearGradient
                colors={GRADIENTS.primary}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={[StyleSheet.absoluteFill, styles.pill]}
              />
            ) : null}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.label, active ? styles.labelOn : styles.labelOff]}
            >
              {s.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: 3,
    padding: 3,
    borderRadius: 14,
    backgroundColor: SURFACE.well.fill[0],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: SURFACE.well.stroke,
  },
  item: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    overflow: 'hidden',
  },
  pressed: { backgroundColor: 'rgba(255,255,255,0.06)' },
  pill: { borderRadius: 11, boxShadow: '0px 3px 8px rgba(108,59,242,0.4)' },
  label: { fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 18 },
  labelOn: { color: '#FFFFFF', fontFamily: FONTS.families.body['700'] },
  labelOff: { color: COLORS.textSecondary },
});
