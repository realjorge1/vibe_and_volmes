import React, { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ImageStyle, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import type { StockPhoto } from '../../data/photos/photoPack';
import { ANIMATIONS_ENABLED } from '../../constants/theme';
import { coverRect } from '../../systems/look/faces';
import { illustratedEyewear } from '../../systems/look/illustrated';
import { wardrobeLayers } from '../../systems/look/wardrobe';
import { AppearanceLayers } from '../look/AppearanceLayers';

interface Props {
  photo: StockPhoto;
  style?: StyleProp<ImageStyle>;
  /** Blur radius, for backdrops and "blurry screenshot" posts. */
  blur?: number;
  fit?: 'cover' | 'contain';
  priority?: 'low' | 'normal' | 'high';
}

/**
 * A photo from the pack, cropped around its subject (cover crops aim at the
 * photo's focus point) with its average color showing while it decodes.
 */
export function Photo(props: Props) {
  const key = props.photo.key;
  return illustratedEyewear(key) === null && wardrobeLayers(key).length === 0 ? <PhotoImage {...props} /> : <LayeredPhoto {...props} />;
}

function LayeredPhoto({ photo, style, fit, ...props }: Props) {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const scale = Math.min(width / photo.w, height / photo.h);
  const rect = fit === 'contain'
    ? { width: photo.w * scale, height: photo.h * scale, left: (width - photo.w * scale) * photo.focus[0], top: (height - photo.h * scale) * photo.focus[1] }
    : coverRect(photo, width, height);

  return (
    <View
      style={[style as StyleProp<ViewStyle>, { backgroundColor: photo.tint, overflow: 'hidden' }]}
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
    >
      <PhotoImage {...props} photo={photo} fit={fit} style={StyleSheet.absoluteFill} />
      <AppearanceLayers photoKey={photo.key} {...rect} blur={props.blur} />
    </View>
  );
}

function PhotoImage({ photo, style, blur, fit = 'cover', priority }: Props) {
  return (
    <Image
      source={photo.src}
      style={[{ backgroundColor: photo.tint }, style]}
      contentFit={fit}
      contentPosition={{ left: `${Math.round(photo.focus[0] * 100)}%`, top: `${Math.round(photo.focus[1] * 100)}%` }}
      blurRadius={blur}
      transition={ANIMATIONS_ENABLED ? 100 : null}
      recyclingKey={photo.key}
      cachePolicy="memory-disk"
      priority={priority}
      accessibilityIgnoresInvertColors
    />
  );
}
