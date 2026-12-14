import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { ChartFactorBreakdown } from '../../types/music';
import { CHART_FACTOR_ROWS, rankLine, weakestFactor } from '../../systems/charts/chartRead';
import { Text } from '../ui/Typography';
import { Card } from '../ui/Card';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';



function Bar({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.barRow}>
      <Text variant="caption" muted style={styles.barLabel}>
        {label}
      </Text>
      <View style={styles.barTrack}>
        <View
          style={{
            width: `${Math.max(0, Math.min(100, value))}%`,
            height: '100%',
            borderRadius: RADIUS.full,
            backgroundColor: COLORS.accent,
          }}
        />
      </View>
      <Text variant="caption" style={styles.barVal}>
        {value}
      </Text>
    </View>
  );
}

/**
 * "Why it charted" — the six forces behind a song's chart position.
 *
 * Shown both before release (as a forecast on the finalize step) and after,
 * on the chart screen, where the player is actually asking the question.
 * Passing `position` and `beatenBy` turns it from a bar chart into an answer.
 */
export function ChartBreakdown({
  factors,
  score,
  position,
  beatenBy,
}: {
  factors: ChartFactorBreakdown;
  score?: number;
  /** Where it landed. With `beatenBy`, the card explains the rank. */
  position?: number;
  /** How many of the world's records out-scored it. */
  beatenBy?: number;
}) {
  const explains = typeof position === 'number' && typeof beatenBy === 'number';
  const weak = explains ? weakestFactor(factors) : null;
  return (
    <Card accent={COLORS.accent}>
      <View style={styles.head}>
        <Text variant="label" muted>
          {explains ? `WHY #${position}` : 'WHY IT CHARTED'}
        </Text>
        {typeof score === 'number' ? (
          <Text variant="subheading" color={COLORS.accent}>
            Chart score {score}
          </Text>
        ) : null}
      </View>
      {explains ? (
        <Text variant="caption" style={styles.rank}>
          {rankLine(position, beatenBy)}
        </Text>
      ) : null}
      <View style={styles.bars}>
        {CHART_FACTOR_ROWS.map(({ key, label }) => (
          <Bar key={key} label={label} value={Math.round(factors[key])} />
        ))}
      </View>
      {weak && position !== 1 ? (
        <Text variant="caption" muted style={styles.rank}>
          {`Weakest link: ${weak.label.toLowerCase()}.`}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rank: { marginTop: SPACING.sm },
  bars: { marginTop: SPACING.sm, gap: SPACING.sm },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  barLabel: { width: 84 },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.surface3,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  barVal: { width: 26, textAlign: 'right' },
});
