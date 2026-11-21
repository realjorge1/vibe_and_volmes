import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PhotoTag } from '../../data/photos/photoPack';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Photo } from '../visuals/Photo';
import { Text } from '../ui/Typography';

/** How far the hero reaches past the screen's side padding (Screen pads by this). */
export const HERO_BLEED = SPACING.lg - 4;

interface Props {
  title: string;
  subtitle?: string;
  /** What the key art shows (photo-pack tags, in priority order). */
  art: readonly PhotoTag[];
  /** Changes the art (e.g. the game week, so it rotates like featured content). */
  seed: string;
  /** Keep the title's own case (a handle), instead of display caps. */
  keepCase?: boolean;
  /** Whatever belongs under the title, on the art (the screen's main action). */
  children?: React.ReactNode;
}

/**
 * A console home-screen hero: full-bleed key art under the status bar that
 * fades into the canvas, and the screen's name, big, over it. The screen
 * must use Screen's `fullBleedTop`, so the art reaches the top edge.
 */
export function GameHero({ title, subtitle, art, seed, keepCase, children }: Props) {
  const insets = useSafeAreaInsets();
  // Callers pass the tags inline: key the pick on their contents, not the array.
  const artKey = art.join('|');
  const photo = useMemo(
    () => pickPhoto(artKey.split('|') as PhotoTag[], `hero:${seed}`, { orientation: 'landscape' }),
    [artKey, seed]
  );

  return (
    <View style={[styles.hero, { paddingTop: insets.top + SPACING['3xl'] + SPACING.lg }]}>
      <Photo photo={photo} style={StyleSheet.absoluteFill} priority="high" />
      <LinearGradient
        colors={['rgba(6,10,20,0.2)', 'rgba(6,10,20,0.55)', COLORS.bg]}
        locations={[0, 0.55, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.title}>
        {keepCase ? title : title.toUpperCase()}
      </Text>
      {subtitle ? (
        <Text variant="body" color={COLORS.textSecondary} numberOfLines={2} style={styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginHorizontal: -HERO_BLEED,
    paddingHorizontal: HERO_BLEED,
    paddingBottom: SPACING.base,
    marginBottom: SPACING.sm,
    overflow: 'hidden',
  },
  title: {
    color: '#FFFFFF',
    fontFamily: FONTS.families.display['800'],
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: 0.2,
  },
  subtitle: { marginTop: 2 },
});
