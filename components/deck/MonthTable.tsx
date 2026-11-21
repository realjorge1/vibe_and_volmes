import React, { useMemo } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import type { EventHistoryEntry, GameEvent } from '../../types/events';
import { categoryChannel, categoryColor } from '../../utils/eventCategory';
import { COLORS, FONTS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Photo } from '../visuals/Photo';
import { eventPhoto } from '../events/EventCard';
import { useDealIn, useRiseIn } from '../motion/gameMotion';

interface Props {
  /** The decision in front of the artist, if any. */
  event: GameEvent | null;
  /** 1-based position of `event` in this month's inbox. */
  index: number;
  total: number;
  /** What this month has brought so far, oldest first. */
  done: EventHistoryEntry[];
  /** Out of energy: the month is over until it refills. */
  locked: boolean;
  onOpen: () => void;
  onOpenStory: () => void;
  /** What mounts now arrived because the player did something: it may move in. */
  live: boolean;
}

/**
 * This month, on the table: the one decision in front of the artist as a
 * big card (tap it to decide), how many are left as pips, or, once the
 * month is handled, what it came to and the way to the full story.
 */
export function MonthTable({ event, index, total, done, locked, onOpen, onOpenStory, live }: Props) {
  return (
    <View style={styles.table}>
      <View style={styles.head}>
        <Text style={styles.heading}>THIS MONTH</Text>
        {total > 0 ? <Pips index={event ? index : total + 1} total={total} /> : null}
      </View>
      {event ? (
        <DecisionCard event={event} progress={total > 1 ? `${index}/${total}` : undefined} onPress={onOpen} live={live} />
      ) : (
        <Cleared done={done} locked={locked} onOpenStory={onOpenStory} live={live} />
      )}
    </View>
  );
}

/** One pip per decision this month: handled, in front of you, still to come. */
function Pips({ index, total }: { index: number; total: number }) {
  return (
    <View style={styles.pips} accessibilityLabel={`${Math.min(index - 1, total)} of ${total} handled`}>
      {Array.from({ length: total }, (_, i) => {
        const handled = i + 1 < index;
        const current = i + 1 === index;
        return (
          <View
            key={i}
            style={[styles.pip, handled && styles.pipDone, current && styles.pipNow]}
          />
        );
      })}
    </View>
  );
}

/** The decision as a card dealt onto the table: its key art, where it came from, the title, big. */
function DecisionCard({ event, progress, onPress, live }: { event: GameEvent; progress?: string; onPress: () => void; live: boolean }) {
  const color = categoryColor(event.category);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the pick depends on exactly these fields
  const photo = useMemo(() => eventPhoto(event), [event.id, event.title, event.description, event.category]);
  const dealt = useDealIn(event.id, { onMount: live });
  return (
    <Animated.View style={[styles.flex, dealt]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${event.title}. Decide.`} style={styles.flex}>
        {({ pressed }) => (
          <View style={[styles.card, pressed && styles.cardPressed]}>
            <Photo photo={photo} style={StyleSheet.absoluteFill} priority="high" />
            <LinearGradient
              colors={['rgba(6,10,20,0.15)', 'rgba(6,10,20,0.35)', 'rgba(6,10,20,0.92)']}
              locations={[0, 0.45, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.cardTop}>
              <Text variant="label" color="#FFFFFF" style={[styles.channel, { backgroundColor: withAlpha(color, 0.85) }]}>
                {categoryChannel(event.category).toUpperCase()}
              </Text>
              {progress ? <Text style={styles.progress}>{progress}</Text> : null}
            </View>
            <View>
              <Text style={styles.title} numberOfLines={3}>
                {event.title}
              </Text>
              <View style={styles.cta}>
                <Text style={styles.ctaText}>YOUR MOVE</Text>
                <Ionicons name="arrow-forward" size={16} color={COLORS.text} />
              </View>
            </View>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** The month handled: what it came to, in a line or two, and where the rest lives. */
function Cleared({ done, locked, onOpenStory, live }: { done: EventHistoryEntry[]; locked: boolean; onOpenStory: () => void; live: boolean }) {
  const rise = useRiseIn(60, 18, live);
  const lines = done.filter((e) => e.flavorText).slice(-2);
  return (
    <Animated.View style={[styles.cleared, rise]}>
      <Text style={styles.clearedTitle}>MONTH HANDLED</Text>
      {lines.map((e, i) => (
        <Text key={`${e.eventId}-${i}`} variant="body" color={COLORS.textSecondary} numberOfLines={2} style={styles.clearedLine}>
          {e.flavorText}
        </Text>
      ))}
      <Text variant="caption" color={COLORS.textMuted} style={styles.clearedNote}>
        {locked ? 'You did what you could. Energy refills while you’re away.' : 'Time moves when you’re ready.'}
      </Text>
      <Pressable onPress={onOpenStory} accessibilityRole="button" hitSlop={8} style={styles.storyLink}>
        <Ionicons name="book-outline" size={14} color={COLORS.textSecondary} />
        <Text variant="caption" weight="semibold" color={COLORS.textSecondary}>
          The whole month in your Story
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  table: { flex: 1, minHeight: 0, paddingHorizontal: SPACING.base + 4 },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm },
  heading: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.families.display['700'],
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 1.8,
  },
  pips: { flexDirection: 'row', gap: 6 },
  pip: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.16)' },
  pipDone: { backgroundColor: COLORS.positive },
  pipNow: { backgroundColor: COLORS.text, width: 20 },
  card: {
    flex: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: SPACING.base,
    backgroundColor: COLORS.surfaceSolid,
  },
  cardPressed: { opacity: 0.88 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  channel: {
    fontSize: 10,
    letterSpacing: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
  },
  progress: { color: '#FFFFFF', fontFamily: FONTS.families.display['700'], fontSize: 16, lineHeight: 20 },
  title: {
    color: '#FFFFFF',
    fontFamily: FONTS.families.display['800'],
    fontSize: 30,
    lineHeight: 33,
    letterSpacing: 0.1,
  },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.sm },
  ctaText: { color: COLORS.text, fontFamily: FONTS.families.display['700'], fontSize: 15, lineHeight: 19, letterSpacing: 1.4 },
  cleared: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: SPACING.base,
  },
  clearedTitle: {
    color: COLORS.positive,
    fontFamily: FONTS.families.display['800'],
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: 0.6,
  },
  clearedLine: { marginTop: SPACING.sm, lineHeight: 21 },
  clearedNote: { marginTop: SPACING.md },
  storyLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md, alignSelf: 'flex-start' },
});
