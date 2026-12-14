import React, { useMemo } from 'react';
import { View, Pressable, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Person } from '../../types/people';
import type { TalkPlace, TalkTone } from '../../types/talk';
import type { ReadyChoice } from '../../systems/talk/talkEngine';
import type { PhotoTag } from '../../systems/visuals/photoIndex';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { personPhoto } from '../../systems/visuals/personFace';
import { Photo } from '../visuals/Photo';
import { Text } from '../ui/Typography';
import { Icon } from '../kit/Icon';
import { COLORS, FONTS, GAME, RADIUS, SPACING, withAlpha } from '../../constants/theme';

/**
 * A CONVERSATION, IN A PLACE.
 *
 * The thing that makes a dialogue scene feel like something rather than a
 * form is that you can see where you are. So: a photograph of the room,
 * darkened from the bottom up until the text on it is comfortably readable,
 * the person's face sitting ON that photograph rather than in a box beside
 * it, and the words in a card at the bottom where a thumb already is.
 *
 * The chips across the top are the state of the scene, not decoration: who
 * this is, what it is about, how far through you are, and how they feel
 * about you right now. Nobody should have to leave the conversation to find
 * out whether they are making it better or worse.
 *
 * Nothing animates. The scene changes when you choose, and only then.
 */

const PLACE_TAGS: Record<TalkPlace, readonly PhotoTag[]> = {
  cafe: ['coffee', 'street'],
  home: ['home', 'lifestyle'],
  studio: ['studio', 'mic'],
  backstage: ['backstage', 'venue'],
  street: ['street', 'city'],
  car: ['drive', 'car'],
  office: ['contract', 'city'],
  party: ['party', 'nightlife'],
  hotel: ['hotel', 'travel'],
};

const PLACE_LABEL: Record<TalkPlace, string> = {
  cafe: 'The café',
  home: 'Home',
  studio: 'The studio',
  backstage: 'Backstage',
  street: 'Outside',
  car: 'In the car',
  office: 'The office',
  party: 'The party',
  hotel: 'The hotel',
};

/** What a tone is called, and the colour it is said in. */
export const TONE: Record<TalkTone, { label: string; color: string }> = {
  warm: { label: 'Warm', color: COLORS.secondary },
  cool: { label: 'Measured', color: COLORS.accent },
  sharp: { label: 'Sharp', color: COLORS.negative },
  honest: { label: 'Honest', color: COLORS.gold },
};

/** How close they are, in words rather than a number. */
export function affinityLabel(affinity: number): { label: string; color: string } {
  if (affinity >= 70) return { label: 'Ride or die', color: COLORS.positive };
  if (affinity >= 40) return { label: 'Close', color: COLORS.positive };
  if (affinity >= 10) return { label: 'Good terms', color: COLORS.gold };
  if (affinity >= -20) return { label: 'Strained', color: COLORS.warning };
  return { label: 'Barely speaking', color: COLORS.negative };
}

function Chip({ label, color, icon }: { label: string; color?: string; icon?: string }) {
  return (
    <View style={[styles.chip, color ? { borderColor: withAlpha(color, 0.5) } : null]}>
      {icon ? <Icon name={icon} size={11} color={color ?? COLORS.textSecondary} /> : null}
      <Text numberOfLines={1} style={[styles.chipText, color ? { color } : null]}>
        {label}
      </Text>
    </View>
  );
}

interface Props {
  person: Person;
  place: TalkPlace;
  /** The chip that says what this conversation is and how far in you are. */
  progress: string;
  /** What they just said. */
  line: string;
  line2?: string;
  /** The replies. Locked ones are shown greyed, with why. */
  choices?: ReadyChoice[];
  onChoose?: (choiceId: string) => void;
  /** Shown instead of the choices once it is over. */
  footer?: React.ReactNode;
  onClose: () => void;
}

