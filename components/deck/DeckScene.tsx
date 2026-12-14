import React, { useMemo } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import type { ViewStyle } from 'react-native';
import type { Player } from '../../types/player';
import type { Condition } from '../../systems/look/condition';
import { portraitGrade } from '../../systems/look/condition';
import { useStatusStore } from '../../store/statusStore';
import { useProgressionStore } from '../../store/progressionStore';
import { useLegalStore } from '../../store/legalStore';
import { getHome } from '../../data/life/homes';
import { homePhoto } from '../../systems/visuals/activityArt';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { levelInfo, levelProgress } from '../../constants/progression';
import { fameStars } from '../../systems/progression/fameStars';
import { formatDate } from '../../utils/formatters';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { PressableScale } from '../ui/PressableScale';
import { Photo } from '../visuals/Photo';
import { StarRow } from '../home/FameStars';
import { HudBar } from '../game/HudBar';
import { GradedPortrait } from '../look/GradedPortrait';
import { useCurrentLook } from '../look/ArtistPortrait';
import { useDealIn } from '../motion/gameMotion';

interface Props {
  player: Player;
  week: number;
  age: number;
  condition: Condition;
  /** The portrait's size (the Deck fits it to the screen). */
  portraitH: number;
  /** The portrait reacting to an outcome (components/motion/gameMotion useReaction). */
  reactionStyle: AnimatedStyle<ViewStyle>;
  /** A sheet covers the numbers: they hold, and count when it closes. */
  holdHud: boolean;
  onPressYou: () => void;
  onPressStory: () => void;
}

const TONE_COLOR: Record<Condition['tone'], string> = {
  good: COLORS.gold,
  bad: COLORS.negative,
  neutral: COLORS.text,
};

/** Where the artist is right now: their home, or wherever the law has put them. */
function usePlace(): { photo: ReturnType<typeof homePhoto>; label: string } {
  const homeId = useStatusStore((s) => s.homeId) ?? 'shared-apartment';
  const stage = useLegalStore((s) => s.activeCase?.stage ?? null);
  return useMemo(() => {
    if (stage === 'jailed') return { photo: pickPhoto(['bw', 'empty', 'city'], 'place:inside', { orientation: 'landscape' }), label: 'Inside' };
    if (stage === 'fugitive') return { photo: pickPhoto(['drive', 'city'], 'place:on-the-run', { orientation: 'landscape' }), label: 'Somewhere quiet' };
    return { photo: homePhoto(homeId), label: getHome(homeId).label };
  }, [homeId, stage]);
}

/**
 * The top of the Deck as a place: the artist's home as the backdrop, the
 * artist standing in front of it with their condition in the light on their
 * face, and in big type next to them who they are and how they are right
 * now. The resources run underneath.
 */
export function DeckScene({ player, week, age, condition, portraitH, reactionStyle, holdHud, onPressYou, onPressStory }: Props) {
  const insets = useSafeAreaInsets();
  const place = usePlace();
  const look = useCurrentLook();
  const xp = useProgressionStore((s) => s.xp);
  const prog = levelProgress(xp);
  const info = levelInfo(prog.level);
  const stars = fameStars(player.stats.fans).stars;
  const portraitW = Math.round(portraitH * 0.78);

  // The date turns over with the month; the condition word changes with the artist.
  const dateIn = useDealIn(week);
  const wordIn = useDealIn(condition.key, { index: 1 });

  return (
    <View style={[styles.scene, { paddingTop: insets.top + SPACING.sm }]}>
      <Photo photo={place.photo} style={StyleSheet.absoluteFill} priority="high" />
      <LinearGradient
        colors={['rgba(6,10,20,0.78)', 'rgba(6,10,20,0.35)', 'rgba(6,10,20,0.55)', COLORS.bg]}
        locations={[0, 0.3, 0.68, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.top}>
        <Animated.View style={[styles.when, dateIn]}>
          <Text style={styles.date} numberOfLines={1}>
            {`${formatDate(week).toUpperCase()} · AGE ${age}`}
          </Text>
          <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>
            {place.label}
          </Text>
        </Animated.View>
        <PressableScale onPress={onPressStory} scaleTo={0.9} style={styles.book} accessibilityLabel="Your story">
          <Ionicons name="book-outline" size={22} color={COLORS.text} />
        </PressableScale>
      </View>

      <View style={styles.character}>
        <Pressable onPress={onPressYou} accessibilityRole="button" accessibilityLabel={`${player.artistName}: you`}>
          <Animated.View style={[styles.portraitShadow, { borderRadius: 18 }, reactionStyle]}>
            <GradedPortrait width={portraitW} height={portraitH} radius={18} grade={portraitGrade(condition, !!look?.real)} />
          </Animated.View>
        </Pressable>

        <View style={styles.info}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.name}>
            {player.artistName.toUpperCase()}
          </Text>
          <View style={styles.fameRow}>
            <StarRow stars={stars} size={12} />
            <Text variant="label" color={COLORS.textSecondary} style={styles.level}>
              {`LV ${prog.level}`}
            </Text>
          </View>
          <View style={styles.xpTrack}>
            <View style={[styles.xpFill, { backgroundColor: info.color, width: `${Math.round(Math.max(0, Math.min(1, prog.ratio)) * 100)}%` }]} />
          </View>

          <Animated.View style={[styles.condition, wordIn]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.word, { color: TONE_COLOR[condition.tone] }]}>
              {condition.word}
            </Text>
            <Text variant="caption" color={COLORS.textSecondary} numberOfLines={3} style={styles.line}>
              {condition.line}
            </Text>
          </Animated.View>
        </View>
      </View>

      <HudBar style={styles.hud} hold={holdHud} />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    paddingHorizontal: SPACING.base + 4,
    paddingBottom: SPACING.md,
    overflow: 'hidden',
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  when: { flex: 1 },
  date: {
    color: COLORS.text,
    fontFamily: FONTS.families.display['700'],
    fontSize: 15,
    lineHeight: 19,
    letterSpacing: 1.4,
  },
  book: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  character: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACING.base,
    marginTop: SPACING.base,
  },
  portraitShadow: { boxShadow: '0px 14px 28px rgba(0,0,0,0.5)' },
  info: { flex: 1, paddingBottom: 2 },
  name: {
    color: COLORS.text,
    fontFamily: FONTS.families.display['800'],
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: 0.3,
  },
  fameRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: 2 },
  level: { fontSize: 11, letterSpacing: 1 },
  xpTrack: { height: 3, marginTop: SPACING.sm, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  xpFill: { height: 3, borderRadius: 2 },
  condition: { marginTop: SPACING.base },
  word: {
    fontFamily: FONTS.families.display['800'],
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: 0.6,
  },
  line: { marginTop: 2, lineHeight: 17 },
  hud: { marginTop: SPACING.base },
});
