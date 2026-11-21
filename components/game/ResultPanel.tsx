import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { EffectChips } from '../ui/EffectChips';

export interface GameToast {
  /** Who or what it was about. */
  label?: string;
  line: string;
  effects?: string[];
  /** It reached the feed. */
  posted?: boolean;
  /** Why something couldn't be done, rather than something that happened. */
  warn?: boolean;
}

/**
 * What just happened, pinned above the dock so it lands where you are even
 * deep in a long screen. Tap to close; the next thing replaces it.
 */
export function ResultToast({ toast, onClose }: { toast: GameToast; onClose: () => void }) {
  return (
    <Pressable onPress={onClose} style={styles.toast} accessibilityRole="button" accessibilityLabel="Close">
      {toast.label ? (
        <Text variant="label" color={COLORS.textMuted} style={styles.label}>
          {toast.label.toUpperCase()}
        </Text>
      ) : null}
      <Text variant="body" color={toast.warn ? COLORS.warning : COLORS.text} style={toast.label ? styles.line : undefined}>
        {toast.line}
      </Text>
      {toast.effects && toast.effects.length > 0 ? <EffectChips effects={toast.effects} /> : null}
      {toast.posted ? (
        <Text variant="caption" color={COLORS.textSecondary} style={styles.line}>
          The internet noticed. It is on your feed.
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    bottom: SPACING.md,
    padding: SPACING.base,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceSolid,
    boxShadow: '0px 10px 28px rgba(0,0,0,0.6)',
  },
  label: { fontSize: 10.5, letterSpacing: 1 },
  line: { marginTop: SPACING.xs + 2 },
});
