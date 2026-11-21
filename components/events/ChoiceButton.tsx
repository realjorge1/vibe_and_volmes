import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { PressableScale } from '../ui/PressableScale';

interface Props {
  text: string;
  onPress: () => void;
}

/** One answer in a modal (the interview): a glass row with a chevron. */
export function ChoiceButton({ text, onPress }: Props) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.97} style={styles.button}>
      <LinearGradient
        colors={['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.03)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.text}>
        <Text variant="body" weight="medium">
          {text}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderRadius: RADIUS.md + 2,
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.base,
    marginBottom: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderTopColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  text: { flex: 1 },
});
