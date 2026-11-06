import React, { useMemo, useState } from 'react';
import { Modal, Pressable, View, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGallery, usePickSelection } from '../phone/gallery/useGallery';
import { GalleryGrid } from '../phone/gallery/Gallery';
import type { PhotoPick } from '../../systems/social/postFromPhone';
import { chooseSelfie } from '../../systems/look/selfie';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';

/**
 * "Use a photo of me": the player's own gallery (same permission flow as
 * posting), one photo, and it becomes the artist's portrait. It stays on
 * the phone, and nothing negative is ever said about it.
 */
export function SelfieSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      {visible ? <Body onClose={onClose} /> : null}
    </Modal>
  );
}

function Body({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const gallery = useGallery('portrait', { ask: true });
  // Only the phone's own photos: the game's stock roll has no faces to be.
  const items = useMemo<PhotoPick[]>(() => gallery.items.filter((i) => i.kind === 'device'), [gallery.items]);
  const sel = usePickSelection(items, 1, { autoFirst: false });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const picked = sel.focus && sel.focus.kind === 'device' ? sel.focus : null;
  const granted = gallery.access === 'all' || gallery.access === 'limited';

  const use = async () => {
    if (!picked || picked.kind !== 'device' || busy) return;
    setBusy(true);
    const done = await chooseSelfie(picked.asset);
    setBusy(false);
    if (done) onClose();
    else setFailed(true);
  };

  return (
    <>
      <Pressable style={styles.scrim} onPress={onClose} />
      <View style={[styles.sheet, { height: height * 0.78, paddingBottom: insets.bottom + SPACING.base }]}>
        <Text variant="label" color={COLORS.textSecondary} center style={styles.title}>
          A PHOTO OF YOU
        </Text>
        <Text variant="caption" muted center style={styles.lead}>
          Your artist wears your photo everywhere. It stays on this phone, and nobody in the game ever says anything negative about it.
        </Text>
        {gallery.access === 'unavailable' ? (
          <Notice icon="construct-outline" text="Photo access needs the newest build of the app." />
        ) : !granted && gallery.access !== 'checking' ? (
          <View style={styles.center}>
            <Notice icon="lock-closed-outline" text="Allow access to your photos to pick one." />
            <Button label={gallery.access === 'blocked' ? 'Open settings' : 'Allow access'} icon="images" variant="secondary" onPress={gallery.allow} />
          </View>
        ) : (
          <View style={styles.grid}>
            {gallery.access === 'limited' ? (
              <Pressable onPress={gallery.allow} style={styles.limited}>
                <Ionicons name="images-outline" size={16} color={COLORS.textSecondary} />
                <Text variant="caption" muted style={styles.flex}>
                  You’ve shared some of your photos.
                </Text>
                <Text variant="caption" color={COLORS.primary}>
                  Manage
                </Text>
              </Pressable>
            ) : null}
            <GalleryGrid
              items={items}
              multi={false}
              order={sel.order}
              focus={sel.focus}
              onPress={sel.press}
              onEndReached={gallery.loadMore}
              columns={4}
              accent={COLORS.primary}
            />
          </View>
        )}
        {failed ? (
          <Text variant="caption" color={COLORS.negative} center style={styles.lead}>
            The phone wouldn’t give up that photo. Try another one.
          </Text>
        ) : null}
        <View style={styles.footer}>
          <Button label="Cancel" variant="ghost" onPress={onClose} style={styles.flex} />
          <Button label={busy ? 'Saving…' : 'Use this photo'} icon="checkmark" variant="brand" disabled={!picked || busy} onPress={use} style={styles.flex} />
        </View>
      </View>
    </>
  );
}

function Notice({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.notice}>
      <Ionicons name={icon} size={26} color={COLORS.textMuted} />
      <Text variant="body" muted center>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(6,5,16,0.72)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingTop: SPACING.base,
    borderTopWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
  },
  title: { letterSpacing: 2 },
  lead: { marginTop: SPACING.sm, marginHorizontal: SPACING.lg, lineHeight: 18 },
  grid: { flex: 1, marginTop: SPACING.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md, paddingHorizontal: SPACING.lg },
  notice: { alignItems: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.lg },
  limited: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm },
  footer: { flexDirection: 'row', gap: SPACING.sm, paddingHorizontal: SPACING.base, paddingTop: SPACING.md },
});
