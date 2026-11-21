import { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { ReleaseReception } from '../../types/music';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useMusicStore } from '../../store/musicStore';
import { useAudioStore } from '../../store/audioStore';
import { releasePulse } from '../../systems/music/releaseCurve';
import { track } from '../../systems/telemetry';
import { releaseQuickTrack } from '../../systems/music/quickRelease';
import { useLegalStore } from '../../store/legalStore';
import { CatalogPanel, StudioMoves } from '../../components/studio/StudioExtras';
import { usePremiumStore } from '../../store/premiumStore';
import { getCosmetic } from '../../data/premium/catalog';
import { isEnabled } from '../../constants/featureFlags';
import { voiceEngineAvailable } from '../../audio/vocal/engine';
import { ENERGY_COST } from '../../constants/liveConfig';
import { msUntilEnergy } from '../../systems/live/energySystem';
import { PressableScale } from '../../components/ui/PressableScale';
import { Screen } from '../../components/ui/Screen';
import { Button } from '../../components/ui/Button';
import { Text } from '../../components/ui/Typography';
import { Hint } from '../../components/ui/Hint';
import { Rail } from '../../components/game/Rail';
import { HudBar, energyColor } from '../../components/game/HudBar';
import { HERO_BLEED } from '../../components/game/GameHero';
import { CoverArt } from '../../components/audio/CoverArt';
import { Photo } from '../../components/visuals/Photo';
import { studioMicPhoto } from '../../systems/visuals/activityArt';
import { formatStreams } from '../../utils/statHelpers';
import { formatWait, ordinal } from '../../utils/formatters';
import { COLORS, FONTS, RADIUS, SPACING, withAlpha } from '../../constants/theme';

const QUICK_ENERGY_COST = ENERGY_COST.quickDrop;
/** How far the title climbs onto the art, where the fade has made it dark enough to read. */
const ART_OVERLAP = 84;

const RECEPTION_COLOR: Record<ReleaseReception, string> = {
  flop: COLORS.negative,
  mixed: COLORS.warning,
  solid: COLORS.accent,
  hit: COLORS.primary,
  smash: COLORS.secondary,
  viral: COLORS.gold,
};

/**
 * The Studio. Its key art is the mic: one big photo fading into the canvas,
 * with the name and one big thing to do under it. Then, quietly: the latest
 * release, your other moves, your songs, and the catalog folded away. One
 * thing shouts here, and it's "make a song".
 */
