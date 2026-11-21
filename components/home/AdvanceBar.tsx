import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, SPACING } from '../../constants/theme';
import { Button } from '../ui/Button';
import { Text } from '../ui/Typography';
import { formatDate, formatWait } from '../../utils/formatters';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { advanceGate, type AdvanceGate } from '../../systems/live/energySystem';
import { playSfx } from '../../audio/sfx/sfx';

const TICK_MS = 15_000;

/** The calendar's gate, kept fresh: energy can arrive while the screen just sits there. */
export function useAdvanceGate(): AdvanceGate {
  const energy = usePlayerStore((s) => s.player?.stats.energy ?? 0);
  const week = useGameStore((s) => s.week);
  const [, tick] = useState(0);
  const gate = advanceGate();

  useEffect(() => {
    if (!gate.locked) return;
    const timer = setInterval(() => tick((n) => n + 1), TICK_MS);
    return () => clearInterval(timer);
  }, [gate.locked, energy, week]);

  return gate;
}

interface Props {
  pendingCount: number;
  /** The month advancing would move into. */
  nextWeek: number;
  onAdvance: () => void;
  /** Open the decision that is blocking the month. */
  onJumpToDecision: () => void;
}

/**
 * The one primary action in the game, pinned above the dock so it never
 * moves. While decisions are pending it can't advance time, so it opens
 * what's blocking instead. Out of energy, the calendar waits: it says
 * how long, and everything else in the game stays open.
 */
export function AdvanceBar({
  pendingCount,
  nextWeek,
  onAdvance,
  onJumpToDecision,
}: Props) {
  const gate = useAdvanceGate();
  const blocked = pendingCount > 0;
  const waiting = !blocked && gate.locked;

  const label = blocked
    ? `${pendingCount} decision${pendingCount === 1 ? '' : 's'} waiting`
    : waiting
      ? `Next month in ${formatWait(gate.msLeft)}`
      : gate.cost > 0
        ? `Advance to ${formatDate(nextWeek)} · ${gate.cost} energy`
        : `Advance to ${formatDate(nextWeek)}`;

  return (
    <View style={styles.bar}>
      {waiting ? (
        <Text variant="caption" color={COLORS.textSecondary} center style={styles.note}>
          Out of energy. Your phone and your story are still open.
        </Text>
      ) : null}
      <Button
        label={label}
        icon={blocked ? 'albums' : waiting ? 'battery-dead' : 'play-forward'}
        variant={blocked || waiting ? 'secondary' : 'brand'}
        size="lg"
        onPress={blocked ? onJumpToDecision : waiting ? () => playSfx('locked') : onAdvance}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: SPACING.base + 4,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  note: { marginBottom: SPACING.sm },
});
