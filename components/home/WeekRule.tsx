import { formatDate } from '../../utils/formatters';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';

interface Props {
  week: number;
  /** The month in play: white, so the live block is findable at a glance. */
  isCurrent?: boolean;
}

/** A month marker in the career column: its name between two hairlines. */
export function WeekRule({ week, isCurrent }: Props) {
  return (
    <View style={[styles.row, isCurrent && styles.rowCurrent]}>
      <View style={styles.rule} />
      <Text style={[styles.text, { color: isCurrent ? COLORS.text : COLORS.textMuted }]}>{formatDate(week).toUpperCase()}</Text>
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginVertical: SPACING.lg,
  },
  rowCurrent: { marginTop: SPACING.xl },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: COLORS.borderLight },
  text: { fontFamily: FONTS.families.display['700'], fontSize: 14, lineHeight: 18, letterSpacing: 1.6 },
});
