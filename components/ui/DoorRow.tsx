import React from 'react';
import { type ViewStyle } from 'react-native';
import { ActionRow } from '../kit/ActionRow';

/**
 * A door to another screen: an icon on a tile, what it is, one line of why,
 * and the value (or a chevron) on the right.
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
    <ActionRow icon={icon} color={color} iconStyle="tile" title={title} sub={sub} value={value} onPress={onPress} style={style} />
  );
}
