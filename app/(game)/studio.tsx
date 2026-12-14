import { useEffect, useMemo } from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReleaseReception } from '../../types/music';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useMusicStore } from '../../store/musicStore';
import { useAudioStore } from '../../store/audioStore';
import { usePremiumStore } from '../../store/premiumStore';
import { releasePulse } from '../../systems/music/releaseCurve';
import { track } from '../../systems/telemetry';
import { getCosmetic } from '../../data/premium/catalog';
import { isEnabled } from '../../constants/featureFlags';
import { ENERGY_COST } from '../../constants/liveConfig';
import { msUntilEnergy } from '../../systems/live/energySystem';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { useSongActions } from '../../hooks/useSongActions';
import { Page } from '../../components/kit/Page';
import { SectionHeader } from '../../components/kit/SectionHeader';
import { Surface } from '../../components/kit/Surface';
import { Icon } from '../../components/kit/Icon';
import { Button } from '../../components/ui/Button';
import { Text } from '../../components/ui/Typography';
import { Hint } from '../../components/ui/Hint';
import { Photo } from '../../components/visuals/Photo';
import { CoverArt } from '../../components/audio/CoverArt';
import { TrackTile } from '../../components/studio/TrackTile';
import { CatalogPanel, StudioMoves } from '../../components/studio/StudioExtras';
import { formatStreams } from '../../utils/statHelpers';
import { formatWait, ordinal } from '../../utils/formatters';
import { COLORS, FONTS, GUTTER, RADIUS, SPACING, withAlpha } from '../../constants/theme';

const RECEPTION_COLOR: Record<ReleaseReception, string> = {
  flop: COLORS.negative,
  mixed: COLORS.warning,
  solid: COLORS.accent,
  hit: COLORS.primaryLight,
  smash: COLORS.secondary,
  viral: COLORS.gold,
};

const KNOB = 96;

/**
 * The Studio: the room on a wide photo, one big red button to record, your
 * latest tracks, and Mix & Master for the take you're working on. Then the
 * latest release, your other moves, and the catalog.
 */
