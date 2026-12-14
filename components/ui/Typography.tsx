import React from 'react';
import {
  Text as RNText,
  StyleSheet,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { COLORS, FONTS } from '../../constants/theme';

type Variant =
  | 'display'
  | 'metric'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'caption'
  | 'label';

interface Props extends TextProps {
  variant?: Variant;
  color?: string;
  muted?: boolean;
  weight?: keyof typeof FONTS.weights;
  center?: boolean;
}

const VARIANT_STYLE: Record<Variant, TextStyle> = {
  // Hero numbers.
  display: {
    fontSize: 40,
    fontWeight: '800',
    lineHeight: 46,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  // Large data readout (metrics, money, fans).
  metric: {
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 26,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    letterSpacing: -0.5,
  },
  heading: {
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 22,
    letterSpacing: -0.3,
  },
  subheading: {
    fontSize: FONTS.sizes.base,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: -0.15,
  },
  body: {
    fontSize: FONTS.sizes.base,
    fontWeight: '400',
    lineHeight: 22,
  },
  caption: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '500',
    lineHeight: 18,
  },
  // Small label (the old all-caps labels; Inter keeps them readable).
  label: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
};

type WeightKey = keyof typeof FONTS.families.body;

function weightKey(w: TextStyle['fontWeight']): WeightKey {
  if (w === 'bold') return '700';
  const n = typeof w === 'number' ? w : parseInt(String(w ?? '400'), 10);
  if (!Number.isFinite(n) || n <= 400) return '400';
  if (n >= 900) return '900';
  return String(Math.round(n / 100) * 100) as WeightKey;
}

/**
 * The one text component: Inter at the weight asked for (from the variant,
 * `weight`, or a style override). The weight picks the matching font file,
 * because Android cannot synthesize weights of a custom font.
 */
export function Text({
  variant = 'body',
  color,
  muted,
  weight,
  center,
  style,
  ...rest
}: Props) {
  const flat: TextStyle = StyleSheet.flatten([
    VARIANT_STYLE[variant],
    { color: color ?? (muted ? COLORS.textSecondary : COLORS.text) },
    weight ? { fontWeight: FONTS.weights[weight] } : null,
    center ? { textAlign: 'center' as const } : null,
    style,
  ]) ?? {};
  const family = flat.fontFamily ?? FONTS.families.body[weightKey(flat.fontWeight)];

  return (
    <RNText
      {...rest}
      style={[flat, { fontFamily: family, fontWeight: 'normal' }]}
    />
  );
}
