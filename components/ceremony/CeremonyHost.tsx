import { playSfx } from '../../audio/sfx/sfx';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useCeremonyStore, type Ceremony } from '../../store/ceremonyStore';
import { useMusicStore } from '../../store/musicStore';
import { usePlayerStore } from '../../store/playerStore';
import { useCalendarStore } from '../../store/calendarStore';
import { useGameStore } from '../../store/gameStore';
import { openShareCard } from '../../store/shareStore';
import { saveProgress } from '../../systems/persistence';
import { chartCard, plaqueCard, type ShareCardData } from '../../systems/share/shareCards';
import { starGlyphs, type StarGlyph } from '../../systems/progression/fameStars';
import { CEREMONY_MOTION, COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { ParticleBurst } from '../fx/ParticleBurst';
import { Plaque } from './Plaque';
import { HeroShot, BigStamp, CountStamp } from './Moment';
import { STAR_COLOR } from '../home/FameStars';
import { ArtistPortrait } from '../look/ArtistPortrait';
import { ceremonyEnter, ceremonySpring, ceremonyTiming, useAfter, useCountUp } from './motion';

/** Screens a reveal waits behind: making something, playing, or not in a career. */
const HOLD_ON = new Set(['onboarding', 'ending', '(create)', 'show-modal', 'escape-modal', 'wrapped-modal', 'awards-modal']);

/**
 * Shows the big reveals queued in the ceremony store, one at a time, over
 * whatever the player is looking at. Mounted once at the root.
 */
export function CeremonyHost() {
  const head = useCeremonyStore((s) => s.queue[0]);
  const dismiss = useCeremonyStore((s) => s.dismiss);
  const segments = useSegments() as string[];
  const where = segments[0];
  if (!head || !where || where === 'index' || HOLD_ON.has(where)) return null;
  return <CeremonyView key={head.id} c={head} onDone={() => dismiss(head.id)} />;
}

/** A number one or a plaque can be shared as a picture; the track is in the ceremony's id. */
function shareFor(c: Ceremony): ShareCardData | null {
  const artist = usePlayerStore.getState().player?.artistName ?? '';
  const disc = useMusicStore.getState().discography;
  if (c.kind === 'number-one') {
    const t = disc.find((x) => x.id === c.id.replace(/^no1-/, ''));
    return t ? chartCard(artist, t.title, 1, c.week, t.weeklyStreams) : null;
  }
  if (c.kind === 'certification') {
    const t = disc.find((x) => x.id === c.id.replace(/^cert-/, '').replace(/-(gold|platinum|diamond)-\d+$/, ''));
    return t ? plaqueCard(artist, t) : null;
  }
  return null;
}

/** Chart day was this reveal: the chart needn't hide the positions any more. */
function settleChartDay(): void {
  const cal = useCalendarStore.getState();
  if (cal.chartDay && !cal.chartDay.seen && cal.chartDay.week === useGameStore.getState().week) {
    cal.markChartDaySeen();
    saveProgress();
  }
}

const EYEBROW: Record<Ceremony['kind'], string> = {
  fame: 'NEW FAME TIER',
  certification: 'CERTIFIED',
  'stream-club': 'STREAMING MILESTONE',
  'number-one': 'THE CHART',
  challenge: 'WEEKLY CHALLENGE',
  look: 'THE NEW LOOK',
  level: 'LEVEL UP',
  chart: 'CHART DAY',
};

function CeremonyView({ c, onDone }: { c: Ceremony; onDone: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scrim = useSharedValue(0);
  const rise = useSharedValue(40);
  const ready = useAfter(900);
  const burst = c.kind === 'number-one' || (c.kind === 'fame' && (c.stars?.to ?? 0) >= 5);
  const card = shareFor(c);
  const chartKind = c.kind === 'chart' || c.kind === 'number-one';

  useEffect(() => {
    playSfx(c.kind === 'number-one' || c.kind === 'certification' ? 'award' : c.kind === 'stream-club' || c.kind === 'chart' ? 'chart' : 'level');
  }, [c.kind]);

  useEffect(() => {
    scrim.value = ceremonyTiming(1, 280);
    rise.value = ceremonySpring(0, 60, { damping: 30, stiffness: 220 });
  }, [scrim, rise]);

  const finish = () => {
    if (chartKind) settleChartDay();
    onDone();
  };
  const seeChart = () => {
    finish();
    router.push('/chart-modal');
  };

  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.value }));
  const bodyStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, scrim.value * 1.4),
    transform: [{ translateY: rise.value }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={ready ? finish : undefined} />
      </Animated.View>
      {burst && CEREMONY_MOTION ? <ParticleBurst ceremony playKey={c.id} x={width / 2} y={height * 0.32} spread={Math.min(240, width * 0.6)} /> : null}
      <Animated.View
        pointerEvents="box-none"
        style={[styles.body, { paddingTop: insets.top + SPACING.lg, paddingBottom: insets.bottom + SPACING.lg }, bodyStyle]}
      >
        <Text variant="label" color={c.color} center style={styles.eyebrow}>
          {EYEBROW[c.kind]}
        </Text>
        <Visual c={c} />
        <Animated.View entering={ceremonyEnter(FadeIn.delay(420).duration(360))} style={styles.copy}>
          {/* A plaque carries its own title, song and units. */}
          {c.kind !== 'certification' ? (
            <>
              <Text style={[styles.title, { color: c.color }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
                {c.title.toUpperCase()}
              </Text>
              {c.subtitle ? (
                <Text variant="subheading" center color={COLORS.textSecondary} numberOfLines={2}>
                  {c.subtitle}
                </Text>
              ) : null}
              {c.count !== undefined && c.kind !== 'chart' && c.kind !== 'level' ? <Count value={c.count} label={c.countLabel ?? ''} color={c.color} /> : null}
            </>
          ) : null}
          <Text variant="body" muted center style={styles.line}>
            {c.line}
          </Text>
        </Animated.View>
        <Animated.View entering={ceremonyEnter(FadeIn.delay(900).duration(300))} style={[styles.cta, styles.ctaRow]}>
          {card ? <Button label="Share" icon="share-social" variant="secondary" size="lg" onPress={() => openShareCard(card)} style={styles.flex} /> : null}
          {c.kind === 'chart' ? <Button label="The chart" icon="stats-chart" variant="secondary" size="lg" onPress={seeChart} style={styles.flex} /> : null}
          <Button
            label="Continue"
            icon="arrow-forward"
            variant="brand"
            size="lg"
            fullWidth={!card && c.kind !== 'chart'}
            onPress={finish}
            style={card || c.kind === 'chart' ? styles.flex : undefined}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function Visual({ c }: { c: Ceremony }) {
  switch (c.kind) {
    case 'fame':
      return <HeroShot under={<PoppingStars from={c.stars?.from ?? 0} to={c.stars?.to ?? 0} />} />;
    case 'certification':
      return (
        <Plaque
          level={metalOf(c.title)}
          heading={`CERTIFIED ${c.title.toUpperCase()}`}
          title={c.subtitle}
          plate={c.countLabel ? `${(c.count ?? 0).toLocaleString('en-US')} ${c.countLabel}` : ''}
        />
      );
    case 'number-one':
      return <HeroShot stamp={<BigStamp text="#1" color={c.color} />} />;
    case 'chart':
      return <HeroShot stamp={<CountStamp prefix="#" from={c.from ?? 51} to={c.count ?? 50} color={c.color} />} />;
    case 'level':
      return <HeroShot stamp={<BigStamp text={`LV ${c.count ?? ''}`} color={c.color} />} />;
    case 'stream-club':
      return <HeroShot stamp={<BigStamp text={clubText(c.count ?? 0)} color={c.color} />} />;
    case 'challenge':
      return <HeroShot stamp={<BigStamp text="DONE" color={c.color} />} />;
    case 'look':
      return c.look ? <LookReveal from={c.look.from} to={c.look.to} faceKey={c.look.faceKey} /> : <HeroShot stamp={<BigStamp text="NEW" color={c.color} />} />;
  }
}

/**
 * A new era's look: the last look steps back, the new one lands in front
 * with a camera flash. Same face, new everything else.
 */
function LookReveal({ from, to, faceKey }: { from: string | null; to: string; faceKey: string }) {
  const { width } = useWindowDimensions();
  const w = Math.min(230, width * 0.56);
  const h = Math.round(w * 1.25);
  const back = useSharedValue(0);
  const front = useSharedValue(0.86);
  const flash = useSharedValue(0);
  useEffect(() => {
    back.value = ceremonySpring(1, 120, { damping: 16, stiffness: 140 });
    front.value = ceremonySpring(1, 420, { damping: 12, stiffness: 170 });
    flash.value = ceremonyTiming(1, 90, 420);
  }, [back, front, flash]);
  const backStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * back.value,
    transform: [{ translateX: -w * 0.34 * back.value }, { rotate: `${-7 * back.value}deg` }, { scale: 0.84 }],
  }));
  const frontStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, (front.value - 0.86) * 8), transform: [{ scale: front.value }] }));
  // The flash: white over the new photo, gone in a beat.
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value > 0 && flash.value < 1 ? 1 - flash.value : 0 }));
  return (
    <View style={{ width: w * 1.5, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[styles.lookCard, { position: 'absolute' }, backStyle]}>
        <ArtistPortrait faceKey={faceKey} aesthetic={from} size={w} height={h} shape="rounded" radius={20} synthetic />
      </Animated.View>
      <Animated.View style={[styles.lookCard, frontStyle]}>
        <ArtistPortrait faceKey={faceKey} aesthetic={to} size={w} height={h} shape="rounded" radius={20} synthetic />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, flashStyle]} />
      </Animated.View>
    </View>
  );
}

