import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS } from '../../constants/theme';
import { shownPhoto } from '../../systems/look/faces';
import { PortraitImage } from '../look/ArtistPortrait';

interface Props {
  /** Artist-pack face key. */
  faceKey: string | null;
  /** Outfit look (era aesthetic id); the plain portrait when that look isn't made. */
  look: string | null;
  width: number;
  height: number;
  radius?: number;
  /** How much of the box height the face fills (~0.3 shows head and shoulders). */
  fill?: number;
  style?: StyleProp<ViewStyle>;
}

/** A face from the cast in an outfit look, cropped around the face. */
export function FighterArt({ faceKey, look, width, height, radius = 0, fill = 0.32, style }: Props) {
  const shown = faceKey ? shownPhoto(faceKey, look) : null;
  if (!shown) return <View style={[{ width, height, borderRadius: radius }, styles.empty, style]} />;
  return <PortraitImage photo={shown.photo} face={shown.face} width={width} height={height} radius={radius} fill={fill} style={style} />;
}

const styles = StyleSheet.create({
  empty: { backgroundColor: COLORS.surfaceSolid },
});
