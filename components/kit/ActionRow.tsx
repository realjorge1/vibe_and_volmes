import React from 'react';
import { View, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Surface } from './Surface';
import { GlossIcon, Icon, IconCircle, IconTile } from './Icon';

interface Props {
  /** Icon name (Ionicons, or `mci:` for Material Community). */
  icon?: string;
  color?: string;
  /** How the icon sits: bare glossy object (default), on a tile, or flat in a circle. */
  iconStyle?: 'gloss' | 'tile' | 'circle';
  /** Anything else on the left instead of an icon (a photo, a face). */
  left?: React.ReactNode;
  title: string;
  sub?: string;
  /** A short value before the chevron ("English", "3/12"). */
  value?: string;
  valueColor?: string;
  /** A red count bubble before the chevron. */
  badge?: number;
  /** Replaces the chevron (a toggle, a button). */
  right?: React.ReactNode;
  /** A soft wash of the icon's color from the left. */
  tint?: boolean;
  /** The one row on the screen that matters: the next step up the card ladder. */
  raised?: boolean;
  /**
   * This row lives inside a ListGroup, so it drops its own card: no fill, no
   * border, no gap under it. The group draws the card and the hairlines.
   */
  grouped?: boolean;
  /** Greyed out (still pressable, so it can say why). */
  dim?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * One row of a list, as its own rounded card: an icon, a title and one line
 * under it, and a chevron (or a value, a count, a switch) on the right.
 */
export function ActionRow({
  icon,
  color = COLORS.primary,
  iconStyle = 'gloss',
  left,
  title,
  sub,
  value,
  valueColor,
  badge,
  right,
  tint,
  raised,
  grouped,
  dim,
  onPress,
  style,
}: Props) {
  const leading =
    left ??
    (icon ? (
      iconStyle === 'tile' ? (
        <IconTile name={icon} color={color} size={48} dim={dim} />
      ) : iconStyle === 'circle' ? (
        <IconCircle name={icon} color={dim ? '#5A5478' : color} size={36} />
      ) : (
        <GlossIcon name={icon} color={dim ? '#8F89AD' : color} size={30} pad={0.14} />
      )
    ) : null);

  const inner = (
    <>
      {leading}
      <View style={styles.text}>
        <Text numberOfLines={1} style={[styles.title, dim && styles.dimText]}>
          {title}
        </Text>
        {sub ? (
          <Text numberOfLines={2} style={styles.sub}>
            {sub}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text numberOfLines={1} style={[styles.value, valueColor ? { color: valueColor } : null]}>
          {value}
        </Text>
      ) : null}
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
      {right ?? (onPress ? <Icon name="chevron-forward" size={18} color={COLORS.textMuted} /> : null)}
    </>
  );

  const body = (pressed: boolean) =>
    grouped ? (
      <View style={[styles.row, styles.bare, pressed && styles.pressedFlat, style]}>{inner}</View>
    ) : (
      <Surface
        tone={raised ? 'raised' : 'flat'}
        tint={tint && !dim ? color : undefined}
        tintStrength={0.22}
        pressed={pressed}
        style={[styles.row, style]}
      >
        {inner}
      </Surface>
    );

  if (!onPress) return body(false);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={sub ? `${title}. ${sub}` : title}>
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 66,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    marginBottom: 10,
  },
  // Inside a ListGroup: the group owns the card, so the row owns nothing.
  bare: { borderRadius: 0, marginBottom: 0, backgroundColor: 'transparent' },
  pressedFlat: { backgroundColor: 'rgba(255,255,255,0.05)' },
  text: { flex: 1, minWidth: 0 },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 15, lineHeight: 20, letterSpacing: -0.15 },
  sub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 12.5, lineHeight: 17, marginTop: 1 },
  dimText: { color: COLORS.textSecondary },
  value: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18, maxWidth: '40%' },
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: COLORS.negative,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontFamily: FONTS.families.body['700'], fontSize: 11, lineHeight: 14 },
});
