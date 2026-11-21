import { shortDate } from '../../utils/formatters';
import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useIdentityStore } from '../../store/identityStore';
import { useGameStore } from '../../store/gameStore';
import { getAesthetic } from '../../data/eras/eraStyles';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { ArtistPortrait } from './ArtistPortrait';

/**
 * Every look the artist has had, in order: the face as picked, then each
 * era's look. Same person all the way along.
 */
export function LooksStrip() {
  const eras = useIdentityStore((s) => s.eras);
  const week = useGameStore((s) => s.week);
  const cards = [
    { id: 'start', aesthetic: null as string | null, title: 'Before the eras', sub: 'Year 1', color: COLORS.textSecondary },
    ...eras.map((e) => ({
      id: e.id,
      aesthetic: e.aesthetic,
      title: `${e.name} era`,
      sub: `${getAesthetic(e.aesthetic)?.label ?? e.aesthetic} · ${shortDate(e.startedWeek)}–${shortDate(e.endedWeek ?? week)}`,
      color: e.color,
    })),
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
      {cards.map((c) => (
        <View key={c.id} style={styles.card}>
          <View style={styles.frame}>
            <ArtistPortrait size={92} height={115} shape="rounded" radius={14} aesthetic={c.aesthetic} color={c.color} />
          </View>
          <View style={styles.nameRow}>
            <View style={[styles.dot, { backgroundColor: c.color }]} />
            <Text variant="caption" weight="semibold" numberOfLines={1} style={styles.name}>
              {c.title}
            </Text>
          </View>
          <Text variant="label" muted numberOfLines={1} style={styles.sub}>
            {c.sub.toUpperCase()}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rail: { gap: SPACING.md, paddingVertical: SPACING.xs, paddingHorizontal: 2 },
  card: { width: 96, alignItems: 'center' },
  frame: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: withAlpha('#FFFFFF', 0.14),
    padding: 1,
    boxShadow: '0px 10px 20px rgba(0,0,0,0.45)',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: SPACING.sm, maxWidth: 96 },
  dot: { width: 6, height: 6, borderRadius: RADIUS.full },
  name: { flexShrink: 1 },
  sub: { fontSize: 8.5, letterSpacing: 0.6, marginTop: 2 },
});
