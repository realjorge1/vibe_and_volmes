import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import type { GameEvent } from '../../types/events';
import type { StockPhoto } from '../../data/photos/photoPack';
import { categoryChannel, categoryColor } from '../../utils/eventCategory';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { PhotoBanner, Pill } from '../kit/Bits';
import { Icon } from '../kit/Icon';
import { eventPhoto } from '../events/EventCard';
import { useDealIn } from '../motion/gameMotion';

/** What the banner shows when the month's decisions are done: the next thing coming. */
export interface NextUp {
  title: string;
  where: string;
  when: string;
  photo: StockPhoto;
  onPress: () => void;
}

interface Props {
  /** The decision in front of the artist, if any. */
  event: GameEvent | null;
  index: number;
  total: number;
  /** The next big thing on the calendar, for when the month is handled. */
  next: NextUp;
  /** Out of energy: the month is over until it refills. */
  locked: boolean;
  onOpen: () => void;
  /** What mounts now arrived because the player did something: it may move in. */
  live: boolean;
}

/**
 * The banner under the numbers: this month's decision on its photo (tap it
 * to decide), or, once the month is handled, the next thing on the calendar.
 */
export function MonthBanner({ event, index, total, next, locked, onOpen, live }: Props) {
  return event ? (
    <DecisionBanner event={event} index={index} total={total} onPress={onOpen} live={live} />
  ) : (
    <PhotoBanner photo={next.photo} height={118} fade="right" onPress={next.onPress} accessibilityLabel={`${next.title}. ${next.where}. ${next.when}`} contentStyle={styles.content}>
      <PlayKnob />
      <View style={styles.text}>
        <Text numberOfLines={2} style={styles.title}>
          {next.title}
        </Text>
        <Text numberOfLines={1} style={styles.sub}>
          {next.where}
        </Text>
        <View style={styles.when}>
          <Icon name="calendar-clear-outline" size={13} color={COLORS.textSecondary} />
          <Text numberOfLines={1} style={styles.whenText}>
            {locked ? 'Energy refills while you’re away' : next.when}
          </Text>
        </View>
      </View>
    </PhotoBanner>
  );
}

function DecisionBanner({ event, index, total, onPress, live }: { event: GameEvent; index: number; total: number; onPress: () => void; live: boolean }) {
  const color = categoryColor(event.category);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the pick depends on exactly these fields
  const photo = useMemo(() => eventPhoto(event), [event.id, event.title, event.description, event.category]);
  const dealt = useDealIn(event.id, { onMount: live });
  return (
    <Animated.View style={dealt}>
      <PhotoBanner photo={photo} height={132} fade="right" onPress={onPress} accessibilityLabel={`${event.title}. Decide.`} contentStyle={styles.content}>
        <PlayKnob />
        <View style={styles.text}>
          <Pill label={categoryChannel(event.category)} color={color} solid style={styles.pill} />
          <Text numberOfLines={2} style={styles.title}>
            {event.title}
          </Text>
          <View style={styles.when}>
            <Icon name="albums-outline" size={13} color={COLORS.textSecondary} />
            <Text numberOfLines={1} style={styles.whenText}>
              {total > 1 ? `Decision ${index} of ${total} · tap to decide` : 'Your move · tap to decide'}
            </Text>
          </View>
        </View>
      </PhotoBanner>
    </Animated.View>
  );
}

/** The round button on the banner's left, like a play control. */
function PlayKnob() {
  return (
    <View style={styles.knob}>
      <Icon name="chevron-forward" size={20} color="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.md },
  knob: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    backgroundColor: 'rgba(18,14,36,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, marginLeft: '24%', alignSelf: 'center' },
  pill: { marginBottom: 6, height: 22, paddingHorizontal: 9 },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  sub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18, marginTop: 2 },
  when: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  whenText: { flexShrink: 1, color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12.5, lineHeight: 17 },
});