export default function Studio() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const discography = useMusicStore((s) => s.discography);
  const lastRelease = useMusicStore((s) => s.lastRelease);
  const producedSongs = useAudioStore((s) => s.producedSongs);
  const draft = useAudioStore((s) => s.draft);
  const activeTheme = usePremiumStore((s) => s.activeTheme);
  const { createSong, startFresh, resumable, inJail, energy } = useSongActions();
  const heroPhoto = useMemo(() => pickPhoto(['studio', 'headphones', 'music'], 'studio-room', { orientation: 'landscape' }), []);

  // How many players ever open the Studio is a golden-path question.
  useEffect(() => {
    track('studio_opened', { at_week: Math.max(1, week) });
  }, [week]);

  if (!player) return null;

  // Premium studio theme is a pure recolor of the studio accent: cosmetic only.
  const theme = getCosmetic(activeTheme ?? '')?.themeColor;
  const lowEnergy = energy < ENERGY_COST.song;
  const canMix = !!draft?.recording && !!draft.beatId;

  const recColor = lastRelease ? RECEPTION_COLOR[lastRelease.reception] ?? COLORS.primaryLight : COLORS.primaryLight;
  // The card follows the song as it lives on: numbers grow week by week.
  const liveTrack = lastRelease ? discography.find((t) => t.id === lastRelease.track.id) ?? lastRelease.track : null;
  const pulse = liveTrack ? releasePulse(liveTrack, week) : null;
  const recent = producedSongs.slice(0, 3);
  const heroH = Math.round(Math.min(220, width * 0.5));

  return (
    <Page title="Studio" back={false} inTabs actions={[{ icon: 'stats-chart', label: 'Charts', onPress: () => router.push('/chart-modal') }]}>
      {/* The room, edge to edge, fading into the canvas. */}
      <View style={[styles.hero, { height: heroH }]}>
        <Photo photo={heroPhoto} style={StyleSheet.absoluteFill} priority="high" />
        {theme ? (
          <LinearGradient
            colors={[withAlpha(theme, 0.34), withAlpha(theme, 0)]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.8 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <LinearGradient
          colors={['rgba(18,14,36,0)', 'rgba(18,14,36,0.2)', COLORS.bg]}
          locations={[0, 0.55, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* One big button. */}
      <View style={styles.recordWrap}>
        <Pressable
          onPress={createSong}
          disabled={inJail}
          accessibilityRole="button"
          accessibilityLabel={resumable ? 'Finish your song' : 'Record a song'}
        >
          {({ pressed }) => (
            <View style={[styles.knob, pressed && styles.knobPressed, inJail && styles.knobOff]}>
              <View style={styles.knobInner}>
                <LinearGradient
                  colors={inJail ? ['#5A5478', '#3F3962'] : ['#FF6B6B', '#E52B3C']}
                  start={{ x: 0.3, y: 0 }}
                  end={{ x: 0.7, y: 1 }}
                  style={styles.dot}
                />
              </View>
            </View>
          )}
        </Pressable>
        <Text style={styles.tap}>{inJail ? 'No studio inside' : resumable ? 'Tap to finish your song' : 'Tap to Record'}</Text>
        {!inJail && lowEnergy ? (
          <Text variant="caption" color={COLORS.warning} center style={styles.warn}>
            {`Low on energy. Recording is free, but releasing takes ${ENERGY_COST.song}: you'll have it in ${formatWait(msUntilEnergy(ENERGY_COST.song))}.`}
          </Text>
        ) : null}
        {!inJail && resumable ? (
          <Pressable onPress={startFresh} hitSlop={8} style={styles.fresh} accessibilityRole="button" accessibilityLabel="Start a new song">
            <Text variant="caption" weight="semibold" color={COLORS.textSecondary}>
              Start a new one instead
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Hint screen="studio" />

      <SectionHeader
        title="Your Tracks"
        action={producedSongs.length > 0 ? 'See All' : undefined}
        onAction={() => router.push('/tracks')}
      />
      {recent.length > 0 ? (
        <View style={styles.tracks}>
          {recent.map((s, i) => (
            <TrackTile
              key={s.id}
              song={s}
              index={i}
              onPress={() => router.push({ pathname: '/song-modal', params: { id: s.id } } as never)}
              onMore={() => router.push('/tracks')}
            />
          ))}
          {Array.from({ length: 3 - recent.length }, (_, i) => (
            <View key={`empty-${i}`} style={[styles.flex, styles.emptyTile]} />
          ))}
        </View>
      ) : (
        <Surface tone="well" style={styles.empty}>
          <Icon name="musical-notes-outline" size={22} color={COLORS.textMuted} />
          <Text variant="caption" color={COLORS.textSecondary} style={styles.flex}>
            Your released songs land here. Record your first one.
          </Text>
        </Surface>
      )}

      <Button
        label="Mix & Master"
        icon="mci:equalizer"
        variant="brand"
        size="lg"
        disabled={inJail}
        onPress={canMix ? () => router.push('/(create)/mix') : createSong}
        style={styles.mix}
      />
      {!canMix && !inJail ? (
        <Text variant="caption" color={COLORS.textMuted} center style={styles.mixNote}>
          {resumable ? 'Finish your take first: this picks up where you left off.' : 'Nothing to mix yet: this starts a new song. Record a take, then mix it here.'}
        </Text>
      ) : null}

      {lastRelease && liveTrack ? (
        <>
          <SectionHeader title="Latest Release" />
          <Surface tone="raised" style={styles.latest}>
            <View style={styles.latestHead}>
              <CoverArt
                coverArtId={producedSongs.find((s) => s.trackId === lastRelease.track.id)?.coverArtId ?? null}
                title={lastRelease.track.title}
                size={64}
              />
              <View style={styles.flex}>
                <Text numberOfLines={1} style={[styles.reception, { color: recColor }]}>
                  {lastRelease.reception.charAt(0).toUpperCase() + lastRelease.reception.slice(1)}
                </Text>
                <Text variant="heading" numberOfLines={2}>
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
          </Surface>
        </>
      ) : null}

      <SectionHeader title="More Moves" />
      <StudioMoves inJail={inJail} />

      <CatalogPanel inJail={inJail} />

      {isEnabled('soundLab') ? (
        <Button label="Sound Lab (test)" icon="flask" variant="outline" onPress={() => router.push('/sound-lab')} fullWidth />
      ) : null}
    </Page>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="metric" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.statValue}>
        {value}
      </Text>
      <Text numberOfLines={1} style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { marginHorizontal: -GUTTER, marginTop: SPACING.xs, overflow: 'hidden' },
  recordWrap: { alignItems: 'center', marginTop: -(KNOB * 0.55) },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    padding: 7,
    backgroundColor: '#2A2446',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.16)',
    boxShadow: '0px 12px 28px rgba(0,0,0,0.5)',
  },
  knobPressed: { transform: [{ scale: 0.96 }] },
  knobOff: { opacity: 0.6 },
  knobInner: {
    flex: 1,
    borderRadius: KNOB / 2,
    backgroundColor: '#17132B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: KNOB * 0.42, height: KNOB * 0.42, borderRadius: KNOB * 0.21 },
  tap: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 15, lineHeight: 20, marginTop: SPACING.md },
  warn: { marginTop: SPACING.sm, lineHeight: 17 },
  fresh: { marginTop: SPACING.sm, paddingVertical: SPACING.xs },
  tracks: { flexDirection: 'row', gap: 10 },
  emptyTile: { height: 118, borderRadius: RADIUS.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: COLORS.border },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.base,
  },
  mix: { marginTop: SPACING.lg, alignSelf: 'center', width: '86%' },
  mixNote: { marginTop: SPACING.sm },
  latest: { padding: SPACING.base },
  latestHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  reception: { fontFamily: FONTS.families.body['700'], fontSize: 12, lineHeight: 16, marginBottom: 2 },
  latestLine: { marginTop: SPACING.md },
  stats: { flexDirection: 'row', marginTop: SPACING.base },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, lineHeight: 23 },
  statLabel: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 11.5, lineHeight: 15, marginTop: 1 },
});
