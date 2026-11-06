import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fameStars, starGlyphs, type StarGlyph } from '../../systems/progression/fameStars';
import { COLORS } from '../../constants/theme';
import { Text } from '../ui/Typography';

const GLYPH: Record<StarGlyph, 'star' | 'star-half' | 'star-outline'> = {
  full: 'star',
  half: 'star-half',
  empty: 'star-outline',
};

export const STAR_COLOR = COLORS.gold;

/** Five stars in half steps; filled ones gold, the rest a faint outline. */
export function StarRow({ stars, size = 13 }: { stars: number; size?: number }) {
  return (
    <View style={styles.stars}>
      {starGlyphs(stars).map((g, i) => (
        <Ionicons
          key={i}
          name={GLYPH[g]}
          size={size}
          color={g === 'empty' ? 'rgba(255,255,255,0.22)' : STAR_COLOR}
        />
      ))}
    </View>
  );
}

/**
 * The fame meter the world reacts to: stars, the tier's name, and how far
 * the next tier is. The Deck's headline number.
 */
export function FameStars({ fans }: { fans: number }) {
  const view = fameStars(fans);
  return (
    <View style={styles.row}>
      <StarRow stars={view.stars} />
      <Text variant="caption" weight="semibold" color={view.color} numberOfLines={1} style={styles.label}>
        {view.label}
      </Text>
      {view.next ? (
        <Text variant="caption" color={COLORS.textMuted} numberOfLines={1} style={styles.next}>
          {`${Math.round(view.progress * 100)}% to ${view.next.label}`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stars: { flexDirection: 'row', gap: 1 },
  label: { flexShrink: 0 },
  next: { flexShrink: 1, fontSize: 11 },
});
