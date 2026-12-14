import React from 'react';
import {
  Pressable,
  StyleSheet,
  ActivityIndicator,
  View,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, GRADIENTS, SHADOW, SPACING } from '../../constants/theme';
import { Icon } from '../kit/Icon';
import { Text } from './Typography';

type Variant = 'primary' | 'brand' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold';
type Stops = readonly [string, string, ...string[]];

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  /** Icon drawn before the label (Ionicons name, or `mci:` for Material Community). */
  icon?: string;
  /** Icon drawn after the label (an arrow, a chevron). */
  iconRight?: string;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

/** The pill's fill, left to right. */
const FILL: Partial<Record<Variant, Stops>> = {
  primary: GRADIENTS.primary,
  brand: GRADIENTS.primary,
  danger: GRADIENTS.danger,
  gold: GRADIENTS.gold,
};

const FG: Record<Variant, string> = {
  primary: '#FFFFFF',
  brand: '#FFFFFF',
  secondary: COLORS.text,
  outline: COLORS.text,
  ghost: COLORS.textSecondary,
  danger: '#FFFFFF',
  gold: '#3A2200',
};

const HEIGHT = { sm: 36, md: 44, lg: 52 } as const;
const LABEL = { sm: 14, md: 15, lg: 16 } as const;

/**
 * The game's buttons: rounded pills. The main action is a purple gradient
 * pill with a soft shadow of its own color under it; secondary actions sit
 * on a violet fill; outline and ghost stay flat. Labels in sentence case.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  fullWidth,
  icon,
  iconRight,
  size = 'md',
  style,
}: Props) {
  const inactive = disabled || loading;
  const fg = FG[variant];
  const fill = FILL[variant];
  const h = variant === 'ghost' ? Math.min(HEIGHT[size], 40) : HEIGHT[size];
  const loud = (variant === 'primary' || variant === 'brand') && !inactive;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive }}
      style={[fullWidth && styles.fullWidth, inactive && styles.disabled, style]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.pill,
            { minHeight: h, borderRadius: h / 2 },
            loud && SHADOW.pill,
            variant === 'secondary' && styles.secondary,
            variant === 'outline' && styles.outline,
            pressed && !inactive && styles.pressed,
          ]}
        >
          {fill ? (
            <LinearGradient
              colors={fill}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[StyleSheet.absoluteFill, { borderRadius: h / 2 }]}
            />
          ) : null}
          {fill ? <View style={[styles.sheen, { borderTopLeftRadius: h / 2, borderTopRightRadius: h / 2 }]} /> : null}

          {loading ? (
            <ActivityIndicator color={fg} />
          ) : (
            <View style={styles.content}>
              {icon ? <Icon name={icon} size={size === 'lg' ? 19 : 17} color={fg} /> : null}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[styles.label, { color: fg, fontSize: LABEL[size] }, variant === 'ghost' && styles.ghostLabel]}
              >
                {label}
              </Text>
              {iconRight ? <Icon name={iconRight} size={size === 'lg' ? 19 : 17} color={fg} /> : null}
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.42 },
  pill: {
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { backgroundColor: COLORS.surface3 },
  outline: { borderWidth: 1, borderColor: COLORS.borderLight },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, maxWidth: '100%' },
  label: {
    fontFamily: FONTS.families.body['600'],
    lineHeight: 20,
    letterSpacing: -0.1,
    flexShrink: 1,
  },
  ghostLabel: { fontFamily: FONTS.families.body['500'] },
});
