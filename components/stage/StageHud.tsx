import React from 'react';
import { View, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Cue, CueGrade } from '../../types/show';
import { Text } from '../ui/Typography';
import { Icon } from '../kit/Icon';
import { COLORS, FONTS, GAME, GRADIENTS, SPACING, withAlpha } from '../../constants/theme';

/**
 * WHAT YOU READ WHILE YOU ARE PLAYING.
 *
 * Everything on this file sits on top of a photograph of a room, which is a
 * hostile place for an interface: the background is busy, it changes, and
 * the player is looking at one thing (the pad) while needing to take in
 * three others at a glance. So every piece here is built the same way --
 * big, high-contrast, cast-shadowed text, and shape doing the work that
 * colour alone cannot.
 */

// ─── Crowd ────────────────────────────────────────────────────────────────────

/** What the room is doing, in the words the artist would use. */
export function crowdMood(energy: number): { label: string; color: string } {
  if (energy >= 85) return { label: 'Going off', color: COLORS.secondary };
  if (energy >= 65) return { label: 'With you', color: COLORS.positive };
  if (energy >= 45) return { label: 'Warming up', color: COLORS.gold };
  if (energy >= 25) return { label: 'Losing them', color: COLORS.warning };
  return { label: 'Flat', color: COLORS.negative };
}

/**
 * The crowd meter: a tall bar up the side of the stage with the number and
 * the mood at the top of it. Vertical on purpose -- it is in the corner of
 * your eye while you watch the pad, and a rising column reads as "more"
 * without being read.
 */
