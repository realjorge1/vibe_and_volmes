import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas, LinearGradient, RadialGradient, Rect, vec } from '@shopify/react-native-skia';
import {
  interpolateColor,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { COLORS, withAlpha } from '../../constants/theme';

interface Props {
  /** The screen's color: one soft pool of it at the top. Changes cross-fade. */
  tint?: string;
  /** Kept for callers from the old stage; the backdrop is calm everywhere now. */
  calm?: boolean;
}

/** How strongly the screen's color tints the top of the canvas: a hint, not a light show. */
const TINT_ALPHA = 0.13;
const TRANSPARENT = 'rgba(0,0,0,0)';
/** The navy the canvas lifts to at the very top. */
const TOP = '#101A32';

/**
 * The backdrop behind every screen, like a console home: a deep navy that's
 * lit softly from the top, with one faint pool of the screen's color in the
 * corner. Still, quiet, and never competing with what's on it.
 */
export function AmbientBackground({ tint = COLORS.primary }: Props) {
  const { width: w, height: h } = useWindowDimensions();

  const prevTint = useRef(tint);
  const from = useSharedValue(withAlpha(tint, TINT_ALPHA));
  const to = useSharedValue(withAlpha(tint, TINT_ALPHA));
  const mix = useSharedValue(1);
  useEffect(() => {
    if (prevTint.current === tint) return;
    from.value = withAlpha(prevTint.current, TINT_ALPHA);
    to.value = withAlpha(tint, TINT_ALPHA);
    prevTint.current = tint;
    mix.value = 0;
    mix.value = withTiming(1, { duration: 600 });
  }, [tint, from, to, mix]);

  const tintColors = useDerivedValue(() => [
    interpolateColor(mix.value, [0, 1], [from.value, to.value]),
    TRANSPARENT,
  ]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={w} height={h}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, h * 0.7)}
            colors={[TOP, COLORS.bg]}
          />
        </Rect>
        <Rect x={0} y={0} width={w} height={h * 0.6}>
          <RadialGradient c={vec(w * 0.88, 0)} r={w * 1.05} colors={tintColors} />
        </Rect>
      </Canvas>
    </View>
  );
}
