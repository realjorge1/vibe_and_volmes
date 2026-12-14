import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Page } from '../components/kit/Page';
import { AvatarRing } from '../components/kit/AvatarRing';
import { LookSection } from '../components/look/LookSection';
import { SPACING } from '../constants/theme';
import { AppearanceEditor } from '../components/look/AppearanceEditor';
import { Button } from '../components/ui/Button';
import { DEFAULT_APPEARANCE, illustratedPhoto } from '../systems/look/illustrated';
import { usePlayerStore } from '../store/playerStore';
import { useProgressionStore } from '../store/progressionStore';

export default function EditProfile() {
  const player = usePlayerStore((state) => state.player);
  const level = useProgressionStore((state) => state.level);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(DEFAULT_APPEARANCE);
  if (!player) return null;

  if (editing) {
    const save = () => {
      usePlayerStore.getState().setLook({ appearance: draft });
      setEditing(false);
    };
    return (
      <Page title="Customize avatar" back={() => setEditing(false)} footer={<Button label="Save look" fullWidth onPress={save} />}>
        <AppearanceEditor value={draft} onChange={setDraft} level={level} />
      </Page>
    );
  }

  return (
    <Page title="Edit Profile">
      <View style={styles.face}>
        <AvatarRing size={104} />
      </View>
      <View style={styles.actions}>
        <Button label="Customize avatar" fullWidth onPress={() => {
          setDraft(player.appearance && illustratedPhoto(player.appearance) ? player.appearance : {
            ...DEFAULT_APPEARANCE,
            preset: player.gender === 'female' ? 'black-woman' : DEFAULT_APPEARANCE.preset,
          });
          setEditing(true);
        }} />
      </View>
      <LookSection />
    </Page>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', marginTop: SPACING.md, marginBottom: SPACING.sm },
  actions: { gap: SPACING.sm, marginBottom: SPACING.lg },
});
