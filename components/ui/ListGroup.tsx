import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { SPACING, type SurfaceTone } from '../../constants/theme';
import { Surface } from '../kit/Surface';

interface Props {
  children: React.ReactNode;
  /** Which step of the card ladder the group sits on. */
  tone?: SurfaceTone;
  /**
   * Where the hairlines start. 'text' lines them up with the rows' text
   * (for rows with a 48px leading icon); the default clears the card's edge.
   */
  divider?: 'edge' | 'text';
  style?: StyleProp<ViewStyle>;
}

/**
 * One card holding a run of rows split by hairlines: a grouped list, instead
 * of a stack of separate cards. Rows bring their own padding, and pass
 * `grouped` so they don't draw a card of their own.
 *
 * This is what long screens should use. A screen of eight separate cards
 * reads as clutter; the same eight rows in two labelled groups read as a
 * structure you can scan.
 */
export function ListGroup({ children, tone = 'flat', divider = 'edge', style }: Props) {
  const rows = React.Children.toArray(children).filter(Boolean);
  if (rows.length === 0) return null;
  return (
    <Surface tone={tone} style={[styles.group, style]}>
      {rows.map((row, i) => (
        <React.Fragment key={React.isValidElement(row) && row.key != null ? row.key : i}>
          {i > 0 && <View style={[styles.hairline, divider === 'text' && styles.hairlineText]} />}
          {row}
        </React.Fragment>
      ))}
    </Surface>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: SPACING.md },
  hairline: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: SPACING.md,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  // Lined up with an ActionRow's text: its padding + a 48px icon + the gap.
  hairlineText: { marginLeft: 14 + 48 + SPACING.md, marginRight: 0 },
});
