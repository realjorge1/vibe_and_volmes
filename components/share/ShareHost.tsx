import React, { useRef, useState } from 'react';
import { Modal, View, StyleSheet, useWindowDimensions } from 'react-native';
import { useShareStore } from '../../store/shareStore';
import { shareCardImage, type ShareOutcome, type ViewHandle } from '../../systems/share/shareImage';
import { SPACING } from '../../constants/theme';
import { Button } from '../ui/Button';
import { Text } from '../ui/Typography';
import { CARD_RATIO, ShareCardView } from './ShareCardView';

/**
 * Shows the open share card over everything (a modal window, so it sits on
 * top of Wrapped and the end screen too), with Share and Close. Mounted once
 * at the root.
 */
export function ShareHost() {
  const card = useShareStore((s) => s.card);
  const close = useShareStore((s) => s.close);
  const { width, height } = useWindowDimensions();
  const ref = useRef<ViewHandle>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<ShareOutcome | null>(null);
  if (!card) return null;

  // As big as fits with the buttons under it.
  const cardW = Math.min(width - SPACING.lg * 2, 360, (height - 200) / CARD_RATIO);

  const share = async () => {
    setBusy(true);
    setOutcome(await shareCardImage(ref, card));
    setBusy(false);
  };
  const done = () => {
    setOutcome(null);
    close();
  };

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={done}>
      <View style={styles.scrim}>
        <ShareCardView ref={ref} card={card} width={cardW} />
        {outcome === 'text' ? (
          <Text variant="caption" muted center style={styles.note}>
            Couldn’t make the picture on this phone, so it went out as text.
          </Text>
        ) : null}
        <View style={[styles.buttons, { width: cardW }]}>
          <Button label="Close" variant="ghost" onPress={done} style={styles.flex} />
          <Button label={busy ? 'Making it…' : 'Share'} icon="share-social" variant="brand" disabled={busy} onPress={() => void share()} style={styles.flex} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.base,
    backgroundColor: 'rgba(6,5,16,0.94)',
  },
  note: { maxWidth: 300 },
  buttons: { flexDirection: 'row', gap: SPACING.sm },
  flex: { flex: 1 },
});

