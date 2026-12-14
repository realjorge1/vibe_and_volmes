import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text } from '../ui/Typography';
import { PressableScale } from '../ui/PressableScale';
import { useAudioStore } from '../../store/audioStore';
import { COLORS, GRADIENTS, RADIUS, SPACING, ifAnimated } from '../../constants/theme';

type Step = 'booth' | 'beat' | 'lyrics' | 'record' | 'mix' | 'release' | 'finalize';

const STEPS: Step[] = ['beat', 'lyrics', 'record', 'mix', 'release', 'finalize'];
const STEP_LABEL = ['Beat', 'Lyrics', 'Record', 'Mix', 'Release', 'Finalize'];
/** Voice first. The Swipe is the step between these and draws its own screen. */
const VOICE_STEPS: Step[] = ['booth', 'beat', 'release', 'finalize'];
const VOICE_LABEL = ['Record', 'Beat', 'Release', 'Finalize'];

/** Pipeline header: back button, lit step tracker, title. */
export function StepHeader({
  step,
  title,
  subtitle,
  onBack,
}: {
  step: Step;
  title: string;
  subtitle?: string;
  onBack: () => void;
}) {
  const voiceFirst = useAudioStore((s) => s.draft?.voiceFirst ?? false);
  const steps = voiceFirst ? VOICE_STEPS : STEPS;
  const labels = voiceFirst ? VOICE_LABEL : STEP_LABEL;
  // Writing the words happens from the booth when the voice comes first.
  const idx = steps.indexOf(voiceFirst && step === 'lyrics' ? 'booth' : step);
  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <PressableScale onPress={onBack} hitSlop={10} scaleTo={0.9} style={styles.back}>
          <Ionicons name="chevron-back" size={24} color={COLORS.text} />
        </PressableScale>
        <View style={styles.dots}>
          {steps.map((s, i) => (
            <View
              key={s}
              style={[
                styles.dot,
                { width: i === idx ? 26 : 10 },
              ]}
            >
              {i <= idx && (
                <LinearGradient
                  colors={GRADIENTS.primary}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={[StyleSheet.absoluteFill, styles.dotRound]}
                />
              )}
            </View>
          ))}
        </View>
        <Text variant="label" muted style={styles.count}>
          {`${idx + 1}/${steps.length}`}
        </Text>
      </View>
      <Animated.View entering={ifAnimated(FadeInDown.duration(380).springify().damping(16))}>
        <Text variant="caption" weight="semibold" color={COLORS.primaryLight} style={styles.eyebrow}>
          {`Step ${idx + 1} · ${labels[idx] ?? ''}`}
        </Text>
        <Text variant="title" style={styles.title}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" muted style={styles.sub}>
            {subtitle}
          </Text>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: SPACING.sm, marginBottom: SPACING.base },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    width: 38,
    height: 38,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { height: 8, borderRadius: RADIUS.full, backgroundColor: COLORS.surface3, overflow: 'hidden' },
  dotRound: { borderRadius: RADIUS.full },
  count: { width: 38, textAlign: 'right' },
  eyebrow: { marginTop: SPACING.base },
  title: { marginTop: 4, fontSize: 25, lineHeight: 31, letterSpacing: -0.6 },
  sub: { marginTop: SPACING.xs, lineHeight: 18 },
});
