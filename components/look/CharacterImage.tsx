import { useState, type ReactNode } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { illustratedPhotoByKey, ILLUSTRATED_FACE } from '../../systems/look/illustrated';
import { isStudioPortrait, STUDIO_FACE } from '../../systems/look/studioPortrait';
import type { ResolvedCharacterAppearance } from '../../types/character';
import { faceCrop } from '../../systems/look/faces';
import { AppearanceLayers } from './AppearanceLayers';

export interface CharacterImageProps {
  appearance: ResolvedCharacterAppearance;
  width: number;
  height: number;
  radius?: number;
  fit?: 'contain' | 'cover';
  fallback?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function CharacterImage(props: CharacterImageProps) {
  return <CharacterComposition key={props.appearance.renderKey} {...props} />;
}

function CharacterComposition({
  appearance, width, height, radius = 0, fit = 'contain', fallback, accessibilityLabel, style,
}: CharacterImageProps) {
  const [failed, setFailed] = useState(false);
  const box = [style, { width, height, borderRadius: radius, overflow: 'hidden' as const }];
  const photo = appearance.kind === 'legacy' ? illustratedPhotoByKey(appearance.photoKey) : null;
  let content = fallback;

  if (!failed && photo && appearance.view === 'portrait') {
    const rect = faceCrop(photo, isStudioPortrait(photo.key) ? STUDIO_FACE : ILLUSTRATED_FACE, width, height, 0.5);
    content = <>
      <Image source={photo.src} style={[styles.layer, rect]} contentFit="fill" accessible={false}
        onError={() => setFailed(true)} />
      <AppearanceLayers photoKey={photo.key} {...rect} />
    </>;
  } else if (!failed && photo) {
    const scale = Math.min(width / photo.w, height / photo.h);
    const rect = { width: photo.w * scale, height: photo.h * scale,
      left: (width - photo.w * scale) / 2, top: (height - photo.h * scale) / 2 };
    content = <>
      <Image source={photo.src} style={[styles.layer, rect]} contentFit="fill" accessible={false}
        onError={() => setFailed(true)} />
      <AppearanceLayers photoKey={photo.key} {...rect} />
    </>;
  } else if (!failed && appearance.kind === 'layers') {
    const { canvas, layers, renderKey } = appearance;
    const scale = (fit === 'cover' ? Math.max : Math.min)(width / canvas.width, height / canvas.height);
    const left = (width - canvas.width * scale) / 2;
    const top = (height - canvas.height * scale) / 2;
    content = <View style={[styles.layer, styles.clip, { left, top, width: canvas.width * scale, height: canvas.height * scale }]}>
      {layers.map(({ id, source, bounds }) => (
        <Image key={id} source={source} contentFit="fill" cachePolicy="memory-disk" accessible={false}
          recyclingKey={renderKey + '/' + id} onError={() => setFailed(true)}
          style={[styles.layer, { left: bounds.x * scale, top: bounds.y * scale,
            width: bounds.width * scale, height: bounds.height * scale }]} />
      ))}
    </View>;
  }

  return <View style={box} accessible={!!accessibilityLabel} accessibilityRole={accessibilityLabel ? 'image' : undefined}
    accessibilityLabel={accessibilityLabel}>{content}</View>;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
  clip: { overflow: 'hidden' },
});
