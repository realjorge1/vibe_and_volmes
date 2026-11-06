import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIdentityStore } from '../../store/identityStore';
import { useMetaStore } from '../../store/metaStore';
import { useGameStore } from '../../store/gameStore';
import { buildIdentitySnapshot } from '../../systems/identity/snapshot';
import { checkWeeklyNow } from '../../systems/identity/identityTick';
import {
  formatTimeLeft,
  liveStreak,
  msUntilReset,
  weeklyChallengeAt,
  weeklyIndex,
  weeklyReward,
  weeklySteps,
  type StepView,
} from '../../systems/meta/weeklyChallenge';
import type { WeeklyChallengeDef } from '../../types/weekly';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { PressableScale } from '../ui/PressableScale';
import { Tile3D } from '../fx/Tile3D';

export interface WeeklyView {
  def: WeeklyChallengeDef;
  steps: StepView[];
  done: boolean;
  /** Weeks in a row, counting this one if it's done. */
  streak: number;
  best: number;
  timeLeft: string;
  reward: { vibes: number; legacy: number };
}

/** This week's challenge as the player sees it, with the clock ticking down. */
export function useWeekly(): WeeklyView | null {
  const run = useIdentityStore((s) => s.weekly);
  const streak = useMetaStore((s) => s.weekly);
  useGameStore((s) => s.week);
  useGameStore((s) => s.lastWeekSummary);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const index = weeklyIndex(now);
  // A new real week (or the first look ever): start this life's run.
  useEffect(() => {
    if (!run || run.index !== index) checkWeeklyNow();
  }, [run, index]);
  if (!run || run.index !== index) return null;
  const def = weeklyChallengeAt(index);
  if (def.id !== run.id) return null;
  const snap = buildIdentitySnapshot();
  const steps = snap ? weeklySteps(def, run, snap) : [];
  const done = run.completedAt !== null || streak.lastIndex === index;
  const alive = liveStreak(streak, index);
  return {
    def,
    steps,
    done,
    streak: alive,
    best: streak.best,
    timeLeft: formatTimeLeft(msUntilReset(now)),
    reward: weeklyReward(done ? alive : alive + 1),
  };
}

/**
 * The weekly challenge, in full (on You): what it is, each step and how far
 * along it is, when it resets, the streak, and what finishing pays.
 */
export function WeeklyChallengeCard() {
  const w = useWeekly();
  if (!w) return null;
  const { def } = w;
  return (
    <View style={[styles.card, { borderColor: withAlpha(def.color, 0.4), backgroundColor: withAlpha(def.color, 0.07) }]}>
      <View style={styles.head}>
        <Tile3D icon={def.icon} color={def.color} size={44} />
        <View style={styles.flex}>
          <Text variant="label" color={def.color}>
            {w.done ? 'DONE THIS WEEK' : 'THIS WEEK’S CHALLENGE'}
          </Text>
          <Text variant="heading">{def.title}</Text>
          <Text variant="caption" muted>
            {def.blurb}
          </Text>
        </View>
      </View>

      <View style={styles.steps}>
        {w.steps.map((s) => (
          <View key={s.label} style={styles.step}>
            <Ionicons name={s.done ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={s.done ? COLORS.positive : COLORS.textMuted} />
            <Text variant="body" color={s.done ? COLORS.text : COLORS.textSecondary} style={styles.flex}>
              {s.label}
            </Text>
            <Text variant="caption" color={s.done ? COLORS.positive : COLORS.textMuted}>
              {s.need > 1 ? `${s.have}/${s.need}` : s.done ? 'Done' : ''}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.foot}>
        <View style={styles.footCell}>
          <Text variant="subheading" color={w.streak > 0 ? COLORS.positive : COLORS.textSecondary}>
            {`${w.streak}`}
          </Text>
          <Text variant="label" muted style={styles.footLabel}>
            {`IN A ROW · BEST ${w.best}`}
          </Text>
        </View>
        <View style={styles.footCell}>
          <Text variant="subheading" color={COLORS.gold}>
            {`+${w.reward.vibes}`}
          </Text>
          <Text variant="label" muted style={styles.footLabel}>
            {`VIBES · +${w.reward.legacy} LEGACY`}
          </Text>
        </View>
        <View style={styles.footCell}>
          <Text variant="subheading">{w.timeLeft}</Text>
          <Text variant="label" muted style={styles.footLabel}>
            {w.done ? 'NEXT ONE IN' : 'LEFT'}
          </Text>
        </View>
      </View>
      <Text variant="caption" muted center style={styles.note}>
        Same challenge for every player. New one every Monday, 00:00 UTC.
      </Text>
    </View>
  );
}

/** The Deck's one line for it: only while there's something left to do. */
export function WeeklyChallengeRow({ onPress }: { onPress: () => void }) {
  const w = useWeekly();
  if (!w || w.done) return null;
  const doneSteps = w.steps.filter((s) => s.done).length;
  const next = w.steps.find((s) => !s.done);
  return (
    <PressableScale onPress={onPress} scaleTo={0.98} style={[styles.row, { borderColor: withAlpha(w.def.color, 0.35) }]}>
      <Tile3D icon={w.def.icon} color={w.def.color} size={34} />
      <View style={styles.flex}>
        <Text variant="label" color={w.def.color}>
          {`THIS WEEK’S CHALLENGE · ${doneSteps}/${w.steps.length}`}
        </Text>
        <Text variant="subheading" numberOfLines={1}>
          {w.def.title}
        </Text>
        {next ? (
          <Text variant="caption" muted numberOfLines={1}>
            {`Next: ${next.label}${next.need > 1 ? ` (${next.have}/${next.need})` : ''}`}
          </Text>
        ) : null}
      </View>
      <View style={styles.rowRight}>
        <Text variant="caption" weight="semibold">
          {w.timeLeft}
        </Text>
        <Text variant="label" muted style={styles.footLabel}>
          LEFT
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: RADIUS.lg - 2, borderWidth: 1, padding: SPACING.md, marginBottom: SPACING.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  steps: { marginTop: SPACING.md, gap: SPACING.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  foot: {
    flexDirection: 'row',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  footCell: { flex: 1, alignItems: 'center', gap: 2 },
  footLabel: { fontSize: 8.5, letterSpacing: 1 },
  note: { marginTop: SPACING.md, fontSize: 11 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg - 2,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginBottom: SPACING.base,
  },
  rowRight: { alignItems: 'flex-end', gap: 2 },
});
