import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { EffectChips } from '../ui/EffectChips';
import { ComeBackNote } from '../identity/ComeBackNote';

export interface GameToast {
  /** Who or what it was about. */
  label?: string;
  line: string;
  effects?: string[];
  /** It reached the feed. */
  posted?: boolean;
  /** It planted something that might come back later. */
  planted?: boolean;
  /** Why something couldn't be done, rather than something that happened. */
  warn?: boolean;
}

/**
 * What just happened, pinned to the bottom so it lands where you are even
 * deep in a long screen. Tap to close; the next thing replaces it.
 */
export function ResultToast({ toast, onClose }: { toast: GameToast; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Pressable onPress={onClose} style={[styles.toast, { bottom: SPACING.md + insets.bottom }]} accessibilityRole="button" accessibilityLabel="Close">
      {toast.label ? <Text style={styles.label}>{toast.label}</Text> : null}
      <Text variant="body" color={toast.warn ? COLORS.warning : COLORS.text} style={toast.label ? styles.line : undefined}>
        {toast.line}
      </Text>
      {toast.effects && toast.effects.length > 0 ? <EffectChips effects={toast.effects} /> : null}
      {toast.posted ? (
        <Text variant="caption" color={COLORS.textSecondary} style={styles.line}>
          The internet noticed. It is on your feed.
        </Text>
      ) : null}
      {toast.planted ? <ComeBackNote style={styles.planted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    padding: SPACING.base,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surfaceSolid,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.borderLight,
    boxShadow: '0px 10px 28px rgba(0,0,0,0.6)',
  },
  label: { color: COLORS.primaryLight, fontFamily: FONTS.families.body['700'], fontSize: 13, lineHeight: 17 },
  line: { marginTop: SPACING.xs + 2 },
  planted: { marginTop: SPACING.sm },
});
