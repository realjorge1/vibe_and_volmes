import React from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ERA_AESTHETICS } from '../../data/eras/eraStyles';
import { hasLook } from '../../systems/look/faces';
import { COLORS, GAME, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { FighterArt } from './FighterArt';

const COLS = 3;
const PAD = SPACING.lg - 4;

/**
 * The outfit select: the chosen face in every look, three across. The look
 * picked here is worn until the artist's first era picks a new one.
 */
export function StylePicker({ faceKey, value, onChange, color }: { faceKey: string | null; value: string | null; onChange: (look: string) => void; color: string }) {
  const { width } = useWindowDimensions();
  const cell = Math.floor((Math.min(width, 560) - PAD * 2 - SPACING.sm * (COLS - 1)) / COLS);
  const h = Math.round(cell * 1.25);
  const looks = ERA_AESTHETICS.filter((a) => !faceKey || hasLook(faceKey, a.id));
  const current = ERA_AESTHETICS.find((a) => a.id === value);

  return (
    <View>
      <View style={styles.grid}>
        {looks.map((a) => {
          const on = a.id === value;
          return (
            <Pressable
              key={a.id}
              onPress={() => onChange(a.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${a.label} look`}
              style={{ width: cell }}
            >
              <View style={[styles.frame, { height: h, borderColor: on ? GAME.focus : 'transparent' }]}>
                <FighterArt faceKey={faceKey} look={a.id} width={cell - 6} height={h - 6} radius={RADIUS.md - 2} fill={0.34} />
                {on ? (
                  <View style={[styles.check, { backgroundColor: color }]}>
                    <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                  </View>
                ) : null}
              </View>
              <Text variant="label" color={on ? COLORS.text : COLORS.textMuted} center numberOfLines={1} style={styles.label}>
                {a.label.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {current ? (
        <View style={styles.note}>
          <Text variant="caption" color={COLORS.textSecondary} center>
            {`${current.label}: ${current.blurb} Worn until your first era picks a new look.`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Centred, so a short last row sits in the middle instead of on the left.
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: SPACING.sm, rowGap: SPACING.md },
  frame: {
    borderRadius: RADIUS.md + 1,
    borderWidth: 3,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceSolid,
  },
  check: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  label: { marginTop: 6, fontSize: 9.5, letterSpacing: 1.1 },
  note: { marginTop: SPACING.base, paddingHorizontal: SPACING.sm },
});
