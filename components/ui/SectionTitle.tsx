import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { SPACING } from '../../constants/theme';
import { Text } from './Typography';

interface Props {
  children: string;
  /** Small count or note on the right. */
  meta?: string;
  /** Kept for callers; section titles are plain white now. */
  accent?: string;
  style?: ViewStyle;
}

/** A section heading with an optional right-hand note. */
export function SectionTitle({ children, meta, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      <Text variant="heading" style={styles.title}>
        {children}
      </Text>
      {meta ? (
        <Text variant="label" muted>
          {meta}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xl - 4,
    marginBottom: SPACING.md,
  },
  title: { flex: 1 },
});
