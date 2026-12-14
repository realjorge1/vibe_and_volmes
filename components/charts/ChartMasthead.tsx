import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { BillboardRow, ChartHonors } from '../../types/billboard';
import { Text } from '../ui/Typography';
import { Icon } from '../kit/Icon';
import { Surface } from '../kit/Surface';
import { COLORS, FONTS, GRADIENTS, RADIUS, SPACING } from '../../constants/theme';

/**
 * THE TOP OF THE CHART PAGE.
 *
 * A chart is a publication, and a publication opens with a masthead: the
 * name of the thing, the week it covers, and one sentence telling you what
 * this week was. Then the honours — the four records the week is actually
 * about — as a row of cards you can read in a second without scrolling a
 * hundred rows looking for the story.
 */

export function ChartMasthead({ dateLine, headline }: { dateLine: string; headline: string }) {
  return (
    <View style={styles.masthead}>
      <View style={styles.wordmarkRow}>
        <LinearGradient
          colors={GRADIENTS.gold}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.mark}
        >
          <Icon name="mci:chart-line-variant" size={17} color="#2A1E05" />
        </LinearGradient>
        <View style={styles.flex}>
          <Text style={styles.wordmark}>BILLBOARD</Text>
          <Text style={styles.date}>{dateLine.toUpperCase()}</Text>
        </View>
      </View>
      <Text style={styles.headline}>{headline}</Text>
    </View>
  );
}

interface HonorCardProps {
  label: string;
  row: BillboardRow | null;
  color: string;
  icon: string;
  onPress?: (row: BillboardRow) => void;
}

function HonorCard({ label, row, color, icon, onPress }: HonorCardProps) {
  if (!row) return null;
  const card = (
    <Surface tone="flat" tint={color} tintStrength={0.2} radius={RADIUS.md} style={styles.honor}>
      <View style={styles.honorHead}>
        <Icon name={icon} size={12} color={color} />
        <Text numberOfLines={1} style={[styles.honorLabel, { color }]}>
          {label.toUpperCase()}
        </Text>
      </View>
      <Text numberOfLines={1} style={styles.honorTitle}>
        {row.title}
      </Text>
      <Text numberOfLines={1} style={styles.honorArtist}>
        {row.artist}
      </Text>
      <Text style={[styles.honorRank, { color }]}>{`No. ${row.rank}`}</Text>
    </Surface>
  );
  if (!onPress) return card;
  return (
    <Pressable
      onPress={() => onPress(row)}
      style={({ pressed }) => [styles.honorWrap, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${row.title} by ${row.artist}, number ${row.rank}`}
    >
      {card}
    </Pressable>
  );
}

/** The four records the week is about, side by side. */
export function HonorsStrip({
  honors,
  onPress,
}: {
  honors: ChartHonors;
  onPress?: (row: BillboardRow) => void;
}) {
  const cards: HonorCardProps[] = [
    { label: 'No. 1', row: honors.numberOne, color: COLORS.gold, icon: 'trophy' },
    { label: 'Hot shot debut', row: honors.hotShotDebut, color: COLORS.accent, icon: 'sparkles' },
    { label: 'Greatest gainer', row: honors.greatestGainer, color: COLORS.positive, icon: 'trending-up' },
    { label: 'Biggest fall', row: honors.biggestFall, color: COLORS.negative, icon: 'trending-down' },
  ];
  const shown = cards.filter((c) => c.row !== null);
  if (shown.length === 0) return null;
  return (
    <View style={styles.honors}>
      {shown.map((c) => (
        <HonorCard key={c.label} {...c} onPress={onPress} />
      ))}
    </View>
  );
}

const CARD_GAP = SPACING.sm;

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },

  masthead: { marginBottom: SPACING.base },
  wordmarkRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  mark: { width: 30, height: 30, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  wordmark: {
    color: COLORS.text,
    fontFamily: FONTS.families.display['900'],
    fontSize: 21,
    lineHeight: 24,
    letterSpacing: 1.6,
  },
  date: {
    color: COLORS.textMuted,
    fontFamily: FONTS.families.body['700'],
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1,
  },
  headline: {
    color: COLORS.text,
    fontFamily: FONTS.families.display['700'],
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.5,
    marginTop: SPACING.md,
  },

  honors: { flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP, marginBottom: SPACING.base },
  // Two to a row: the strip stays readable at a hundred rows' worth of density.
  honorWrap: { flexGrow: 1, flexBasis: 150 },
  honor: { padding: SPACING.md, minHeight: 92, flex: 1 },
  honorHead: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  honorLabel: { fontFamily: FONTS.families.body['800'], fontSize: 9, lineHeight: 13, letterSpacing: 0.7 },
  honorTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 14, lineHeight: 19, marginTop: 6 },
  honorArtist: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 12, lineHeight: 16 },
  honorRank: { fontFamily: FONTS.families.body['800'], fontSize: 12, lineHeight: 16, marginTop: 4 },
});
