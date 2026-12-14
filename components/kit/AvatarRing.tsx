import React from 'react';
import { View, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Grade } from '../../systems/look/condition';
import { COLORS, GRADIENTS } from '../../constants/theme';
import { ArtistPortrait } from '../look/ArtistPortrait';
import { GradedPortrait } from '../look/GradedPortrait';
import { GlossIcon, Icon } from './Icon';

interface Props {
  /** Diameter of the face. */
  size: number;
  /** A gold crown on the ring's top right. */
  crown?: boolean;
  /** The light on the face (the artist's condition); none = as photographed. */
  grade?: Grade;
  onPress?: () => void;
  /** Shows the purple pencil on the ring. */
  onEdit?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * The artist's face in a circle, inside a lit ring that fades from white to
 * purple, with a crown on top and, on the profile, a pencil to change it.
 */
export function AvatarRing({ size, crown = true, grade, onPress, onEdit, accessibilityLabel, style }: Props) {
  const ring = Math.max(3, Math.round(size * 0.035));
  const gap = Math.max(2, Math.round(size * 0.035));
  const outer = size + (ring + gap) * 2;
  const crownSize = Math.round(size * 0.34);
  const pen = Math.max(26, Math.round(size * 0.24));

  const face = grade ? (
    <GradedPortrait width={size} height={size} radius={size / 2} grade={grade} />
  ) : (
    <ArtistPortrait size={size} shape="circle" />
  );

  const body = (
    <View style={[{ width: outer, height: outer }, styles.shadow, { borderRadius: outer / 2 }, style]}>
      <LinearGradient
        colors={['#FFFFFF', '#C9B8FF', COLORS.primary]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: outer / 2 }]}
      />
      <View style={[styles.gap, { top: ring, left: ring, width: outer - ring * 2, height: outer - ring * 2, borderRadius: (outer - ring * 2) / 2 }]} />
      <View style={[styles.face, { top: ring + gap, left: ring + gap, width: size, height: size, borderRadius: size / 2 }]}>{face}</View>
      {crown ? (
        <GlossIcon
          name="mci:crown"
          size={crownSize}
          color={COLORS.gold}
          pad={0.12}
          style={[styles.crown, { top: -crownSize * 0.42, right: -crownSize * 0.12 }]}
        />
      ) : null}
      {onEdit ? (
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Edit your look"
          style={[styles.pen, { width: pen, height: pen, borderRadius: pen / 2, right: ring, bottom: ring }]}
        >
          <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: pen / 2 }]} />
          <Icon name="pencil" size={Math.round(pen * 0.5)} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? 'You'}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: { boxShadow: '0px 10px 26px rgba(0,0,0,0.45)' },
  gap: { position: 'absolute', backgroundColor: COLORS.bg },
  face: { position: 'absolute', overflow: 'hidden' },
  crown: { position: 'absolute', transform: [{ rotate: '24deg' }] },
  pen: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.bg,
    overflow: 'hidden',
  },
});
