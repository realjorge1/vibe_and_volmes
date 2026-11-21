import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { COLORS, FONTS, SPACING, ifAnimated } from '../../constants/theme';
import { Text } from './Typography';

interface Props {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  accent?: string;
  /** Rendered on the right, e.g. a 3D orb. */
  right?: React.ReactNode;
}

/** The big screen title: an optional small label over the title in display caps, optional art on the right. */
export function ScreenHeader({ title, eyebrow, subtitle, accent = COLORS.primary, right }: Props) {
  return (
    <Animated.View entering={ifAnimated(FadeInDown.duration(420).springify().damping(16))} style={styles.row}>
      <View style={styles.text}>
        {eyebrow ? (
          <View style={styles.eyebrowRow}>
            <Text variant="label" color={accent}>
              {eyebrow}
            </Text>
          </View>
        ) : null}
        <Text variant="title" style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {title.toUpperCase()}
        </Text>
        {subtitle ? (
          <Text variant="caption" muted numberOfLines={2} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </Animated.View>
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
  text: { flex: 1 },
  eyebrowRow: { marginBottom: 2 },
  title: { fontFamily: FONTS.families.display['800'], fontSize: 34, lineHeight: 39, letterSpacing: 0.2 },
  subtitle: { marginTop: 4 },
  right: { alignItems: 'center', justifyContent: 'center' },
});
