import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useAudioStore } from '../store/audioStore';
import { useMusicStore } from '../store/musicStore';
import { Page } from '../components/kit/Page';
import { ActionRow } from '../components/kit/ActionRow';
import { SectionHeader } from '../components/kit/SectionHeader';
import { Icon } from '../components/kit/Icon';
import { CoverArt } from '../components/audio/CoverArt';
import { Text } from '../components/ui/Typography';
import { formatDuration } from '../components/studio/TrackTile';
import { formatStreams } from '../utils/statHelpers';
import { ordinal } from '../utils/formatters';
import { COLORS, SPACING } from '../constants/theme';

/**
 * Your Tracks: every song you recorded (tap one to play it, save it, see
 * how it did), then the whole discography, quick drops included.
 */
export default function Tracks() {
  const router = useRouter();
  const produced = useAudioStore((s) => s.producedSongs);
  const discography = useMusicStore((s) => s.discography);
  const recorded = new Set(produced.map((s) => s.trackId));
  const others = discography.filter((t) => !recorded.has(t.id));

  return (
    <Page title="Your Tracks" actions={[{ icon: 'stats-chart', label: 'Charts', onPress: () => router.push('/chart-modal') }]}>
      {produced.length === 0 && discography.length === 0 ? (
        <View style={styles.empty}>
          <Icon name="musical-notes-outline" size={30} color={COLORS.textMuted} />
          <Text variant="body" color={COLORS.textSecondary} center>
            No songs yet. Record one in the Studio.
          </Text>
        </View>
      ) : null}

      {produced.length > 0 ? <SectionHeader title="Recorded" meta={`${produced.length}`} /> : null}
      {produced.map((s) => {
        const t = discography.find((d) => d.id === s.trackId);
        return (
          <ActionRow
            key={s.id}
            left={<CoverArt coverArtId={s.coverArtId} title={s.title} size={52} />}
            title={s.title}
            sub={`${formatDuration(s.durationSec)} · ${s.score.overall} · ${s.score.verdict}${t ? ` · ${formatStreams(t.totalStreams)} streams` : ''}`}
            right={<Icon name="play-circle" size={28} color={COLORS.primaryLight} />}
            onPress={() => router.push({ pathname: '/song-modal', params: { id: s.id } } as never)}
          />
        );
      })}

      {others.length > 0 ? <SectionHeader title="Quick Drops" meta={`${others.length}`} /> : null}
      {others.map((t) => (
        <ActionRow
          key={t.id}
          icon="mci:album"
          color={COLORS.primaryLight}
          title={t.title}
          sub={`${formatStreams(t.totalStreams)} streams${t.peakChartPosition ? ` · peaked ${ordinal(t.peakChartPosition)}` : ''}`}
        />
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING['2xl'], paddingHorizontal: SPACING.lg },
});