export function CrowdMeter({ energy, delta, style }: { energy: number; delta?: number; style?: StyleProp<ViewStyle> }) {
  const pct = Math.max(0, Math.min(100, energy));
  const mood = crowdMood(pct);
  return (
    <View style={[styles.meter, style]} accessibilityRole="progressbar" accessibilityLabel={`Crowd energy ${Math.round(pct)} out of 100. ${mood.label}.`}>
      <Text style={[styles.meterValue, GAME.textShadow, { color: mood.color }]}>{Math.round(pct)}</Text>
      <Text style={[styles.meterLabel, GAME.textShadow]}>{mood.label.toUpperCase()}</Text>
      <View style={styles.meterTrack}>
        <View style={[styles.meterFillWrap, { height: `${pct}%` }]}>
          <LinearGradient
            colors={[withAlpha(mood.color, 0.95), withAlpha(mood.color, 0.45)]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
      </View>
      {delta ? (
        <Text style={[styles.meterDelta, GAME.textShadow, { color: delta > 0 ? COLORS.positive : COLORS.negative }]}>
          {`${delta > 0 ? '+' : '−'}${Math.abs(Math.round(delta))}`}
        </Text>
      ) : null}
    </View>
  );
}

// ─── The bar counter ──────────────────────────────────────────────────────────

/**
 * Four beats, the current one lit, and the bar you are on written beside it.
 * The one is gold and the others are white, because the only beat that
 * matters for a cue is the one.
 */
export function BeatCounter({
  beat,
  bar,
  bars,
  playing,
}: {
  beat: number;
  bar: number;
  bars: number;
  playing: boolean;
}) {
  return (
    <View style={styles.counter}>
      <View style={styles.dots}>
        {[0, 1, 2, 3].map((b) => {
          const on = playing && beat === b;
          return (
            <View
              key={b}
              style={[
                styles.dot,
                on && styles.dotOn,
                on && b === 0 && styles.dotOne,
              ]}
            />
          );
        })}
      </View>
      <Text style={[styles.bar, GAME.textShadow]}>
        {playing ? `BAR ${Math.min(bars, bar + 1)} / ${bars}` : 'READY'}
      </Text>
    </View>
  );
}

// ─── The pad ──────────────────────────────────────────────────────────────────

const GRADE_COLOR: Record<CueGrade, string> = {
  perfect: COLORS.gold,
  great: COLORS.positive,
  ok: COLORS.accent,
  miss: COLORS.negative,
};

const CUE_ICON: Record<string, string> = {
  drop: 'flash',
  filter: 'mci:sine-wave',
  echo: 'mci:waveform',
  drive: 'mci:fire',
};

/**
 * THE ONE THING YOU TOUCH.
 *
 * A single pad the size of a hand, parked at the bottom of the screen where
 * a thumb already is. It is dead until its cue is live, then it lights in
 * the cue's own colour and names what it does. The grade of the last cue
 * stays printed on it, so you learn where "the one" actually is.
 */
export function CuePad({
  cue,
  live,
  lastGrade,
  disabled,
  onPress,
}: {
  cue: Cue | null;
  live: boolean;
  lastGrade: CueGrade | null;
  disabled?: boolean;
  onPress: () => void;
}) {
  const label = cue ? (cue.kind === 'drop' ? 'HIT' : cue.kind.toUpperCase()) : 'RIDE IT';
  const color = live ? COLORS.gold : COLORS.textMuted;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={live && cue ? `${cue.prompt}. Tap now.` : 'Wait for the cue'}
      style={({ pressed }) => [styles.padWrap, pressed && styles.padPressed]}
    >
      <View style={[styles.pad, live && styles.padLive]}>
        {live ? (
          <LinearGradient colors={GRADIENTS.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        ) : null}
        <Icon name={cue ? CUE_ICON[cue.kind] ?? 'flash' : 'ellipse-outline'} size={26} color={live ? '#2A1E05' : color} />
        <Text style={[styles.padLabel, { color: live ? '#2A1E05' : color }]}>{label}</Text>
      </View>
      {lastGrade ? (
        <Text style={[styles.grade, GAME.textShadow, { color: GRADE_COLOR[lastGrade] }]}>
          {lastGrade.toUpperCase()}
        </Text>
      ) : (
        <Text style={[styles.grade, styles.gradeGhost]}> </Text>
      )}
    </Pressable>
  );
}

/** The line that tells you what to do, in the middle of the stage. */
export function CueCall({ text, live }: { text: string; live: boolean }) {
  return (
    <Text numberOfLines={2} style={[styles.call, GAME.textShadow, live && styles.callLive]}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  // Crowd meter.
  meter: { alignItems: 'center', width: 54 },
  meterValue: { fontFamily: FONTS.families.display['800'], fontSize: 24, lineHeight: 28, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  meterLabel: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 8.5, lineHeight: 12, letterSpacing: 0.6 },
  meterTrack: {
    width: 10,
    flex: 1,
    minHeight: 90,
    marginTop: SPACING.sm,
    borderRadius: 5,
    backgroundColor: GAME.well,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: GAME.wellEdge,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  meterFillWrap: { width: '100%', overflow: 'hidden' },
  meterDelta: { fontFamily: FONTS.families.body['800'], fontSize: 13, lineHeight: 18, marginTop: 4 },

  // Beat counter.
  counter: { alignItems: 'center', gap: SPACING.sm },
  dots: { flexDirection: 'row', gap: SPACING.md },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  dotOn: { backgroundColor: COLORS.text, borderColor: COLORS.text },
  dotOne: { backgroundColor: COLORS.gold, borderColor: COLORS.gold, transform: [{ scale: 1.25 }] },
  bar: { color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 11, lineHeight: 15, letterSpacing: 1.4 },

  // Pad.
  padWrap: { alignItems: 'center' },
  padPressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
  pad: {
    width: 128,
    height: 128,
    borderRadius: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(16,12,32,0.78)',
  },
  padLive: { borderColor: COLORS.gold, borderWidth: 3 },
  padLabel: { fontFamily: FONTS.families.display['800'], fontSize: 15, lineHeight: 19, letterSpacing: 1.2 },
  grade: { fontFamily: FONTS.families.body['800'], fontSize: 13, lineHeight: 18, letterSpacing: 1.4, marginTop: SPACING.sm },
  gradeGhost: { opacity: 0 },

  // Call.
  call: {
    color: COLORS.text,
    fontFamily: FONTS.families.body['600'],
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  callLive: { color: COLORS.gold, fontFamily: FONTS.families.display['800'], fontSize: 21, lineHeight: 27, letterSpacing: -0.3 },
});

export { GRADE_COLOR };
