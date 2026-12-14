import React from 'react';
import { type ViewStyle } from 'react-native';
import { COLORS } from '../../constants/theme';
import { IconTile } from '../kit/Icon';

interface Props {
  icon: string;
  color?: string;
  size?: number;
  /** Greyed out. */
  dim?: boolean;
  style?: ViewStyle;
}

/**
 * The icon tile used across the game: a glossy glyph on a rounded square of
 * its own color. Exactly `size` square.
 */
export function Tile3D({ icon, color = COLORS.primary, size = 44, dim, style }: Props) {
  return <IconTile name={icon} color={color} size={size} dim={dim} style={style} />;
}
