import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import type { ArtistChartRow, BillboardRow, ChartBullet } from '../../types/billboard';
import { gain } from '../../systems/charts/billboard';
import { formatStreams } from '../../utils/statHelpers';
import { Text } from '../ui/Typography';
import { Icon } from '../kit/Icon';
import { Surface } from '../kit/Surface';
import { COLORS, FONTS, RADIUS, SPACING, withAlpha } from '../../constants/theme';

/**
 * ONE ROW OF THE CHART.
 *
 * A chart row is a dense little table, and the thing that makes it readable
 * is that every row is laid out on exactly the same grid: rank, move, the
 * record, then last / peak / weeks in three fixed columns. The eye scans
 * straight down each column. Nothing is centred, nothing reflows, and the
 * numbers are tabular so the digits line up between rows.
 *
 * The artist's own rows are the only ones that are lit. On a hundred-row
 * screen that is what lets you find yourself at a glance.
 */

const MOVE: Record<'up' | 'down' | 'flat' | 'new', { color: string; icon: string }> = {
  up: { color: COLORS.positive, icon: 'caret-up' },
  down: { color: COLORS.negative, icon: 'caret-down' },
  flat: { color: COLORS.textMuted, icon: 'remove' },
  new: { color: COLORS.accent, icon: 'sparkles' },
};

/** The short tag a bullet prints as, and its colour. */
const BULLET: Record<ChartBullet, { label: string; color: string } | null> = {
  top: null, // the rank already says it
  'hot-shot-debut': { label: 'HOT SHOT DEBUT', color: COLORS.gold },
  'greatest-gainer': { label: 'GREATEST GAINER', color: COLORS.positive },
  new: { label: 'NEW', color: COLORS.accent },
  reentry: { label: 'RE-ENTRY', color: COLORS.primaryLight },
  'new-peak': { label: 'NEW PEAK', color: COLORS.gold },
  rival: { label: 'RIVAL', color: COLORS.secondary },
};

function MoveCell({ pos, last }: { pos: number; last: number | null }) {
  const places = gain(pos, last);
  const kind = last === null ? 'new' : places > 0 ? 'up' : places < 0 ? 'down' : 'flat';
  const m = MOVE[kind];
  return (
    <View style={styles.move}>
      <Icon name={m.icon} size={kind === 'new' ? 11 : 14} color={m.color} />
      {kind === 'up' || kind === 'down' ? (
        <Text style={[styles.moveText, { color: m.color }]}>{Math.abs(places)}</Text>
      ) : null}
    </View>
  );
}

/** One of the three small columns on the right. */
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function ChartRowItem({ row, onPress }: { row: BillboardRow; onPress?: () => void }) {
  const tags = row.bullets.map((b) => BULLET[b]).filter((b): b is { label: string; color: string } => b !== null);
  const top = row.rank === 1;
  const body = (
    <Surface
      tone={row.isPlayer ? 'raised' : 'flat'}
      tint={row.isPlayer ? COLORS.gold : row.isRival ? COLORS.secondary : undefined}
      tintStrength={row.isPlayer ? 0.18 : 0.1}
      radius={RADIUS.md}
      style={styles.card}
    >
      <View style={styles.rankCol}>
        <Text
          style={[
            styles.rank,
            top && styles.rankTop,
            row.rank >= 100 && styles.rankSmall,
            row.isPlayer && styles.rankMine,
          ]}
        >
          {row.rank}
        </Text>
        <MoveCell pos={row.rank} last={row.last} />
      </View>

      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.title, row.isPlayer && styles.titleMine]}>
          {row.title}
        </Text>
        <Text numberOfLines={1} style={styles.artist}>
          {row.artist}
        </Text>
        {tags.length > 0 ? (
          <View style={styles.tags}>
            {tags.slice(0, 2).map((t) => (
              <View key={t.label} style={[styles.tag, { backgroundColor: withAlpha(t.color, 0.16) }]}>
                <Text style={[styles.tagText, { color: t.color }]}>{t.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.stats}>
        <Stat label="LAST" value={row.last === null ? '—' : String(row.last)} />
        <Stat label="PEAK" value={String(row.peak)} />
        <Stat label="WKS" value={String(row.weeks)} />
      </View>
    </Surface>
  );

  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${row.title} by ${row.artist}, number ${row.rank}${
        row.last === null ? ', new entry' : `, was ${row.last}`
      }, peak ${row.peak}, ${row.weeks} weeks on`}
      style={({ pressed }) => (pressed ? styles.pressed : undefined)}
    >
      {body}
    </Pressable>
  );
}

/** The artists table: the same grid, with standing instead of a record. */
export function ArtistRowItem({ row, onPress }: { row: ArtistChartRow; onPress?: () => void }) {
  const body = (
    <Surface
      tone={row.isPlayer ? 'raised' : 'flat'}
      tint={row.isPlayer ? COLORS.gold : undefined}
      tintStrength={0.18}
      radius={RADIUS.md}
      style={styles.card}
    >
      <View style={styles.rankCol}>
        <Text style={[styles.rank, row.rank === 1 && styles.rankTop, row.isPlayer && styles.rankMine]}>
          {row.rank}
        </Text>
        <MoveCell pos={row.rank} last={row.last} />
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.title, row.isPlayer && styles.titleMine]}>
          {row.name}
        </Text>
        <Text numberOfLines={1} style={styles.artist}>
          {row.entries === 0
            ? 'Nothing on the chart this week'
            : `${row.entries} on the chart · best of ${row.best}`}
        </Text>
      </View>
      <View style={styles.stats}>
        <Stat label="PTS" value={formatStreams(row.points)} />
        <Stat label="BEST" value={row.best === null ? '—' : String(row.best)} />
      </View>
    </Surface>
  );
  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${row.name}, number ${row.rank}`}
      style={({ pressed }) => (pressed ? styles.pressed : undefined)}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: 9,
    paddingHorizontal: SPACING.md,
    marginBottom: 6,
  },

  // Rank + move, on a fixed width so every row's record starts at the same x.
  rankCol: { width: 48, alignItems: 'center' },
  rank: {
    color: COLORS.text,
    fontFamily: FONTS.families.display['800'],
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  rankSmall: { fontSize: 22, lineHeight: 26 },
  rankTop: { color: COLORS.gold },
  rankMine: { color: COLORS.gold },
  move: { flexDirection: 'row', alignItems: 'center', gap: 1, height: 16 },
  moveText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.families.body['700'],
    fontSize: 11,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
  },

  body: { flex: 1, minWidth: 0 },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 15, lineHeight: 20 },
  titleMine: { color: COLORS.gold },
  artist: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 12.5, lineHeight: 17 },
  tags: { flexDirection: 'row', gap: 4, marginTop: 4 },
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: RADIUS.sm },
  tagText: { fontFamily: FONTS.families.body['800'], fontSize: 8.5, lineHeight: 12, letterSpacing: 0.5 },

  stats: { flexDirection: 'row', gap: SPACING.sm },
  stat: { width: 30, alignItems: 'center' },
  statValue: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.families.body['700'],
    fontSize: 13,
    lineHeight: 17,
    fontVariant: ['tabular-nums'],
  },
  statLabel: { color: COLORS.textMuted, fontFamily: FONTS.families.body['600'], fontSize: 8, lineHeight: 11, letterSpacing: 0.6 },
});
