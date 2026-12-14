import React from 'react';
import { View, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';

interface Props {
  children: React.ReactNode;
  onPress?: () => void;
  /** Accent color: a faint wash of it from the top corner. */
  accent?: string;
  /** Opaque, for cards that float over other content. */
  solid?: boolean;
  style?: ViewStyle;
}

/**
 * The card everything sits on: a rounded violet panel with a hairline edge.
 * Pressable cards dip slightly while held.
 */
export function Card({ children, onPress, accent, solid, style }: Props) {
  const body = (pressed: boolean) => (
    <View style={[styles.card, solid && styles.solid, pressed && styles.pressed, style]}>
      {accent ? (
        <LinearGradient
          colors={[withAlpha(accent, 0.14), withAlpha(accent, 0)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.7, y: 0.8 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {children}
    </View>
  );

  if (!onPress) return body(false);
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  solid: { backgroundColor: COLORS.surfaceSolid },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
