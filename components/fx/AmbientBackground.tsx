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
  /** A screen's own color: a faint extra pool of it in the top corner. Changes cross-fade. */
  tint?: string;
  /** Kept for callers from the old stage; the backdrop is calm everywhere now. */
  calm?: boolean;
}

/** How strongly a screen's color tints its corner: a hint, not a light show. */
const TINT_ALPHA = 0.08;
const TRANSPARENT = 'rgba(0,0,0,0)';
/** The violet the canvas lifts to at the very top. */
const TOP = '#1B1538';
/** The soft violet light over the top of every screen. */
const GLOW = 'rgba(124,77,255,0.16)';

/**
 * The backdrop behind every screen: deep indigo, lit from the top by a soft
 * violet light, with an optional faint pool of the screen's own color in the
 * corner. Still, and never competing with what's on it.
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
          <LinearGradient start={vec(0, 0)} end={vec(0, h * 0.75)} colors={[TOP, COLORS.bg]} />
        </Rect>
        <Rect x={0} y={0} width={w} height={h * 0.55}>
          <RadialGradient c={vec(w * 0.5, -h * 0.04)} r={w * 0.95} colors={[GLOW, TRANSPARENT]} />
        </Rect>
        <Rect x={0} y={0} width={w} height={h * 0.5}>
          <RadialGradient c={vec(w * 0.92, 0)} r={w * 0.9} colors={tintColors} />
        </Rect>
      </Canvas>
    </View>
  );
}
