import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS } from '../../constants/theme';
import { DEFAULT_APPEARANCE, illustratedPhoto } from '../../systems/look/illustrated';
import { studioPortrait, STUDIO_FACE } from '../../systems/look/studioPortrait';
import type { ArtistAppearance } from '../../types/appearance';
import { PortraitImage } from '../look/ArtistPortrait';

interface Props {
  appearance: ArtistAppearance;
  width: number;
  height: number;
  radius?: number;
  /** How much of the box height the face fills (~0.3 shows head and shoulders). */
  fill?: number;
  style?: StyleProp<ViewStyle>;
}

/** The illustrated artist cropped around the face. */
export function FighterArt({ appearance, width, height, radius = 0, fill = 0.32, style }: Props) {
  const illustrated = illustratedPhoto(appearance) ?? illustratedPhoto(DEFAULT_APPEARANCE);
  const shown = illustrated ? { photo: studioPortrait(illustrated), face: STUDIO_FACE } : null;
  if (!shown) return <View style={[{ width, height, borderRadius: radius }, styles.empty, style]} />;
  return <PortraitImage photo={shown.photo} face={shown.face} width={width} height={height} radius={radius} fill={fill} style={style} />;
}

const styles = StyleSheet.create({
  empty: { backgroundColor: COLORS.surfaceSolid },
});
