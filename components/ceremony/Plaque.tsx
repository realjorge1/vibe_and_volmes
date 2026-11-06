import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS, shade, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { metalFor } from '../../data/stardom/metals';

export { metalFor };

/**
 * A framed record award: a pressed metal disc in a lacquered frame with an
 * engraved plate. Drawn with views and gradients (no text on Skia), so a
 * player's song title is safe on it.
 */
export function Plaque({
  level,
  heading,
  title,
  plate,
  width = 220,
}: {
  /** gold / platinum / diamond (the metal). */
  level: string;
  /** "CERTIFIED 2× PLATINUM". */
  heading: string;
  /** The song or record title. */
  title: string;
  /** Small engraved line, e.g. the units and the year. */
  plate: string;
  width?: number;
}) {
  const metal = metalFor(level);
  const disc = width * 0.62;
  return (
    <View style={[styles.frame, { width, borderRadius: RADIUS.lg }]}>
      <LinearGradient
        colors={['#2A2440', '#14111F', '#0B0914']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.inner, { borderColor: withAlpha(metal[1], 0.45) }]}>
        <View style={{ width: disc, height: disc, borderRadius: disc / 2, overflow: 'hidden' }}>
          <LinearGradient
            colors={[metal[0], metal[1], metal[2], metal[1]]}
            locations={[0, 0.35, 0.7, 1]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {[0.92, 0.8, 0.68, 0.56].map((r) => (
            <View
              key={r}
              style={[
                styles.groove,
                {
                  width: disc * r,
                  height: disc * r,
                  borderRadius: (disc * r) / 2,
                  left: (disc * (1 - r)) / 2,
                  top: (disc * (1 - r)) / 2,
                  borderColor: withAlpha(shade(metal[2], -0.2), 0.35),
                },
              ]}
            />
          ))}
          <View
            style={[
              styles.label,
              {
                width: disc * 0.34,
                height: disc * 0.34,
                borderRadius: disc * 0.17,
                left: disc * 0.33,
                top: disc * 0.33,
                backgroundColor: COLORS.bg,
                borderColor: withAlpha(metal[0], 0.6),
              },
            ]}
          />
        </View>
        <View style={[styles.plate, { borderColor: withAlpha(metal[1], 0.5) }]}>
          <LinearGradient
            colors={[withAlpha(metal[1], 0.28), withAlpha(metal[2], 0.12)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Text variant="label" color={metal[0]} center style={styles.heading}>
            {heading}
          </Text>
          <Text variant="subheading" center numberOfLines={2} style={styles.title}>
            {title}
          </Text>
          <Text variant="caption" muted center numberOfLines={1}>
            {plate}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    padding: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  inner: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  groove: { position: 'absolute', borderWidth: StyleSheet.hairlineWidth },
  label: { position: 'absolute', borderWidth: 2 },
  plate: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heading: { letterSpacing: 1.6, fontSize: 10 },
  title: { marginTop: 2 },
});
