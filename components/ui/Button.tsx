import React from 'react';
import {
  Pressable,
  StyleSheet,
  ActivityIndicator,
  View,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, GAME, GRADIENTS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from './Typography';

type Variant = 'primary' | 'brand' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold';
type Glyph = keyof typeof Ionicons.glyphMap;
type Stops = readonly [string, string, ...string[]];

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  /** Ionicons glyph drawn before the label. */
  icon?: string;
  size?: 'md' | 'lg';
  style?: ViewStyle;
}

/** The lit face of each key, top to bottom. */
const FACE: Record<Exclude<Variant, 'ghost' | 'outline'>, Stops> = {
  primary: ['#9B7FFF', '#6F4CF2'],
  brand: ['#F25AA8', '#8F5BF5'],
  secondary: ['#2A3553', '#1F2842'],
  danger: GRADIENTS.danger,
  gold: GRADIENTS.gold,
};

/** The extruded edge each key sits on. */
const LIP: Record<Variant, string> = {
  primary: '#3F26A8',
  brand: '#57259C',
  secondary: '#111830',
  outline: 'transparent',
  danger: '#8A1631',
  gold: '#A85E0A',
  ghost: 'transparent',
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

/**
 * The game's buttons: a clean key on a darker lip that sinks into it while
 * pressed, so a tap feels physical (no animation needed: the pressed frame
 * is just drawn lower). Labels in the display face, in caps. Outline and
 * ghost stay flat, so only what matters on a screen stands up.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  fullWidth,
  icon,
  size = 'md',
  style,
}: Props) {
  const inactive = disabled || loading;
  const fg = FG[variant];
  const ghost = variant === 'ghost';
  const flat = ghost || variant === 'outline';
  const lip = flat ? 0 : GAME.lip;
  const faceH = size === 'lg' ? 52 : 42;
  const radius = size === 'lg' ? RADIUS.lg - 2 : RADIUS.md + 2;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive }}
      style={[fullWidth && styles.fullWidth, inactive && styles.disabled, style]}
    >
      {({ pressed }) => {
        const down = pressed && !inactive ? lip : 0;
        return (
          <View
            style={[
              styles.shell,
              { borderRadius: radius, paddingBottom: lip - down, paddingTop: down },
              !flat && { backgroundColor: LIP[variant] },
            ]}
          >
            <View
              style={[
                styles.face,
                { minHeight: faceH, borderRadius: radius },
                variant === 'outline' && styles.outlineFace,
                ghost && styles.ghostFace,
              ]}
            >
              {!flat ? (
                <LinearGradient
                  colors={FACE[variant as keyof typeof FACE]}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              ) : null}

              {loading ? (
                <ActivityIndicator color={fg} />
              ) : (
                <View style={styles.content}>
                  {icon ? <Ionicons name={icon as Glyph} size={size === 'lg' ? 19 : 16} color={fg} /> : null}
                  <Text
                    variant="subheading"
                    color={fg}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={[styles.label, size === 'lg' && styles.lgLabel, ghost && styles.ghostLabel]}
                  >
                    {ghost ? label : label.toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.42 },
  shell: { overflow: 'hidden' },
  face: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  outlineFace: { borderWidth: 1, borderColor: COLORS.borderLight },
  ghostFace: { backgroundColor: 'transparent' },
  content: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, maxWidth: '100%' },
  label: {
    fontFamily: FONTS.families.display['700'],
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0.9,
    flexShrink: 1,
  },
  lgLabel: { fontSize: 19, lineHeight: 24, letterSpacing: 1.1 },
  ghostLabel: { fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 19, letterSpacing: 0.1 },
});
