import React, { useMemo } from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { StockPhoto } from '../../data/photos/photoPack';
import type { FaceBox } from '../../data/photos/artistPack';
import type { Gender, PlayerSelfie } from '../../types/player';
import { usePlayerStore } from '../../store/playerStore';
import { useIdentityStore } from '../../store/identityStore';
import { lookFor, type CurrentLook } from '../../systems/look/portrait';
import { faceCrop, shownPhoto } from '../../systems/look/faces';
import { ANIMATIONS_ENABLED, COLORS, shade } from '../../constants/theme';
import { Text } from '../ui/Typography';

type Shape = 'circle' | 'rounded' | 'square';

function radiusOf(shape: Shape, w: number, h: number, radius?: number): number {
  if (radius !== undefined) return radius;
  if (shape === 'circle') return Math.min(w, h) / 2;
  if (shape === 'rounded') return Math.round(Math.min(w, h) * 0.18);
  return 0;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

interface PhotoProps {
  photo: StockPhoto;
  face: FaceBox | null;
  width: number;
  height: number;
  radius: number;
  /** How much of the box height the face fills (avatars ~0.5, cards ~0.3). */
  fill?: number;
  style?: StyleProp<ViewStyle>;
}

/** A portrait cropped around its face (or its focus point when the face isn't known). */
export function PortraitImage({ photo, face, width, height, radius, fill = 0.5, style }: PhotoProps) {
  const box = { width, height, borderRadius: radius, overflow: 'hidden' as const, backgroundColor: photo.tint };
  if (!face) {
    return (
      <View style={[box, style]}>
        <Image
          source={photo.src}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={{ left: `${Math.round(photo.focus[0] * 100)}%`, top: `${Math.round(photo.focus[1] * 100)}%` }}
          transition={ANIMATIONS_ENABLED ? 120 : null}
          recyclingKey={photo.key}
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
      </View>
    );
  }
  const r = faceCrop(photo, face, width, height, fill);
  return (
    <View style={[box, style]}>
      <Image
        source={photo.src}
        style={{ position: 'absolute', width: r.width, height: r.height, left: r.left, top: r.top }}
        contentFit="cover"
        transition={ANIMATIONS_ENABLED ? 120 : null}
        recyclingKey={photo.key}
        cachePolicy="memory-disk"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

/** The artist's look right now, kept current (for things that draw it themselves, like the vinyl). */
export function useCurrentLook(): CurrentLook | null {
  const id = usePlayerStore((s) => s.player?.id ?? '');
  const gender = usePlayerStore((s) => s.player?.gender ?? 'female') as Gender;
  const portraitId = usePlayerStore((s) => s.player?.portraitId);
  const selfie = usePlayerStore((s) => s.player?.selfie ?? null) as PlayerSelfie | null;
  const eraLook = useIdentityStore((s) => s.eras.find((e) => e.id === s.currentEraId)?.aesthetic ?? null);
  const startLook = usePlayerStore((s) => s.player?.startLook ?? null);
  const worn = eraLook ?? startLook;
  return useMemo(() => (id ? lookFor({ id, gender, portraitId, selfie }, worn) : null), [id, gender, portraitId, selfie, worn]);
}

interface Props {
  /** Width (and height, unless `height` is given). */
  size: number;
  height?: number;
  shape?: Shape;
  radius?: number;
  /** A specific era look (the eras strip); default: the one worn now. */
  aesthetic?: string | null;
  /** Someone else's face (an heir's famous parent); default: the player's artist. */
  faceKey?: string;
  /** Never show the real photo (a past era, the share card). */
  synthetic?: boolean;
  fill?: number;
  /** The fallback disc's color. */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * The artist's face, wherever the artist appears: the era look they wear
 * now (or their own photo, if they chose one), cropped around the face.
 * Initials on a gradient only when there is no face at all.
 */
export function ArtistPortrait({ size, height, shape = 'circle', radius, aesthetic, faceKey, synthetic, fill, color = COLORS.primary, style }: Props) {
  const id = usePlayerStore((s) => s.player?.id ?? '');
  const name = usePlayerStore((s) => s.player?.artistName ?? '');
  const gender = usePlayerStore((s) => s.player?.gender ?? 'female') as Gender;
  const portraitId = usePlayerStore((s) => s.player?.portraitId);
  const selfie = usePlayerStore((s) => s.player?.selfie ?? null) as PlayerSelfie | null;
  const eraLook = useIdentityStore((s) => s.eras.find((e) => e.id === s.currentEraId)?.aesthetic ?? null);
  const startLook = usePlayerStore((s) => s.player?.startLook ?? null);
  // The era's look; before the first era, the outfit picked at creation.
  const worn = eraLook ?? startLook;
  const look = aesthetic === undefined ? worn : aesthetic;
  const h = height ?? size;
  const rad = radiusOf(shape, size, h, radius);

  const shown = faceKey
    ? shownPhoto(faceKey, look)
    : id
      ? lookFor({ id, gender, portraitId, selfie: synthetic ? null : selfie }, look)
      : null;

  if (shown) {
    return <PortraitImage photo={shown.photo} face={shown.face} width={size} height={h} radius={rad} fill={fill ?? (h > size * 1.1 ? 0.32 : 0.5)} style={style} />;
  }
  return (
    <View style={[{ width: size, height: h, borderRadius: rad }, styles.fallback, style]}>
      <LinearGradient colors={[shade(color, 0.25), shade(color, -0.55)]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
      <Text variant="title" style={{ fontSize: Math.max(11, size * 0.34), lineHeight: Math.max(14, size * 0.42), letterSpacing: 0 }}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
