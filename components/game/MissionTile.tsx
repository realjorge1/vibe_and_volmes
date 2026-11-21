import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';

type Glyph = keyof typeof Ionicons.glyphMap;

export interface Mission {
  id: string;
  icon: string;
  tone: string;
  title: string;
  sub: string;
  onPress: () => void;
}

/** One thing waiting on the artist: its icon in its color, the title, one line of why. */
function MissionRow({ mission }: { mission: Mission }) {
  const { icon, tone, title, sub, onPress } = mission;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title}>
      {({ pressed }) => (
        <View style={[styles.row, pressed && styles.rowPressed]}>
          <Ionicons name={icon as Glyph} size={20} color={tone} />
          <View style={styles.text}>
            <Text variant="subheading" numberOfLines={1}>
              {title}
            </Text>
            <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>
              {sub}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
        </View>
      )}
    </Pressable>
  );
}

/** What's waiting on the artist, as one tidy stack. */
export function MissionGrid({ missions }: { missions: readonly Mission[] }) {
  return (
    <View style={styles.stack}>
      {missions.map((m) => (
        <MissionRow key={m.id} mission={m} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: SPACING.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  rowPressed: { backgroundColor: COLORS.surface2 },
  text: { flex: 1 },
});