export default function Studio() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const discography = useMusicStore((s) => s.discography);
  const lastRelease = useMusicStore((s) => s.lastRelease);
  const producedSongs = useAudioStore((s) => s.producedSongs);
  const startDraft = useAudioStore((s) => s.startDraft);
  const draft = useAudioStore((s) => s.draft);
  const activeTheme = usePremiumStore((s) => s.activeTheme);
  const [busy, setBusy] = useState(false);
  const inJail = useLegalStore((s) => s.activeCase?.stage === 'jailed');

  // How many players ever open the Studio is a golden-path question.
  useEffect(() => {
    track('studio_opened', { at_week: Math.max(1, week) });
  }, [week]);

  if (!player) return null;

  // Premium studio theme is a pure recolor of the studio accent: cosmetic only.
  const theme = getCosmetic(activeTheme ?? '')?.themeColor;
  const energy = Math.round(player.stats.energy);
  const canQuick = energy >= QUICK_ENERGY_COST && !inJail;

  // A song in progress is real work, sometimes waiting on energy. Don't lose it.
  const resumable = draft && (draft.recording || draft.beatId) ? draft : null;
  const lowEnergy = energy < ENERGY_COST.song;

  const startFresh = () => {
    if (inJail) return;
    // Voice first needs the native audio engine. Without it, the old flow still works.
    const voiceFirst = isEnabled('voiceFirst') && voiceEngineAvailable();
    startDraft(voiceFirst);
    router.push(voiceFirst ? '/(create)/booth' : '/(create)/beat');
  };

  const createSong = () => {
    if (inJail) return;
    if (resumable) {
      router.push(`/(create)/${resumable.step}` as never);
      return;
    }
    startFresh();
  };

  const quickDrop = () => {
    if (!canQuick || busy) return;
    setBusy(true);
    // Quick drop has no beat/marketing/collab, but still charts on the live
    // world factors (trend, label backing, reputation), and goes through the
    // same release hooks as everything else (traits, era, masters, comeback).
    const result = releaseQuickTrack();
    if (result) {
      usePlayerStore.getState().updateStats([{ stat: 'energy', delta: -QUICK_ENERGY_COST }]);
      usePlayerStore.getState().save();
    }
    setBusy(false);
  };

  const recColor = lastRelease ? RECEPTION_COLOR[lastRelease.reception] ?? COLORS.primary : COLORS.primary;
  // The card follows the song as it lives on: numbers grow week by week.
  const liveTrack = lastRelease
    ? discography.find((t) => t.id === lastRelease.track.id) ?? lastRelease.track
    : null;
  const pulse = liveTrack ? releasePulse(liveTrack, week) : null;
  // Tall enough to feel like key art, short enough to keep Record above the fold.
  const artH = Math.round(Math.min(width * 1.05, height * 0.46));
  const released = discography.length;

  return (
    <Screen scroll fullBleedTop>
      <View style={[styles.hero, { paddingTop: artH - ART_OVERLAP }]}>
        <View style={[styles.art, { height: artH }]}>
          <Photo photo={studioMicPhoto()} style={StyleSheet.absoluteFill} priority="high" />
          {theme ? (
            <LinearGradient
              colors={[withAlpha(theme, 0.34), withAlpha(theme, 0)]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.8 }}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <LinearGradient
            colors={['rgba(6,10,20,0.3)', 'rgba(6,10,20,0)', 'rgba(6,10,20,0)', COLORS.bg]}
            locations={[0, 0.14, 0.5, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
        <Text style={styles.title}>THE STUDIO</Text>
        <Text variant="body" color={COLORS.textSecondary} center>
          {released === 0
            ? 'Record your voice, try it on any beat, drop it.'
            : `${released} ${released === 1 ? 'song' : 'songs'} out in the world.`}
        </Text>
        <Button
          label={inJail ? 'No studio inside' : resumable ? 'Finish your song' : 'Record a song'}
          icon={inJail ? 'lock-closed' : 'mic'}
          variant="brand"
          size="lg"
          fullWidth
          disabled={inJail}
          onPress={createSong}
          style={styles.record}
        />
        {!inJail && lowEnergy ? (
          <Text variant="caption" color={COLORS.warning} center style={styles.warn}>
            {`Low on energy. Recording is free, but releasing takes ${ENERGY_COST.song}: you'll have it in ${formatWait(msUntilEnergy(ENERGY_COST.song))}.`}
          </Text>
        ) : null}
        {!inJail && resumable ? (
          <PressableScale onPress={startFresh} style={styles.quick} accessibilityLabel="Start a new song">
            <Text variant="caption" weight="semibold" color={COLORS.textSecondary}>
              Start a new one instead
            </Text>
          </PressableScale>
        ) : null}
        <Pressable onPress={quickDrop} disabled={!canQuick || busy} hitSlop={8} style={styles.quick} accessibilityRole="button" accessibilityLabel="Quick drop a single">
          <Ionicons name="flash" size={13} color={canQuick ? energyColor(energy) : COLORS.textMuted} />
          <Text variant="caption" weight="semibold" color={canQuick ? COLORS.textSecondary : COLORS.textMuted}>
            {inJail ? 'Nothing drops from in here' : canQuick ? `Quick drop a single · ${QUICK_ENERGY_COST} energy` : 'Too drained to quick drop'}
          </Text>
        </Pressable>
      </View>

      <HudBar style={styles.hud} />
      <Hint screen="studio" />

      <StudioMoves inJail={inJail} />

      {lastRelease && liveTrack ? (
        <View style={styles.latest}>
          <View style={styles.latestHead}>
            <CoverArt
              coverArtId={producedSongs.find((s) => s.trackId === lastRelease.track.id)?.coverArtId ?? null}
              title={lastRelease.track.title}
              size={68}
            />
            <View style={styles.flex}>
              <Text variant="label" color={recColor} style={styles.reception}>
                {lastRelease.reception.toUpperCase()}
              </Text>
              <Text variant="title" numberOfLines={2}>
                {lastRelease.track.title}
              </Text>
            </View>
          </View>
          <Text variant="caption" color={COLORS.textSecondary} style={styles.latestLine}>
            {pulse ?? lastRelease.message}
          </Text>
          <View style={styles.stats}>
            <Stat label="Streams" value={formatStreams(liveTrack.totalStreams)} />
            <Stat label="Peak" value={liveTrack.peakChartPosition ? ordinal(liveTrack.peakChartPosition) : '—'} />
            <Stat label="Critics" value={`${lastRelease.criticsScore}`} />
            <Stat label="Fans won" value={formatStreams(liveTrack.fansEarned ?? lastRelease.fansGained)} />
          </View>
        </View>
      ) : null}

      {producedSongs.length > 0 ? (
        <Rail title="Released songs" meta={`${producedSongs.length}`}>
          {producedSongs.map((s) => (
            <Pressable
              key={s.id}
              style={styles.song}
              onPress={() => router.push({ pathname: '/song-modal', params: { id: s.id } } as never)}
              accessibilityRole="button"
              accessibilityLabel={`Play ${s.title}`}
            >
              <View>
                <CoverArt coverArtId={s.coverArtId} title={s.title} size={124} />
                <View style={styles.songPlay}>
                  <Ionicons name="play" size={18} color="#FFFFFF" style={styles.songPlayGlyph} />
                </View>
              </View>
              <Text variant="subheading" numberOfLines={1} style={styles.songTitle}>
                {s.title}
              </Text>
              <Text variant="caption" color={COLORS.textMuted} numberOfLines={1}>
                {`${s.score.overall} · ${s.score.verdict}`}
              </Text>
            </Pressable>
          ))}
        </Rail>
      ) : null}

      <CatalogPanel inJail={inJail} />

      {isEnabled('soundLab') ? (
        <Button
          label="Sound Lab (test)"
          icon="flask"
          variant="outline"
          onPress={() => router.push('/sound-lab')}
          fullWidth
        />
      ) : null}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="metric" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
      <Text variant="label" color={COLORS.textMuted} style={styles.statLabel}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    marginHorizontal: -HERO_BLEED,
    paddingHorizontal: HERO_BLEED,
    alignItems: 'center',
  },
  art: { position: 'absolute', top: 0, left: 0, right: 0 },
  title: {
    color: '#FFFFFF',
    fontFamily: FONTS.families.display['800'],
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: 0.4,
  },
  record: { marginTop: SPACING.lg },
  warn: { marginTop: SPACING.md, lineHeight: 17 },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md, paddingVertical: SPACING.xs },
  hud: { marginTop: SPACING.lg, marginBottom: SPACING.xl },
  latest: {
    padding: SPACING.base,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    marginBottom: SPACING.xl,
  },
  latestHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  reception: { fontSize: 10.5, letterSpacing: 1.2, marginBottom: 2 },
  latestLine: { marginTop: SPACING.md },
  stats: { flexDirection: 'row', marginTop: SPACING.base },
  stat: { flex: 1, alignItems: 'center' },
  statLabel: { fontSize: 9.5, letterSpacing: 0.8, marginTop: 1 },
  song: { width: 124 },
  songTitle: { marginTop: SPACING.sm },
  songPlay: {
    position: 'absolute',
    right: SPACING.sm,
    bottom: SPACING.sm,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(6,10,20,0.72)',
  },
  songPlayGlyph: { marginLeft: 2 },
});
