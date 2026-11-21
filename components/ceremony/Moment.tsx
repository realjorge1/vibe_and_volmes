import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { ArtistPortrait } from '../look/ArtistPortrait';
import { ceremonyEnter, ceremonySpring, ceremonyTiming, useAfter, useCountUp } from './motion';

/**
 * The pieces of a big moment, shared by the ceremonies and award night: the
 * artist's portrait pushed in like a hero shot, and the big number slammed
 * onto its bottom edge once the shot has landed.
 */

const STAMP_AT = 460;

/** The artist, big: the portrait settles in from slightly too close, then holds. */
export function HeroShot({ stamp, under }: { stamp?: React.ReactNode; under?: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const w = Math.round(Math.min(250, width * 0.6, (height * 0.36) / 1.25));
  const h = Math.round(w * 1.25);
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(ceremonyTiming(1, 560));
  }, [p]);
  const shot = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.get() * 1.4),
    transform: [{ scale: 1.07 - 0.07 * p.get() }],
  }));
  return (
    <View style={styles.hero}>
      <Animated.View style={[styles.frame, { width: w, height: h }, shot]}>
        <ArtistPortrait size={w} height={h} shape="rounded" radius={22} fill={0.34} />
        <LinearGradient
          colors={['rgba(6,10,20,0)', 'rgba(6,10,20,0.55)']}
          locations={[0.55, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.round]}
          pointerEvents="none"
        />
      </Animated.View>
      {stamp ? <View style={styles.stampSlot}>{stamp}</View> : null}
      {under ? <View style={styles.under}>{under}</View> : null}
    </View>
  );
}

/** Lands after the hero shot: a little too big, then down onto the frame with one small give. */
function useStampIn() {
  const s = useSharedValue(0);
  useEffect(() => {
    s.set(ceremonySpring(1, STAMP_AT, { damping: 20, stiffness: 240 }));
  }, [s]);
  return useAnimatedStyle(() => ({
    opacity: Math.min(1, s.get() * 3),
    transform: [{ scale: 1.8 - 0.8 * s.get() }],
  }));
}

/** The big number or word, on a solid plate over the portrait's edge. */
export function BigStamp({ text, color }: { text: string; color: string }) {
  const st = useStampIn();
  return (
    <Animated.View style={[styles.plate, st]}>
      <Text numberOfLines={1} style={[styles.stampText, { color }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

/** A big number that lands, then counts from `from` to `to` (a chart position climbing). */
export function CountStamp({ prefix = '', from, to, color }: { prefix?: string; from: number; to: number; color: string }) {
  const st = useStampIn();
  const shown = useCountUp(to, 1100, STAMP_AT + 120, from);
  return (
    <Animated.View style={[styles.plate, st]}>
      <Text numberOfLines={1} style={[styles.stampText, { color }]}>
        {`${prefix}${Math.round(shown)}`}
      </Text>
    </Animated.View>
  );
}

interface TakeoverProps {
  eyebrow: string;
  stamp: string;
  title: string;
  subtitle?: string;
  line?: string;
  color: string;
  cta: string;
  onDone: () => void;
}

/**
 * A big moment that takes over the screen it happens on (award night's
 * win): the hero shot, the stamp, what it was, and one way on.
 */
export function MomentTakeover({ eyebrow, stamp, title, subtitle, line, color, cta, onDone }: TakeoverProps) {
  const insets = useSafeAreaInsets();
  const scrim = useSharedValue(0);
  const ready = useAfter(900);
  useEffect(() => {
    scrim.set(ceremonyTiming(1, 280));
  }, [scrim]);
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={ready ? onDone : undefined} />
      </Animated.View>
      <Animated.View
        pointerEvents="box-none"
        style={[styles.body, { paddingTop: insets.top + SPACING.lg, paddingBottom: insets.bottom + SPACING.lg }, scrimStyle]}
      >
        <Text variant="label" color={color} center style={styles.eyebrow}>
          {eyebrow}
        </Text>
        <HeroShot stamp={<BigStamp text={stamp} color={color} />} />
        <Animated.View entering={ceremonyEnter(FadeIn.delay(420).duration(360))} style={styles.copy}>
          <Text style={[styles.title, { color }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
            {title.toUpperCase()}
          </Text>
          {subtitle ? (
            <Text variant="subheading" center color={COLORS.textSecondary} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
          {line ? (
            <Text variant="body" muted center style={styles.line}>
              {line}
            </Text>
          ) : null}
        </Animated.View>
        <Animated.View entering={ceremonyEnter(FadeIn.delay(900).duration(300))} style={styles.cta}>
          <Button label={cta} icon="arrow-forward" variant="gold" size="lg" fullWidth onPress={onDone} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center' },
  frame: {
    borderRadius: 22,
    boxShadow: '0px 20px 40px rgba(0,0,0,0.6)',
  },
  round: { borderRadius: 22 },
  stampSlot: { marginTop: -40, alignItems: 'center' },
  under: { marginTop: SPACING.md },
  plate: {
    paddingHorizontal: 22,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceSolid,
    boxShadow: '0px 10px 24px rgba(0,0,0,0.5)',
  },
  stampText: {
    fontFamily: FONTS.families.display['900'],
    fontSize: 64,
    lineHeight: 76,
    letterSpacing: 0.5,
  },
  scrim: { backgroundColor: 'rgba(6,10,20,0.96)' },
  body: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.lg,
  },
  eyebrow: { letterSpacing: 2.4 },
  copy: { alignItems: 'center', gap: SPACING.xs + 2, maxWidth: 420, alignSelf: 'stretch' },
  title: {
    fontFamily: FONTS.families.display['800'],
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  line: { marginTop: SPACING.xs, lineHeight: 21 },
  cta: { alignSelf: 'stretch', maxWidth: 420, width: '100%' },
});
