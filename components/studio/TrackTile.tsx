import React from 'react';
import { View, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import type { ProducedSong } from '../../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { GlossIcon, Icon } from '../kit/Icon';

/** "3:24" */
export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const NOTE_COLORS = ['#8FB8FF', '#E4DEFF', '#7C9CFF'] as const;

/** One of your songs as a small card: a note, its name, how long it runs. */
export function TrackTile({
  song,
  index = 0,
  onPress,
  onMore,
  style,
}: {
  song: ProducedSong;
  index?: number;
  onPress: () => void;
  onMore?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.flex, style]} accessibilityRole="button" accessibilityLabel={`Play ${song.title}`}>
      {({ pressed }) => (
        <View style={[styles.tile, pressed && styles.pressed]}>
          <View style={styles.top}>
            <GlossIcon name={index % 2 === 0 ? 'musical-note' : 'musical-notes'} size={30} color={NOTE_COLORS[index % NOTE_COLORS.length]} pad={0.1} />
            {onMore ? (
              <Pressable onPress={onMore} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${song.title}: more`}>
                <Icon name="ellipsis-vertical" size={16} color={COLORS.textSecondary} />
              </Pressable>
            ) : null}
          </View>
          <View style={styles.bottom}>
            <View style={styles.flex}>
              <Text numberOfLines={1} style={styles.title}>
                {song.title}
              </Text>
              <Text numberOfLines={1} style={styles.sub}>
                {formatDuration(song.durationSec)}
              </Text>
            </View>
            <Icon name="play-circle" size={20} color={COLORS.primaryLight} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  tile: {
    height: 118,
    padding: SPACING.md,
    justifyContent: 'space-between',
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 18, letterSpacing: -0.2 },
  sub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12, lineHeight: 16, marginTop: 1 },
});
