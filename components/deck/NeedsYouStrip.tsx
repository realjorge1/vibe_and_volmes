import React from 'react';
import { ScrollView, StyleSheet, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { DeckAlert } from '../../hooks/useDeckAlerts';
import { COLORS, FONTS, SPACING, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';

type Glyph = keyof typeof Ionicons.glyphMap;

/**
 * What else wants the artist (a show tonight, award night, offers): one row
 * of chips that slides sideways, so the Deck itself never scrolls.
 */
export function NeedsYouStrip({ alerts }: { alerts: DeckAlert[] }) {
  if (alerts.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.strip}
    >
      {alerts.map((a) => (
        <Pressable key={a.id} onPress={a.onPress} accessibilityRole="button" accessibilityLabel={`${a.title}. ${a.sub}`}>
          {({ pressed }) => (
            <View style={[styles.chip, { backgroundColor: withAlpha(a.tone, pressed ? 0.24 : 0.14) }]}>
              <Ionicons name={a.icon as Glyph} size={15} color={a.tone} />
              <Text numberOfLines={1} style={styles.label}>
                {a.title}
              </Text>
            </View>
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, marginTop: SPACING.md },
  row: { gap: SPACING.sm, paddingHorizontal: SPACING.base + 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
  },
  label: { color: COLORS.text, fontFamily: FONTS.families.display['700'], fontSize: 15, lineHeight: 19, letterSpacing: 0.4 },
});