function metalOf(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('diamond')) return 'diamond';
  if (t.includes('platinum')) return 'platinum';
  return 'gold';
}

function clubText(n: number): string {
  if (n >= 1e9) return `${Math.round(n / 1e9)}B`;
  if (n >= 1e6) return `${Math.round(n / 1e6)}M`;
  return `${Math.round(n / 1e3)}K`;
}

const GLYPH: Record<StarGlyph, 'star' | 'star-half' | 'star-outline'> = {
  full: 'star',
  half: 'star-half',
  empty: 'star-outline',
};

/** The new stars land one by one; the ones already earned sit still. */
function PoppingStars({ from, to }: { from: number; to: number }) {
  const before = starGlyphs(from);
  const after = starGlyphs(to);
  let order = 0;
  return (
    <View style={styles.stars}>
      {after.map((g, i) => {
        const fresh = g !== before[i];
        const delay = fresh ? 520 + order++ * 170 : 0;
        return <OneStar key={i} glyph={g} was={before[i]} fresh={fresh} delay={delay} />;
      })}
    </View>
  );
}

function OneStar({ glyph, was, fresh, delay }: { glyph: StarGlyph; was: StarGlyph; fresh: boolean; delay: number }) {
  const s = useSharedValue(fresh ? 0.3 : 1);
  const landed = useAfter(fresh ? delay : 0);
  useEffect(() => {
    if (fresh) s.value = ceremonySpring(1, delay, { damping: 14, stiffness: 240 });
  }, [fresh, delay, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const shown = fresh && !landed ? was : glyph;
  return (
    <Animated.View style={st}>
      <Ionicons name={GLYPH[shown]} size={40} color={shown === 'empty' ? 'rgba(255,255,255,0.22)' : STAR_COLOR} />
    </Animated.View>
  );
}

function Count({ value, label, color }: { value: number; label: string; color: string }) {
  const shown = useCountUp(value, 1200, 500);
  return (
    <Text variant="metric" center color={color} style={styles.count}>
      {`${Math.round(shown).toLocaleString('en-US')} ${label}`}
    </Text>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(6,10,20,0.94)' },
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
  count: { marginTop: SPACING.xs },
  cta: { alignSelf: 'stretch', maxWidth: 420, width: '100%', alignItems: 'stretch' },
  ctaRow: { flexDirection: 'row', gap: SPACING.sm, alignSelf: 'center' },
  flex: { flex: 1 },
  stars: { flexDirection: 'row', gap: 6 },
  lookCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    boxShadow: '0px 18px 34px rgba(0,0,0,0.55)',
  },
  flash: { backgroundColor: '#FFFFFF', borderRadius: 20 },
});
