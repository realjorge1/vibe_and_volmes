import { formatDate } from '../../utils/formatters';
import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { EventCategory, GameEvent } from '../../types/events';
import type { PostSentiment } from '../../types/social';
import { categoryChannel, categoryColor } from '../../utils/eventCategory';
import { sceneTags } from '../../systems/visuals/scenes';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { COLORS, FONTS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Photo } from '../visuals/Photo';

interface Props {
  event: GameEvent;
  /** "1/3": where this sits in the week's inbox. */
  progress?: string;
  /** Whatever the item asks of the artist, drawn under its story (the moves). */
  children?: React.ReactNode;
}

/** The mood a desk's news usually carries, for picking the scene when the words don't name one. */
const MOOD: Record<EventCategory, PostSentiment> = {
  career: 'positive',
  drama: 'critical',
  social: 'neutral',
  personal: 'neutral',
  rivalry: 'shade',
  opportunity: 'hype',
};

const SCENE_H = 168;
const PANEL = COLORS.surfaceSolid;

/**
 * An incoming career item as a game scene: key art for what's happening (a
 * stable pick from the photo pack, matched to the event's words) fading into
 * the panel, the desk it came from, the title big over the art, then the
 * story and whatever it asks of the artist. The art is the one loud thing.
 */
/** The key art for an incoming item: a stable pick from the photo pack, matched to its words. */
export function eventPhoto(event: GameEvent) {
  return pickPhoto(sceneTags(`${event.title} ${event.description}`, MOOD[event.category] ?? 'neutral'), `event:${event.id}`, { orientation: 'landscape' });
}

export function EventCard({ event, progress, children }: Props) {
  const color = categoryColor(event.category);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the pick depends on exactly these fields
  const photo = useMemo(() => eventPhoto(event), [event.id, event.title, event.description, event.category]);

  return (
    <View style={styles.panel}>
      <View style={styles.scene}>
        <Photo photo={photo} style={StyleSheet.absoluteFill} priority="high" />
        <LinearGradient
          colors={['rgba(14,21,39,0.1)', 'rgba(14,21,39,0.45)', PANEL]}
          locations={[0, 0.5, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.sceneTop}>
          <Text variant="label" color="#FFFFFF" style={[styles.channel, { backgroundColor: withAlpha(color, 0.85) }]}>
            {categoryChannel(event.category).toUpperCase()}
          </Text>
          {progress ? <Text style={styles.progress}>{progress}</Text> : null}
        </View>
        <Text style={styles.title} numberOfLines={3}>
          {event.title}
        </Text>
      </View>

      <View style={styles.body}>
        <Text variant="body" color={COLORS.textSecondary}>
          {event.description}
        </Text>
        {event.callback ? <CallbackNote week={event.callback.week} note={event.callback.note} /> : null}
        {children}
      </View>
    </View>
  );
}

/** "The past comes back": what the artist did, and when, under a callback. */
export function CallbackNote({ week, note }: { week: number; note: string }) {
  return (
    <View style={styles.callback}>
      <Ionicons name="time-outline" size={14} color={COLORS.gold} />
      <View style={styles.flex}>
        <Text variant="label" color={COLORS.gold}>
          {`THE PAST COMES BACK · ${formatDate(week).toUpperCase()}`}
        </Text>
        <Text variant="caption" color={COLORS.textSecondary} style={styles.callbackNote}>
          {note}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.lg,
    overflow: 'hidden',
    backgroundColor: PANEL,
  },
  scene: {
    minHeight: SCENE_H,
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  sceneTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
    marginTop: SPACING.xl,
    color: '#FFFFFF',
    fontFamily: FONTS.families.display['700'],
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: 0.1,
  },
  body: { paddingHorizontal: SPACING.base, paddingTop: SPACING.sm, paddingBottom: SPACING.base },
  flex: { flex: 1 },
  callback: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: withAlpha(COLORS.gold, 0.08),
  },
  callbackNote: { marginTop: 2, lineHeight: 18 },
});
