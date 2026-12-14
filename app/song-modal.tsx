import { useState } from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { exportSong } from '../audio/export/exporter';
import { CoverArt } from '../components/audio/CoverArt';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { Text } from '../components/ui/Typography';
import { COLORS, FONTS, RADIUS, SPACING, withAlpha } from '../constants/theme';
import { useSongPlayer } from '../hooks/useSongPlayer';
import { useAudioStore } from '../store/audioStore';
import { useMusicStore } from '../store/musicStore';
import { usePlayerStore } from '../store/playerStore';
import { formatDate, ordinal } from '../utils/formatters';
import { formatStreams } from '../utils/statHelpers';

function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * A released song. This is the one place your song plays, by your decision:
 * the cover, one big play button, where it went in the world, and a way to take
 * it with you.
 */
export default function SongModal() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const song = useAudioStore((s) => s.producedSongs.find((x) => x.id === id) ?? null);
  const artist = usePlayerStore((s) => s.player?.artistName ?? '');
  const track = useMusicStore((s) => (song ? s.discography.find((t) => t.id === song.trackId) ?? null : null));
  const player = useSongPlayer(song);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!song) {
    return (
      <Screen>
        <Text variant="body" muted center>
          This song isn&apos;t here any more.
        </Text>
        <Button label="Back" onPress={() => router.back()} variant="outline" />
      </Screen>
    );
  }

  const save = async () => {
    setSaving(true);
    setSaveNote(null);
    const res = await exportSong(song, null, { share: true });
    if (res.ok && res.path) {
      useAudioStore.getState().markExported(song.id, res.path);
      setSaveNote(res.shared ? null : 'Saved in the game\'s files.');
    } else {
      setSaveNote(res.error ?? 'That didn\'t save. Try again.');
    }
    setSaving(false);
  };

  const size = Math.round(Math.min(300, width * 0.72));
  const progress = player.durationSec > 0 ? Math.min(1, player.positionSec / player.durationSec) : 0;

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={12} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
        <Ionicons name="chevron-down" size={26} color={COLORS.textSecondary} />
      </Pressable>

      <View style={styles.art}>
        <CoverArt coverArtId={song.coverArtId} title={song.title} size={size} />
      </View>

      <Text style={styles.title} numberOfLines={2} center>
        {song.title}
      </Text>
      <Text variant="body" color={COLORS.textSecondary} center>
        {artist}
      </Text>
      <Text variant="caption" muted center style={styles.meta}>
        {`${song.beatTitle} · out since ${formatDate(song.releasedAtWeek)}`}
      </Text>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>
      <View style={styles.times}>
        <Text variant="caption" muted>{clock(player.positionSec)}</Text>
        <Text variant="caption" muted>{clock(player.durationSec)}</Text>
      </View>

      <Pressable
        onPress={player.toggle}
        style={styles.play}
        accessibilityRole="button"
        accessibilityLabel={player.playing ? 'Pause' : 'Play'}
      >
        <Ionicons name={player.playing ? 'pause' : 'play'} size={34} color="#FFFFFF" style={player.playing ? undefined : styles.playGlyph} />
      </Pressable>

      {track ? (
        <View style={styles.stats}>
          <Stat label="Streams" value={formatStreams(track.totalStreams)} />
          <Stat label="Peak" value={track.peakChartPosition ? ordinal(track.peakChartPosition) : '—'} />
          <Stat label="Fans won" value={formatStreams(track.fansEarned ?? 0)} />
        </View>
      ) : null}

      <Button
        label={player.mastered ? 'Save to your phone' : 'Save your vocal to your phone'}
        icon="download"
        variant="outline"
        loading={saving}
        onPress={save}
        fullWidth
      />
      {saveNote ? (
        <Text variant="caption" muted center style={styles.note}>
          {saveNote}
        </Text>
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
  close: { alignSelf: 'center', paddingVertical: SPACING.sm },
  art: { alignItems: 'center', marginTop: SPACING.sm, marginBottom: SPACING.lg },
  title: {
    color: COLORS.text,
    fontFamily: FONTS.families.body['800'],
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.7,
  },
  meta: { marginTop: SPACING.xs },
  track: {
    height: 4,
    borderRadius: RADIUS.full,
    backgroundColor: withAlpha('#FFFFFF', 0.1),
    marginTop: SPACING.xl,
    overflow: 'hidden',
  },
  fill: { height: 4, backgroundColor: COLORS.primary },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginTop: SPACING.xs },
  play: {
    alignSelf: 'center',
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    marginTop: SPACING.base,
    marginBottom: SPACING.xl,
  },
  playGlyph: { marginLeft: 4 },
  stats: { flexDirection: 'row', marginBottom: SPACING.xl },
  stat: { flex: 1, alignItems: 'center' },
  statLabel: { fontSize: 9.5, letterSpacing: 0.8, marginTop: 1 },
  note: { marginTop: SPACING.sm },
});
