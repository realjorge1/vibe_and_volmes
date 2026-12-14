import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, FONTS, SPACING, titleCase } from '../../constants/theme';
import { Icon } from '../kit/Icon';
import { Text } from './Typography';

interface Props {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  accent?: string;
  /** Rendered on the right, e.g. a round icon badge. */
  right?: React.ReactNode;
  /** Show a back arrow (off by default: some screens must not be left mid-way). */
  back?: boolean;
}

/**
 * A screen's title block: an optional small line over a bold title, an
 * optional line under it, and a badge on the right.
 */
export function ScreenHeader({ title, eyebrow, subtitle, accent = COLORS.primaryLight, right, back }: Props) {
  const router = useRouter();
  return (
    <View style={styles.row}>
      {back && router.canGoBack() ? (
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
          <Icon name="chevron-back" size={26} color={COLORS.text} />
        </Pressable>
      ) : null}
      <View style={styles.text}>
        {eyebrow ? (
          <Text numberOfLines={1} style={[styles.eyebrow, { color: accent }]}>
            {titleCase(eyebrow)}
          </Text>
        ) : null}
        <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.title}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" muted numberOfLines={3} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.lg,
    marginBottom: SPACING.base,
  },
  back: { width: 32, height: 40, justifyContent: 'center' },
  text: { flex: 1 },
  eyebrow: { fontFamily: FONTS.families.body['600'], fontSize: 13, lineHeight: 17, marginBottom: 2 },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 25, lineHeight: 31, letterSpacing: -0.6 },
  subtitle: { marginTop: 4, lineHeight: 18 },
  right: { alignItems: 'center', justifyContent: 'center' },
});
