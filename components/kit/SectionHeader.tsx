import React from 'react';
import { View, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS, FONTS, SPACING, titleCase } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Icon } from './Icon';

interface Props {
  title: string;
  /** A small note on the right ("3", "this month"). */
  meta?: string;
  /** A link on the right ("See All"), with a chevron. */
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * A section's heading: a short purple bar, the name in bold, and a note or a
 * link on the right. The bar is what gives a long screen its rhythm — the
 * eye finds the starts of sections without reading them.
 */
export function SectionHeader({ title, meta, action, onAction, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.bar} />
      <Text numberOfLines={1} style={styles.title}>
        {titleCase(title)}
      </Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button" style={styles.action}>
          <Text style={styles.actionText}>{action}</Text>
          <Icon name="chevron-forward" size={14} color={COLORS.textSecondary} />
        </Pressable>
      ) : meta ? (
        <Text style={styles.meta}>{meta}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  bar: { width: 3, height: 17, borderRadius: 2, backgroundColor: COLORS.primaryLight },
  title: { flex: 1, color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 18, lineHeight: 23, letterSpacing: -0.4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actionText: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18 },
  meta: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18 },
});
