import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { PressableScale } from '../ui/PressableScale';

const KEY = 38;

/**
 * The bar over each character-creation screen: a back key on the left (when
 * there is somewhere to go back to), the screen's name in display caps in
 * the middle, and the dice key (randomize) on the right.
 */
export function SelectTopBar({ title, onBack, onRandom }: { title: string; onBack?: () => void; onRandom?: () => void }) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        {onBack ? (
          <PressableScale onPress={onBack} scaleTo={0.9} accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={26} color={COLORS.text} />
          </PressableScale>
        ) : null}
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.title}>
        {title}
      </Text>
      <View style={[styles.side, styles.right]}>
        {onRandom ? (
          <PressableScale onPress={onRandom} scaleTo={0.9} accessibilityLabel="Randomize">
            <Ionicons name="dice-outline" size={26} color={COLORS.text} />
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg - 4,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  side: { width: KEY + 4 },
  right: { alignItems: 'flex-end' },
  title: {
    flex: 1,
    textAlign: 'center',
    color: '#FFFFFF',
    fontFamily: FONTS.families.display['800'],
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: 0.6,
  },
});
