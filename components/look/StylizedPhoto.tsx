import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  Canvas,
  Group,
  ImageShader,
  Rect,
  Shader,
  Skia,
  rect,
  rrect,
  useImage,
  type SkRuntimeEffect,
} from '@shopify/react-native-skia';
import type { StockPhoto } from '../../data/photos/photoPack';
import type { FaceBox } from '../../data/photos/artistPack';
import { coverRect, faceCrop } from '../../systems/look/faces';
import { NEUTRAL_GRADE, type Grade } from '../../systems/look/condition';
import {
  STYLIZE_SOURCE,
  seedOf,
  stylizeOther,
  stylizeUniforms,
  type Stylization,
} from '../../systems/look/stylize';

/**
 * A photograph of a person, drawn as an illustration.
 *
 * The plain photo stays underneath while the image decodes, so a face never
 * flashes empty; once Skia has it, the painted version covers it exactly.
 * Falls back to the photo if the device can't compile the shader.
 */

let compiled: SkRuntimeEffect | null | undefined;

/** The shader, compiled once per app run. Null means draw the photo instead. */
function faceEffect(): SkRuntimeEffect | null {
  if (compiled !== undefined) return compiled;
  try {
    compiled = Skia.RuntimeEffect.Make(STYLIZE_SOURCE) ?? null;
  } catch {
    compiled = null;
  }
  return compiled;
}

/** Whether this device can paint faces at all (checked before the photo loads). */
export function canStylize(): boolean {
  return faceEffect() !== null;
}

interface Props {
  photo: StockPhoto;
  /** Where the face sits; null crops to the photo's focus point. */
  face?: FaceBox | null;
  width: number;
  height: number;
  radius: number;
  /** How much of the box height the face fills. */
  fill?: number;
  /** The light on the face; none is the photo as shot. */
  grade?: Grade;
  /** How finished the portrait looks; default is an anonymous face. */
  style?: Stylization;
  /** Uniforms as a Reanimated value, when the grade is easing between two. */
  animatedUniforms?: unknown;
  viewStyle?: StyleProp<ViewStyle>;
}

export function StylizedPhoto({
  photo,
  face = null,
  width,
  height,
  radius,
  fill = 0.5,
  grade = NEUTRAL_GRADE,
  style,
  animatedUniforms,
  viewStyle,
}: Props) {
  const effect = faceEffect();
  const source = typeof photo.src === 'number' ? photo.src : photo.src.uri;
  const image = useImage(source);

  const crop = useMemo(
    () => (face ? faceCrop(photo, face, width, height, fill) : coverRect(photo, width, height)),
    [photo, face, width, height, fill]
  );
  const clip = useMemo(() => rrect(rect(0, 0, width, height), radius, radius), [width, height, radius]);
  const src = useMemo(() => rect(crop.left, crop.top, crop.width, crop.height), [crop]);

  const uniforms = useMemo(
    () => stylizeUniforms(style ?? stylizeOther(), grade, seedOf(photo.key), Math.max(width, height)),
    [style, grade, photo.key, width, height]
  );

  if (!effect || !image) return null;

  return (
    <Canvas style={[StyleSheet.absoluteFill, viewStyle]} pointerEvents="none">
      <Group clip={clip}>
        <Rect x={0} y={0} width={width} height={height}>
          <Shader source={effect} uniforms={(animatedUniforms ?? uniforms) as never}>
            <ImageShader image={image} rect={src} fit="fill" tx="clamp" ty="clamp" />
          </Shader>
        </Rect>
      </Group>
    </Canvas>
  );
}

/** The painted layer over a photo already on screen (the common case). */
export function StylizeLayer(props: Props) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <StylizedPhoto {...props} />
    </View>
  );
}
