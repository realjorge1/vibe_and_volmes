import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useProgressionStore } from '../../store/progressionStore';
import { useMetaStore } from '../../store/metaStore';
import { levelProgress } from '../../constants/progression';
import { ageAtWeek } from '../../systems/life/age';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { ROSTER } from '../../data/roster';
import { BEAT_CATALOG } from '../../data/beats/beatCatalog';
import { startTitleMusic, stopTitleMusic } from '../../audio/sfx/sfx';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { formatDate } from '../../utils/formatters';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { Photo } from '../visuals/Photo';
import { ArtistPortrait } from '../look/ArtistPortrait';
import { AvatarRing } from '../kit/AvatarRing';
import { GlossIcon } from '../kit/Icon';
import { StarRow } from '../home/FameStars';
import { fameStars } from '../../systems/progression/fameStars';
import { FighterArt } from '../select/FighterArt';

interface Props {
  /** A career is saved: Continue. Otherwise: New career. */
  onContinue: () => void;
  onNewCareer: () => void;
  /** The saved career has ended (its end screen is waiting). */
  ended: boolean;
}

/**
 * The title screen, like a console game's: key art (your artist, if there's
 * a save; otherwise the stage and the roster), the logo, and one big key.
 * A saved career shows as a save slot: face, name, week, level and fame.
 */
export function TitleScreen({ onContinue, onNewCareer, ended }: Props) {
  const { width, height } = useWindowDimensions();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const xp = useProgressionStore((s) => s.xp);
  // The last career ended with a child ready to carry the name.
  const heir = useMetaStore((s) => s.pendingHeir);
  const stage = useMemo(() => pickPhoto(['stadium', 'crowd', 'stage'], 'title', { orientation: 'portrait' }), []);
  const artH = Math.round(height * 0.62);

  // A music game opens with music: a beat in your sound, while you're here.
  useEffect(() => {
    const playable = BEAT_CATALOG.filter((b) => b.asset != null);
    const yours = player ? playable.filter((b) => b.flattersGenres.includes(player.genre)) : [];
    const pool = yours.length > 0 ? yours : playable;
    startTitleMusic((pool[0]?.asset as number | null | undefined) ?? null);
    return stopTitleMusic;
    // Once, for this visit to the title screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.root}>
      {/* Key art */}
      <View style={[styles.art, { height: artH }]}>
        {player ? (
          <ArtistPortrait size={width} height={artH} shape="square" fill={0.26} />
        ) : (
          <Photo photo={stage} style={StyleSheet.absoluteFill} priority="high" />
        )}
        <LinearGradient
          colors={['rgba(18,14,36,0.55)', 'rgba(18,14,36,0.1)', 'rgba(18,14,36,0.6)', COLORS.bg]}
          locations={[0, 0.3, 0.72, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.logo}>
          <GlossIcon name="mci:waveform" size={54} color={COLORS.primaryLight} />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.wordmark}>
            Vibe & Volumes
          </Text>
          <Text center style={styles.tagline}>
            Bedroom demos to stadium legend
          </Text>
        </View>

        <View style={styles.flex} />

        {!player ? (
          // The roster, waiting.
          <View style={styles.roster}>
            {ROSTER.map((f) => (
              <View key={f.archetype} style={styles.rosterTile}>
                <FighterArt faceKey={f.face} look={f.look} width={46} height={56} radius={RADIUS.sm} fill={0.5} />
              </View>
            ))}
          </View>
        ) : null}

        {player ? (
          <View style={styles.slot}>
            <AvatarRing size={52} crown={false} />
            <View style={styles.flex}>
              <Text style={styles.slotLabel}>{ended ? 'Career over' : 'Saved career'}</Text>
              <Text numberOfLines={1} style={styles.slotName}>
                {player.artistName}
              </Text>
              <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>
                {`${formatDate(week)} · Age ${ageAtWeek(player.startAge, week)} · Level ${levelProgress(xp).level}`}
              </Text>
            </View>
            <StarRow stars={fameStars(player.stats.fans).stars} size={12} />
          </View>
        ) : null}

        <View style={styles.actions}>
          {player ? (
            <Button label={ended ? 'See how it ended' : 'Continue'} icon="play" variant="brand" size="lg" onPress={onContinue} fullWidth />
          ) : (
            <Button
              label={heir ? `Continue as ${heir.childName}` : 'New career'}
              icon="play"
              variant="brand"
              size="lg"
              onPress={onNewCareer}
              fullWidth
            />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  art: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  logo: { alignItems: 'center', marginTop: SPACING.xl, paddingHorizontal: SPACING.lg },
  wordmark: { color: '#FFFFFF', fontFamily: FONTS.families.body['800'], fontSize: 40, lineHeight: 48, letterSpacing: -1.2, marginTop: SPACING.xs },
  tagline: { marginTop: 4, color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 14, lineHeight: 19 },
  roster: { flexDirection: 'row', justifyContent: 'center', gap: SPACING.sm, marginBottom: SPACING.lg },
  rosterTile: { borderRadius: RADIUS.sm, overflow: 'hidden', backgroundColor: COLORS.surfaceSolid },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginHorizontal: SPACING.lg - 4,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(29,24,56,0.9)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  slotLabel: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12, lineHeight: 16 },
  slotName: { color: COLORS.gold, fontFamily: FONTS.families.body['700'], fontSize: 21, lineHeight: 26, letterSpacing: -0.4, marginTop: 1 },
  actions: { paddingHorizontal: SPACING.lg - 4, paddingBottom: SPACING.base },
});
