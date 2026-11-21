import { shortDate } from '../../utils/formatters';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Player } from '../../types/player';
import { useProgressionStore } from '../../store/progressionStore';
import { levelInfo, levelProgress } from '../../constants/progression';
import { fameStars } from '../../systems/progression/fameStars';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { PressableScale } from '../ui/PressableScale';
import { StarRow } from './FameStars';
import { ArtistPortrait } from '../look/ArtistPortrait';
import { HudBar } from '../game/HudBar';

interface Props {
  player: Player;
  week: number;
  age: number;
  /** The avatar: who you are. */
  onPressAvatar: () => void;
  /** The book: your story. */
  onPressStory: () => void;
}

/**
 * The Deck's top bar, like a console home: the artist's face (tap: You),
 * their name, fame stars and the one line that says where they are, the
 * Story on the right, then the resources. A thin XP line closes it off.
 */
export function DeckHeader({ player, week, age, onPressAvatar, onPressStory }: Props) {
  const xp = useProgressionStore((s) => s.xp);
  const prog = levelProgress(xp);
  const info = levelInfo(prog.level);

  return (
    <View style={styles.header}>
      <View style={styles.top}>
        <PressableScale onPress={onPressAvatar} scaleTo={0.94} accessibilityLabel="You">
          <ArtistPortrait size={48} color={info.color} />
        </PressableScale>

        <View style={styles.identity}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.name}>
            {player.artistName.toUpperCase()}
          </Text>
          <View style={styles.sub}>
            <StarRow stars={fameStars(player.stats.fans).stars} size={11} />
            <Text variant="label" color={COLORS.textSecondary} numberOfLines={1} style={styles.subText}>
              {`LV ${prog.level} · ${shortDate(week).toUpperCase()} · AGE ${age}`}
            </Text>
          </View>
        </View>

        <PressableScale onPress={onPressStory} scaleTo={0.9} style={styles.book} accessibilityLabel="Your story">
          <Ionicons name="book-outline" size={22} color={COLORS.textSecondary} />
        </PressableScale>
      </View>

      <HudBar style={styles.hud} />

      <View style={styles.xpTrack}>
        <View style={[styles.xpFill, { backgroundColor: info.color, width: `${Math.round(Math.max(0, Math.min(1, prog.ratio)) * 100)}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: SPACING.base + 4,
    paddingTop: SPACING.sm,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  identity: { flex: 1 },
  name: {
    color: COLORS.text,
    fontFamily: FONTS.families.display['800'],
    fontSize: 25,
    lineHeight: 29,
    letterSpacing: 0.3,
  },
  sub: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: 1 },
  subText: { fontSize: 10.5, letterSpacing: 0.8, flexShrink: 1 },
  book: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  hud: { marginTop: SPACING.md },
  xpTrack: { height: 2, marginTop: SPACING.md, borderRadius: 1, backgroundColor: COLORS.hairline, overflow: 'hidden' },
  xpFill: { height: 2, borderRadius: 1 },
});
