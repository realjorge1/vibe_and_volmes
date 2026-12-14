import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { COLORS, shade, withAlpha } from '../../constants/theme';
import { IconTile } from '../kit/Icon';

interface Props {
  size?: number;
  color?: string;
  icon?: string;
  /** Kept for callers; nothing idles now. */
  float?: boolean;
  style?: ViewStyle;
}

/**
 * A round badge: a glossy glyph in a circle of its own color. Without an
 * icon it's just the colored disc.
 */
export function Orb3D({ size = 56, color = COLORS.primary, icon, style }: Props) {
  if (icon) return <IconTile name={icon} color={color} size={size} shape="circle" style={style} />;
  return (
    <View
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: withAlpha(color, 0.22) },
        styles.disc,
        { borderColor: withAlpha(shade(color, 0.3), 0.3) },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  disc: { borderWidth: 1 },
});
