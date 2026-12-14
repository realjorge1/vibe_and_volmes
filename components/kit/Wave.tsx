import React, { useMemo, useState } from 'react';
import { View, StyleSheet, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';

/**
 * Decoration: a few thin violet waves along the bottom of a page, fanning
 * out from one side, like the lines at the foot of the settings screen.
 */
export function Wave({ height = 120, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width));

  const paths = useMemo(() => {
    if (w <= 0) return [];
    return Array.from({ length: 7 }, (_, i) => {
      const b = Skia.PathBuilder.Make();
      const base = height * (0.95 - i * 0.07);
      const amp = 16 + i * 5;
      b.moveTo(0, base);
      for (let x = 0; x <= w; x += 8) {
        const t = x / w;
        b.lineTo(x, base - Math.sin(t * Math.PI * 1.2 + i * 0.35) * amp * t);
      }
      return { path: b.build(), alpha: 0.18 + i * 0.07 };
    });
  }, [w, height]);

  return (
    <View pointerEvents="none" style={[{ height }, style]} onLayout={onLayout}>
      {w > 0 ? (
        <Canvas style={StyleSheet.absoluteFill}>
          {paths.map((p, i) => (
            <Path key={i} path={p.path} style="stroke" strokeWidth={1.4} opacity={p.alpha}>
              <LinearGradient start={vec(0, 0)} end={vec(w, 0)} colors={['rgba(124,77,255,0)', '#7C4DFF', '#B79CFF']} />
            </Path>
          ))}
        </Canvas>
      ) : null}
    </View>
  );
}
