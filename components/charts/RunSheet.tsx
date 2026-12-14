import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { BillboardRow, ChartRun } from '../../types/billboard';
import type { ChartEntry } from '../../types/music';
import { runSummary } from '../../systems/charts/billboard';
import { shortDate } from '../../utils/formatters';
import { formatStreams } from '../../utils/statHelpers';
import { Text } from '../ui/Typography';
import { Sheet } from '../kit/Bits';
import { Surface } from '../kit/Surface';
import { LineChart } from '../kit/LineChart';
import { ChartBreakdown } from '../music/ChartBreakdown';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';

/**
 * WHAT ONE RECORD DID, drawn.
 *
 * The chart screen can only ever show this week. The run is the other half
 * of the story: where a record came in, how far it climbed, what it peaked
 * at, how long it stayed. It is the thing a player screenshots.
 *
 * The graph is drawn on NEGATED positions, because on a chart a smaller
 * number is better and a line that falls as a song rises reads as a lie.
 * The axis is therefore unlabelled by design — the three numbers above it
 * (peak, weeks, now) carry the scale, and every point is labelled with the
 * month it belongs to.
 */

function Figure({ label, value, color = COLORS.text }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.figure}>
      <Text style={[styles.figureValue, { color }]}>{value}</Text>
      <Text style={styles.figureLabel}>{label.toUpperCase()}</Text>
    </View>
  );
}

interface Props {
  visible: boolean;
  onClose: () => void;
  row: BillboardRow | null;
  run: ChartRun | null;
  /** The artist's own chart entries, for the "why it charted" reading. */
  history?: readonly ChartEntry[];
}

export function RunSheet({ visible, onClose, row, run, history }: Props) {
  if (!row) return null;

  // The last entry for this song carries why it landed where it did. Only the
  // artist's own records have one: the world's songs are a score, not a story.
  const why = row.trackId
    ? [...(history ?? [])]
        .filter((e) => e.trackId === row.trackId && e.factors)
        .sort((a, b) => b.week - a.week)[0]
    : undefined;

  // Labels thin out as a run gets long, or they collide into a grey smear.
  const every = run ? Math.max(1, Math.ceil(run.weeks.length / 6)) : 1;

  return (
    <Sheet visible={visible} onClose={onClose} title={row.title}>
      <Text style={styles.artist}>{row.artist}</Text>

      <View style={styles.figures}>
        {/* A run knows whether the record is still on the chart; a bare row is this week's. */}
        <Figure
          label="This week"
          value={run ? (run.current === null ? 'Off' : `#${run.current}`) : `#${row.rank}`}
          color={COLORS.gold}
        />
        <Figure label="Peak" value={`#${run?.peak ?? row.peak}`} />
        <Figure label="Weeks on" value={String(run?.weeksOn ?? row.weeks)} />
        <Figure label="Last week" value={row.last === null ? '—' : `#${row.last}`} />
      </View>

      {run && run.positions.length > 1 ? (
        <Surface tone="well" radius={RADIUS.lg} style={styles.graph}>
          <Text style={styles.graphTitle}>The run</Text>
          <LineChart
            data={run.positions.map((p) => -p)}
            labels={run.weeks.map((w, i) => (i % every === 0 ? shortDate(w) : ''))}
            color={row.isPlayer ? COLORS.gold : COLORS.primaryLight}
            height={132}
          />
          <Text style={styles.summary}>{runSummary(run)}</Text>
        </Surface>
      ) : (
        <Surface tone="well" radius={RADIUS.lg} style={styles.graph}>
          <Text style={styles.summary}>
            {run
              ? `Entered at ${run.debutPosition}. One week in — the run starts here.`
              : 'Its run is not on record. The chart only keeps your own songs week by week.'}
          </Text>
        </Surface>
      )}

      {typeof row.streams === 'number' && row.streams > 0 ? (
        <Text style={styles.streams}>{`${formatStreams(row.streams)} streams this month`}</Text>
      ) : null}

      {why?.factors ? (
        <View style={styles.why}>
          <ChartBreakdown
            factors={why.factors}
            score={why.score}
            position={why.position}
            beatenBy={why.beatenBy}
          />
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  artist: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 15, lineHeight: 20, marginTop: -SPACING.xs },

  figures: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.base },
  figure: { flex: 1, alignItems: 'center' },
  figureValue: {
    fontFamily: FONTS.families.display['800'],
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  figureLabel: { color: COLORS.textMuted, fontFamily: FONTS.families.body['600'], fontSize: 9, lineHeight: 13, letterSpacing: 0.6, marginTop: 2 },

  graph: { padding: SPACING.base, marginTop: SPACING.base },
  graphTitle: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['700'], fontSize: 12, lineHeight: 16, letterSpacing: 0.6, marginBottom: SPACING.sm },
  summary: { color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 14, lineHeight: 20, marginTop: SPACING.sm },
  streams: { color: COLORS.textMuted, fontFamily: FONTS.families.body['500'], fontSize: 12.5, lineHeight: 17, marginTop: SPACING.md, textAlign: 'center' },
  why: { marginTop: SPACING.base },
});
