import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useMusicStore } from '../../store/musicStore';
import { useMilestoneStore } from '../../store/milestoneStore';
import { usePlayerStore } from '../../store/playerStore';
import { openShareCard } from '../../store/shareStore';
import { plaqueCard } from '../../systems/share/shareCards';
import { GOLD_UNITS, STREAMS_PER_UNIT, STREAM_CLUBS, certLabel, certRank, unitsFor } from '../../systems/stardom/certifications';
import { formatStreams } from '../../utils/statHelpers';
import { COLORS, SPACING } from '../../constants/theme';
import { RuleLabel } from '../ui/RuleLabel';
import { Text } from '../ui/Typography';
import { Plaque } from '../ceremony/Plaque';
import { PressableScale } from '../ui/PressableScale';

/**
 * The wall: every certified song as a framed plaque, best first, and the
 * streaming clubs the catalog has joined. Tap a plaque to share it.
 */
export function PlaqueWall() {
  const discography = useMusicStore((s) => s.discography);
  const clubs = useMilestoneStore((s) => s.clubs);
  const artist = usePlayerStore((s) => s.player?.artistName ?? '');
  const certified = discography
    .filter((t) => t.cert)
    .sort((a, b) => certRank(b.cert) - certRank(a.cert) || b.totalStreams - a.totalStreams);
  const joined = STREAM_CLUBS.filter((c) => clubs.includes(c.at));

  return (
    <View>
      <RuleLabel color={COLORS.gold}>{`THE WALL · ${certified.length} PLAQUE${certified.length === 1 ? '' : 'S'}`}</RuleLabel>
      {certified.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {certified.map((t) => (
            <PressableScale key={t.id} onPress={() => openShareCard(plaqueCard(artist, t))} scaleTo={0.96} accessibilityLabel={`Share ${t.title}`}>
              <Plaque
                width={156}
                level={t.cert!.level}
                heading={certLabel(t.cert!).toUpperCase()}
                title={t.title}
                plate={`${unitsFor(t.totalStreams).toLocaleString('en-US')} units`}
              />
            </PressableScale>
          ))}
        </ScrollView>
      ) : (
        <Text variant="caption" muted center>
          {`No plaques yet. Gold is ${formatStreams(GOLD_UNITS * STREAMS_PER_UNIT)} streams on one song.`}
        </Text>
      )}
      {joined.length > 0 ? (
        <Text variant="caption" color={COLORS.textSecondary} center style={styles.clubs}>
          {joined.map((c) => c.name).join(' · ')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: SPACING.md, paddingVertical: SPACING.sm, paddingHorizontal: 2 },
  clubs: { marginTop: SPACING.sm },
});
