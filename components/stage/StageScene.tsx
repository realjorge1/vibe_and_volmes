import React, { useMemo } from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { Photo } from '../visuals/Photo';
import { COLORS, withAlpha } from '../../constants/theme';

/**
 * THE ROOM YOU ARE STANDING IN.
 *
 * A show used to happen inside a dark rectangle with four dots in it. The
 * difference between that and a show is the room: a real venue photo behind
 * everything, the house lights pushing colour across it, and the whole thing
 * getting brighter and warmer as the crowd comes with you.
 *
 * MOTION: nothing here animates on its own. Every value is computed from
 * props the player's own playing moves -- the bar the song is on, the beat
 * inside it, how hot the crowd is. When the song is not playing the scene is
 * a still photograph. That keeps it inside the house rule: motion only ever
 * answers something the player did (see constants/theme -> GAME_MOTION).
 */

export interface StageSceneProps {
  /** Seeds the venue photo, so one venue looks the same all night. */
  venueKey: string;
  /** 'gig' | 'tour' | 'festival' -- picks the kind of room. */
  kind: string;
  /** 0..100 crowd energy: how lit the room is. */
  energy: number;
  /** 0..3, or null when no song is playing. The lights land on the one. */
  beat?: number | null;
  /** True on the bar the drop lands: the room goes white for a frame. */
  flash?: boolean;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** How bright and warm the room is, from how much the crowd is giving you. */
export function roomLight(energy: number): { glow: number; color: string } {
  const e = Math.max(0, Math.min(100, energy)) / 100;
  // Cold purple when the room is flat, hot pink when it is going off.
  const color = e >= 0.75 ? COLORS.secondary : e >= 0.45 ? COLORS.primaryLight : COLORS.accent;
  return { glow: 0.12 + e * 0.5, color };
}

export function StageScene({ venueKey, kind, energy, beat = null, flash, children, style }: StageSceneProps) {
  const photo = useMemo(
    () =>
      pickPhoto(kind === 'festival' ? ['festival', 'crowd', 'stage'] : kind === 'tour' ? ['stage', 'crowd'] : ['venue', 'stage', 'night'], `stage:${venueKey}`, {
        orientation: 'landscape',
      }),
    [kind, venueKey]
  );
  const { glow, color } = roomLight(energy);
  // The downbeat is the only beat that moves the light: a pulse on every
  // beat would be a strobe, and a strobe is unreadable behind text.
  const onOne = beat === 0;

  return (
    <View style={[styles.root, style]}>
      <Photo photo={photo} style={StyleSheet.absoluteFill} />

      {/* The room, darkened enough that anything on top of it is readable. */}
      <LinearGradient
        colors={['rgba(9,6,20,0.45)', 'rgba(9,6,20,0.82)', 'rgba(9,6,20,0.96)']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* House lights: two beams from the top corners, in the crowd's colour. */}
      <LinearGradient
        colors={[withAlpha(color, glow * (onOne ? 1.35 : 1)), 'transparent']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.55, y: 0.9 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <LinearGradient
        colors={[withAlpha(COLORS.primary, glow * 0.8 * (onOne ? 1.35 : 1)), 'transparent']}
        start={{ x: 0.9, y: 0 }}
        end={{ x: 0.45, y: 0.9 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* The crowd: a warm floor of light rising from the bottom edge. */}
      <LinearGradient
        colors={['transparent', withAlpha(color, glow * 0.55)]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {flash ? <View style={[StyleSheet.absoluteFill, styles.flash]} pointerEvents="none" /> : null}

      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: COLORS.bgDeep },
  content: { flex: 1 },
  flash: { backgroundColor: 'rgba(255,255,255,0.22)' },
});
