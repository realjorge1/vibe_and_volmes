import { StyleSheet, View } from 'react-native';
import { Page } from '../components/kit/Page';
import { AvatarRing } from '../components/kit/AvatarRing';
import { LookSection } from '../components/look/LookSection';
import { SPACING } from '../constants/theme';

/**
 * Edit Profile: how the artist looks. The face (a cast face or your own
 * photo), this era's look, and the wardrobe.
 */
export default function EditProfile() {
  return (
    <Page title="Edit Profile">
      <View style={styles.face}>
        <AvatarRing size={104} />
      </View>
      <LookSection />
    </Page>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', marginTop: SPACING.md, marginBottom: SPACING.sm },
});
