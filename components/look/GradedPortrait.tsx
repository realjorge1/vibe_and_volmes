import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, ColorMatrix, FilterMode, Group, Image as SkiaImage, MipmapMode, rect, rrect, useImage } from '@shopify/react-native-skia';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import type { StockPhoto } from '../../data/photos/photoPack';
import { faceCrop } from '../../systems/look/faces';
import { gradeMatrix, type Grade } from '../../systems/look/condition';
import { EASE_IN_OUT, gTiming } from '../motion/gameMotion';
import { PortraitImage, useCurrentLook } from './ArtistPortrait';
import { AppearanceLayers } from './AppearanceLayers';

interface Props {
  width: number;
  height: number;
  radius: number;
  /** The light on the photo (systems/look/condition). */
  grade: Grade;
  /** How much of the box height the face fills. */
  fill?: number;
  style?: StyleProp<ViewStyle>;
}

/** Where a photo lands in a box when cropped to cover it around its focus point. */
function coverRect(photo: StockPhoto, w: number, h: number) {
  const scale = Math.max(w / Math.max(1, photo.w), h / Math.max(1, photo.h));
  const iw = photo.w * scale;
  const ih = photo.h * scale;
  const left = Math.min(0, Math.max(w - iw, w / 2 - photo.focus[0] * iw));
  const top = Math.min(0, Math.max(h - ih, h / 2 - photo.focus[1] * ih));
  return { left, top, width: iw, height: ih };
}

const SAMPLING = { filter: FilterMode.Linear, mipmap: MipmapMode.Linear };

/**
 * The artist's portrait with their condition in its light: the same photo
 * the rest of the game shows, cropped the same way, drawn through a color
 * matrix. When the condition changes, the light eases from the old grade to
 * the new one on the UI thread. Until the photo is decoded for drawing, the
 * plain portrait shows underneath, so it never flashes empty.
 */
export function GradedPortrait({ width, height, radius, grade, fill = 0.32, style }: Props) {
  const look = useCurrentLook();
  const photo = look?.photo ?? null;
  const source = photo ? (typeof photo.src === 'number' ? photo.src : photo.src.uri) : null;
  const image = useImage(source);

  const sat = useSharedValue(grade.saturation);
  const bri = useSharedValue(grade.brightness);
  const warm = useSharedValue(grade.warmth);
  useEffect(() => {
    sat.set(gTiming(grade.saturation, 900, 0, EASE_IN_OUT));
    bri.set(gTiming(grade.brightness, 900, 0, EASE_IN_OUT));
    warm.set(gTiming(grade.warmth, 900, 0, EASE_IN_OUT));
  }, [grade.saturation, grade.brightness, grade.warmth, sat, bri, warm]);
  const matrix = useDerivedValue(() => gradeMatrix(sat.get(), bri.get(), warm.get()));

  const face = look?.face ?? null;
  const r = useMemo(() => {
    if (!photo) return null;
    return face ? faceCrop(photo, face, width, height, fill) : coverRect(photo, width, height);
  }, [photo, face, width, height, fill]);
  const clip = useMemo(() => rrect(rect(0, 0, width, height), radius, radius), [width, height, radius]);

  if (!look || !photo || !r) return <View style={[{ width, height, borderRadius: radius }, styles.empty, style]} />;

  return (
    <View style={[{ width, height, borderRadius: radius }, styles.box, style]}>
      <PortraitImage photo={photo} face={look.face} width={width} height={height} radius={radius} fill={fill} />
      {image ? (
        <>
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            <Group clip={clip}>
              <SkiaImage image={image} x={r.left} y={r.top} width={r.width} height={r.height} fit="fill" sampling={SAMPLING}>
                <ColorMatrix matrix={matrix} />
              </SkiaImage>
            </Group>
          </Canvas>
          <AppearanceLayers photoKey={photo.key} {...r} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  empty: { backgroundColor: 'rgba(255,255,255,0.06)' },
});
