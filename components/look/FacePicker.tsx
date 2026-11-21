import React from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Gender } from '../../types/player';
import type { ArtistFace } from '../../systems/look/faces';
import { shownPhoto } from '../../systems/look/faces';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Grid } from '../ui/Grid';
import { PressableScale } from '../ui/PressableScale';
import { PortraitImage } from './ArtistPortrait';

interface Props {
  gender: Gender | null;
  faces: readonly ArtistFace[];
  value: string | null;
  onChange: (key: string) => void;
  onShuffle: () => void;
  /** e.g. "Looks like family" for an heir. */
  note?: string;
  /** Show the faces in this outfit look (era aesthetic id) instead of the plain portrait. */
  aesthetic?: string | null;
}

/**
 * "Your face": six synthetic portraits for the chosen gender, and Shuffle
 * for six more. The face is kept for the whole life; each era restyles it.
 */
export function FacePicker({ gender, faces, value, onChange, onShuffle, note, aesthetic }: Props) {
  const { width } = useWindowDimensions();
  const cell = (Math.min(width, 520) - (SPACING.lg - 4) * 2 - SPACING.sm * 2) / 3;
  const h = Math.round(cell * 1.22);

  return (
    <View>
      <View style={styles.head}>
        <Text variant="label" muted>
          YOUR FACE
        </Text>
        {note ? (
          <Text variant="caption" color={COLORS.gold} style={styles.flex} numberOfLines={1}>
            {note}
          </Text>
        ) : (
          <View style={styles.flex} />
        )}
        {gender ? (
          <PressableScale onPress={onShuffle} scaleTo={0.94} style={styles.shuffle} accessibilityLabel="Shuffle faces">
            <Ionicons name="shuffle" size={14} color={COLORS.text} />
            <Text variant="label" color={COLORS.text}>
              SHUFFLE
            </Text>
          </PressableScale>
        ) : null}
      </View>
      {!gender ? (
        <View style={[styles.empty, { height: h }]}>
          <Ionicons name="person-circle-outline" size={26} color={COLORS.textMuted} />
          <Text variant="caption" muted center>
            Pick who you are to see faces.
          </Text>
        </View>
      ) : (
        <Grid columns={3} gap={SPACING.sm}>
          {faces.map((f) => {
            const shown = shownPhoto(f.key, aesthetic ?? null);
            const on = value === f.key;
            return (
              <PressableScale key={f.key} onPress={() => onChange(f.key)} scaleTo={0.95} accessibilityLabel={on ? "Your face (picked)" : "Pick this face"}>
                <View style={[styles.frame, on && styles.frameOn]}>
                  {shown ? <PortraitImage photo={shown.photo} face={shown.face} width={cell - 4} height={h - 4} radius={RADIUS.md} fill={0.36} /> : null}
                  {on ? (
                    <View style={styles.check}>
                      <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
              </PressableScale>
            );
          })}
        </Grid>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  shuffle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  empty: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  frame: {
    padding: 2,
    borderRadius: RADIUS.md + 2,
    borderWidth: 1.5,
    borderColor: 'transparent',
    boxShadow: '0px 8px 16px rgba(0,0,0,0.35)',
  },
  frameOn: { borderColor: '#FFFFFF' },
  check: {
    position: 'absolute',
    right: 7,
    top: 7,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: withAlpha(COLORS.primary, 0.95),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});
