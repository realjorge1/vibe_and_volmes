import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from '../kit/Icon';
import { Text } from '../ui/Typography';
import { COLORS, FONTS, SPACING } from '../../constants/theme';

/**
 * Said the moment a choice plants a seed, so the player learns that some
 * things they do don't end when the month does. Gold and the clock, like the
 * "The past comes back" note on the callback itself.
 */
export function ComeBackNote({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.row, style]} accessibilityRole="text">
      <Icon name="time-outline" size={15} color={COLORS.gold} />
      <Text style={styles.text}>This might come back.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md },
  text: { color: COLORS.gold, fontFamily: FONTS.families.body['600'], fontSize: 13.5, lineHeight: 18 },
});
