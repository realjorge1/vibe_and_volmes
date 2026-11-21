import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming, ReduceMotion } from 'react-native-reanimated';
import { Text } from '../ui/Typography';
import { COLORS, FONTS } from '../../constants/theme';
import { EASE_OUT, motionOn } from './gameMotion';

interface Props {
  value: number;
  format: (n: number) => string;
  /** Freeze on what's shown (a sheet covers the number); counts on release. */
  hold?: boolean;
  /** The change, as a small line that rises off the number and fades. Omit for none. */
  formatDelta?: (delta: number) => string;
  /** Changes smaller than this just snap (energy ticking back while the app is open). */
  minDelta?: number;
  duration?: number;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

/** Ease-out quart: fast off the mark, gentle into the final number. */
function ease(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

/**
 * A number that counts to its new value when it changes, so a gain or a
 * loss is something you see happen. Only this text re-renders while it
 * counts. With `formatDelta`, the change itself floats up off the number
 * once, in green or red, and is gone.
 */
export function CountUp({ value, format, hold, formatDelta, minDelta = 0, duration = 700, style, numberOfLines = 1 }: Props) {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);
  const [delta, setDelta] = useState<{ n: number; key: number } | null>(null);

  useEffect(() => {
    if (hold) return;
    const from = shownRef.current;
    if (from === value) return;
    if (!motionOn() || Math.abs(value - from) < minDelta) {
      shownRef.current = value;
      setShown(value);
      return;
    }
    if (formatDelta) setDelta({ n: value - from, key: Date.now() });
    let raf = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      const v = t >= 1 ? value : from + (value - from) * ease(t);
      shownRef.current = v;
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      // Interrupted (a newer value, a hold, or the screen went away): land on the target.
      shownRef.current = value;
      setShown(value);
    };
  }, [value, hold, duration, minDelta, formatDelta]);

  const text = format(Math.abs(shown - value) < 0.5 ? value : Math.round(shown));
  return (
    <View>
      <Text numberOfLines={numberOfLines} adjustsFontSizeToFit={numberOfLines === 1} minimumFontScale={0.75} style={style}>
        {text}
      </Text>
      {delta && formatDelta ? <DeltaFloat key={delta.key} text={formatDelta(delta.n)} up={delta.n > 0} /> : null}
    </View>
  );
}

/** The change, rising off the number and fading: once, about a second. */
function DeltaFloat({ text, up }: { text: string; up: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withTiming(1, { duration: 1300, easing: EASE_OUT, reduceMotion: ReduceMotion.Never }));
  }, [p]);
  const o = useSharedValue(1);
  useEffect(() => {
    o.set(withDelay(650, withTiming(0, { duration: 650, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never));
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.get() * Math.min(1, p.get() * 4), transform: [{ translateY: -p.get() * 14 }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.delta, st]}>
      <Text numberOfLines={1} style={[styles.deltaText, { color: up ? COLORS.positive : COLORS.negative }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  delta: { position: 'absolute', left: 0, right: 0, bottom: '100%', alignItems: 'center' },
  deltaText: { fontFamily: FONTS.families.display['700'], fontSize: 13, lineHeight: 16, letterSpacing: 0.3 },
});