export function TalkScene({ person, place, progress, line, line2, choices, onChoose, footer, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const room = useMemo(
    () => pickPhoto(PLACE_TAGS[place], `talk:${place}:${person.id}`, { orientation: 'portrait' }),
    [place, person.id]
  );
  const face = personPhoto(person);
  const close = affinityLabel(person.affinity);

  return (
    <View style={styles.root}>
      <Photo photo={room} style={StyleSheet.absoluteFill} />
      {/* Readable, not murky: light at the top where the room is, solid at
          the bottom where every word lives. */}
      <LinearGradient
        colors={['rgba(9,6,20,0.3)', 'rgba(9,6,20,0.55)', 'rgba(9,6,20,0.97)']}
        locations={[0, 0.42, 0.86]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.top, { paddingTop: insets.top + SPACING.sm }]}>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Leave the conversation">
          <View style={styles.closeButton}>
            <Icon name="chevron-down" size={20} color={COLORS.text} />
          </View>
        </Pressable>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipScroll}
        >
          <Chip label={PLACE_LABEL[place]} />
          <Chip label={progress} color={COLORS.primaryLight} />
          <Chip label={close.label} color={close.color} icon="heart" />
        </ScrollView>
      </View>

      {/* Who you are talking to, standing in the room. */}
      <View style={styles.middle}>
        <View style={styles.personWrap}>
          {face ? (
            <Photo photo={face} style={styles.face} />
          ) : (
            <View style={[styles.face, styles.faceless]}>
              <Icon name="person" size={44} color={COLORS.textMuted} />
            </View>
          )}
          <View style={styles.nameplate}>
            <Text numberOfLines={1} style={styles.name}>
              {person.name}
            </Text>
            <Text numberOfLines={1} style={styles.role}>
              {person.title}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + SPACING.base }]}>
        <View style={styles.bubble}>
          <Text style={styles.line}>{line}</Text>
          {line2 ? <Text style={[styles.line, styles.line2]}>{line2}</Text> : null}
        </View>

        {footer ? (
          <View style={styles.footer}>{footer}</View>
        ) : (
          <View style={styles.choices}>
            {(choices ?? []).map(({ choice, locked }) => (
              <Pressable
                key={choice.id}
                onPress={locked ? undefined : () => onChoose?.(choice.id)}
                disabled={!!locked}
                accessibilityRole="button"
                accessibilityState={{ disabled: !!locked }}
                accessibilityLabel={locked ? `${choice.label}. Locked: ${locked}` : choice.label}
                style={({ pressed }) => [
                  styles.choice,
                  locked && styles.choiceLocked,
                  pressed && !locked && styles.choicePressed,
                ]}
              >
                <View style={styles.choiceRow}>
                  <View style={[styles.toneDot, { backgroundColor: TONE[choice.tone].color }]} />
                  <Text style={[styles.choiceText, locked && styles.choiceTextLocked]}>{choice.label}</Text>
                </View>
                {locked ? (
                  <Text style={styles.choiceNote}>{locked}</Text>
                ) : choice.hint ? (
                  <Text style={styles.choiceNote}>{choice.hint}</Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgDeep },

  top: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.base, paddingBottom: SPACING.sm },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(16,12,32,0.7)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.borderLight,
  },
  chipScroll: { flex: 1 },
  chips: { gap: 6, alignItems: 'center', paddingRight: SPACING.base },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(16,12,32,0.72)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.borderLight,
  },
  chipText: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['600'], fontSize: 11.5, lineHeight: 15 },

  middle: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACING.base },
  personWrap: { alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.base },
  face: {
    width: 108,
    height: 108,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  faceless: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16,12,32,0.8)' },
  nameplate: {},
  name: { color: COLORS.text, fontFamily: FONTS.families.display['800'], fontSize: 22, lineHeight: 27, letterSpacing: -0.5, ...GAME.textShadow },
  role: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18, ...GAME.textShadow },

  bottom: { paddingHorizontal: SPACING.base, gap: SPACING.md },
  bubble: {
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    backgroundColor: 'rgba(26,21,51,0.93)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.borderLight,
  },
  line: { color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 16, lineHeight: 23 },
  line2: { marginTop: SPACING.sm, color: COLORS.textSecondary },

  choices: { gap: SPACING.sm },
  choice: {
    borderRadius: RADIUS.full,
    paddingVertical: 13,
    paddingHorizontal: SPACING.base,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1.5,
    borderColor: withAlpha(COLORS.primaryLight, 0.45),
  },
  choicePressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
  choiceLocked: { backgroundColor: 'rgba(40,34,70,0.82)', borderColor: COLORS.border },
  choiceRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  toneDot: { width: 8, height: 8, borderRadius: 4 },
  choiceText: { flex: 1, color: '#1B1535', fontFamily: FONTS.families.body['700'], fontSize: 15, lineHeight: 21 },
  choiceTextLocked: { color: COLORS.textMuted },
  choiceNote: { color: COLORS.textMuted, fontFamily: FONTS.families.body['500'], fontSize: 11.5, lineHeight: 16, marginTop: 3, marginLeft: 16 },

  footer: { gap: SPACING.sm },
});
