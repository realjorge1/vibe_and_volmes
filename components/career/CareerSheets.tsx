import React, { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { getAvailableFeatures, type FeatureArtist } from '../../data/collabs/featureRoster';
import { getCareerStage } from '../../systems/career/careerStage';
import { rivalPhoto } from '../../systems/visuals/people';
import { useSongActions, QUICK_ENERGY_COST } from '../../hooks/useSongActions';
import { formatFanCount, formatMoney } from '../../utils/statHelpers';
import { genreLabel } from '../../utils/formatters';
import { COLORS, FONTS, SPACING, shade } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { Photo } from '../visuals/Photo';
import { Sheet } from '../kit/Bits';
import { ActionRow } from '../kit/ActionRow';
import { GlossIcon } from '../kit/Icon';
import { LinearGradient } from 'expo-linear-gradient';

/** A featured artist's face (their own synthetic photo), or their initial. */
function ArtistFace({ artist, size = 44 }: { artist: FeatureArtist; size?: number }) {
  const photo = rivalPhoto(artist.artistId);
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (photo) return <Photo photo={photo} style={box} />;
  return (
    <View style={[box, styles.letter]}>
      <LinearGradient colors={[shade(COLORS.primary, 0.2), shade(COLORS.primary, -0.5)]} style={[StyleSheet.absoluteFill, box]} />
      <Text style={styles.letterText}>{artist.name.trim()[0]?.toUpperCase() ?? '?'}</Text>
    </View>
  );
}

/**
 * Collaborate: the artists who'd take a feature at this stage of the career.
 * Pick one and a new song starts with them on it; the fee is paid when it's
 * released.
 */
export function CollabSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { collabWith, inJail } = useSongActions();
  const features = useMemo(() => (visible ? getAvailableFeatures(getCareerStage()).slice().reverse().slice(0, 14) : []), [visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Collaborate">
      <Text variant="caption" color={COLORS.textSecondary} style={styles.lead}>
        {inJail
          ? 'Nobody records a feature through a prison phone.'
          : 'Pick who’s on your next song. Their fee is paid when the song comes out, and they bring their fans with them.'}
      </Text>
      {features.length === 0 ? (
        <Text variant="body" color={COLORS.textSecondary} style={styles.lead}>
          No one will take your calls yet. Grow your fanbase first.
        </Text>
      ) : (
        features.map((f) => (
          <ActionRow
            key={f.artistId}
            left={<ArtistFace artist={f} />}
            title={f.name}
            sub={`${genreLabel(f.genre)} · ${formatFanCount(f.fans)} fans`}
            value={formatMoney(f.cost)}
            dim={inJail}
            onPress={
              inJail
                ? undefined
                : () => {
                    onClose();
                    collabWith(f);
                  }
            }
          />
        ))
      )}
    </Sheet>
  );
}

/**
 * Release a Single: a quick drop, explained, with what it costs; then what
 * happened, right there.
 */
export function QuickDropSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { canQuick, energy, inJail, quickDrop, busy } = useSongActions();
  const [result, setResult] = useState<string | null>(null);
  const close = () => {
    setResult(null);
    onClose();
  };
  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={result ? 'It’s out' : 'Release a single'}
      footer={
        result ? (
          <Button label="Done" variant="secondary" fullWidth onPress={close} />
        ) : (
          <Button
            label={inJail ? 'Nothing drops from in here' : canQuick ? `Drop it · ${QUICK_ENERGY_COST} energy` : 'Too drained to drop'}
            icon={canQuick ? 'flash' : 'battery-dead'}
            variant="brand"
            size="lg"
            fullWidth
            disabled={!canQuick}
            loading={busy}
            onPress={() => setResult(quickDrop())}
          />
        )
      }
    >
      <View style={styles.drop}>
        <GlossIcon name={result ? 'mci:album' : 'flash'} size={56} color={result ? COLORS.primaryLight : COLORS.gold} />
        <Text variant="body" color={result ? COLORS.text : COLORS.textSecondary} center style={styles.dropText}>
          {result ??
            'A quick drop skips the studio: no beat, no marketing, no feature. It still charts on how the world feels about you right now.'}
        </Text>
        {!result ? (
          <Text variant="caption" color={COLORS.textMuted} center>
            {`You have ${energy} energy. For a real record, start a project instead.`}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: SPACING.md, paddingHorizontal: SPACING.xs, lineHeight: 18 },
  letter: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  letterText: { color: '#FFFFFF', fontFamily: FONTS.families.body['700'], fontSize: 17, lineHeight: 22 },
  drop: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.base, paddingHorizontal: SPACING.sm },
  dropText: { lineHeight: 22 },
});
