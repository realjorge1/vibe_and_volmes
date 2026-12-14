import React from 'react';
import { View, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RADIUS, SHADOW, SURFACE, withAlpha, type SurfaceTone } from '../../constants/theme';

interface Props {
  /** Which step of the card ladder (see constants/theme → SURFACE). */
  tone?: SurfaceTone;
  /** A wash of this color from the top-left, so the card carries its subject's identity. */
  tint?: string;
  /** How strong that wash is. */
  tintStrength?: number;
  radius?: number;
  /** A cast shadow under the card. Raised cards get one by default. */
  shadow?: boolean;
  /** Drawn pressed (the caller owns the press). */
  pressed?: boolean;
  /** A colored frame: the card is selected. */
  focus?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/**
 * ONE CARD, LIT FROM ABOVE — the look every row, tile and panel is built on.
 *
 * Four layers, cheap enough to put dozens on a screen: a fill that falls off
 * downward, an optional wash of the subject's own color, a hairline inside
 * the top edge where the light lands, and a stroke around it. Nothing here
 * animates; the press state is just a dimmer, flatter version of the same
 * card (see the motion rules in constants/theme).
 */
export function Surface({
  tone = 'flat',
  tint,
  tintStrength = 0.18,
  radius = RADIUS.lg,
  shadow,
  pressed,
  focus,
  style,
  children,
}: Props) {
  const s = SURFACE[tone];
  const lift = shadow ?? tone === 'raised';
  return (
    <View
      style={[
        styles.root,
        { borderRadius: radius, borderColor: focus ?? s.stroke, borderWidth: focus ? 1.5 : StyleSheet.hairlineWidth },
        lift && SHADOW.sm,
        pressed && styles.pressed,
        style,
      ]}
    >
      <LinearGradient
        colors={s.fill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      {tint ? (
        <LinearGradient
          colors={[withAlpha(tint, tintStrength), withAlpha(tint, 0)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.9, y: 0.9 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      ) : null}
      {/* The lit top edge: a line inside the card, inset so it follows the corners. */}
      <View
        pointerEvents="none"
        style={[styles.sheen, { backgroundColor: s.sheen, left: radius * 0.5, right: radius * 0.5 }]}
      />
      {children}
    </View>
  );
}

/**
 * The same card, pressable, with the press drawn for you. `style` is the
 * card; `wrapStyle` is the touch target around it (its width in a row).
 */
export function SurfaceButton({
  onPress,
  accessibilityLabel,
  disabled,
  wrapStyle,
  children,
  ...surface
}: Props & {
  onPress?: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  wrapStyle?: StyleProp<ViewStyle>;
}) {
  if (!onPress) return <Surface {...surface}>{children}</Surface>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={wrapStyle}
    >
      {({ pressed }) => (
        <Surface {...surface} pressed={pressed}>
          {children}
        </Surface>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  sheen: { position: 'absolute', top: 0, height: StyleSheet.hairlineWidth },
});
