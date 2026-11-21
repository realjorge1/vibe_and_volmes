import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { COLORS, withAlpha } from '../../constants/theme';

const BEAT_SCALE = 1.1;

/**
 * The ring that keeps time while there's no beat to follow. It only moves while
 * `pulsing` is on: motion that implies sound belongs to moments that have sound.
 */
export function PulseRing({
  size = 176,
  bpm,
  pulsing,
  color = COLORS.primary,
  children,
}: {
  size?: number;
  bpm: number;
  pulsing: boolean;
  color?: string;
  children?: React.ReactNode;
}) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  useEffect(() => {
    if (!pulsing) {
      scale.set(1);
      return;
    }
    const beatMs = 60000 / bpm;
    const hit = () => {
      scale.set(BEAT_SCALE);
      scale.set(withTiming(1, { duration: Math.min(260, beatMs * 0.7) }));
    };
    hit();
    const timer = setInterval(hit, beatMs);
    return () => clearInterval(timer);
  }, [pulsing, bpm, scale]);

  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={round}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          round,
          styles.ring,
          pulsing && { borderColor: color, backgroundColor: withAlpha(color, 0.1) },
          style,
        ]}
      />
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { borderWidth: 3, borderColor: COLORS.border },
  center: { alignItems: 'center', justifyContent: 'center', gap: 2 },
});
