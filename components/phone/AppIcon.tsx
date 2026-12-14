import React, { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import type { Platform } from '../../types/social';
import { platformOf, type BrandFace } from '../../data/social/platforms';
import { isEnabled } from '../../constants/featureFlags';
import { MOTION, shade, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import type { IconOrigin } from './PhoneApp';

interface Props {
  platform: Platform;
  size?: number;
  /** Unread count, drawn as the red badge. */
  badge?: number;
  onOpen: (origin: IconOrigin) => void;
}

/**
 * A home-screen app icon: a squircle on its own extruded edge, lit from
 * above, with the app's mark on the face.
 *
 * With `brandAppIcons` on (the default), each app wears the icon it parodies
 * — the brand glyph the icon fonts already ship, on that app's own gradient —
 * because a fake phone with invented marks is what breaks the illusion
 * first. Flip the flag off and every icon falls back to the game's own
 * neutral mark (a quote, a stack of photos, a note, four bars) on the violet
 * palette; see docs/ship-readiness/lookalike-review.md.
 */
export function AppIcon({ platform, size = 64, badge = 0, onOpen }: Props) {
  const plat = platformOf(platform);
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const scale = useSharedValue(1);
  const press = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const open = () => {
    const node = ref.current;
    if (!node) return onOpen({ x: 0, y: 0 });
    node.measureInWindow((x, y, w, h) => onOpen({ x: x + w / 2, y: y + h / 2 }));
  };

  return (
    <Pressable
      onPress={open}
      onPressIn={() => {
        scale.value = withTiming(0.9, { duration: MOTION.fast });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, MOTION.spring);
      }}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${plat.name}, ${badge} new` : plat.name}
      style={styles.cell}
    >
      <Animated.View style={press}>
        <View ref={ref} style={{ width: size, height: size }} collapsable={false}>
          <AppFace platform={platform} size={size} />
        </View>
        {badge > 0 ? (
          <View style={styles.badge}>
            <Text variant="label" color="#FFFFFF" style={styles.badgeText}>
              {badge > 99 ? '99+' : badge}
            </Text>
          </View>
        ) : null}
      </Animated.View>
      <Text variant="caption" weight="medium" color="#FFFFFF" numberOfLines={1} style={styles.name}>
        {plat.name}
      </Text>
    </Pressable>
  );
}

/** The icon art alone: no label, no press, no badge (notification rows use it small). */
export function AppFace({ platform, size = 64 }: { platform: Platform; size?: number }) {
  const icon = platformOf(platform).icon;
  const brand = isEnabled('brandAppIcons') ? icon.brand : null;
  const depth = Math.max(2, Math.round(size * 0.07));
  const face = size - depth;
  const radius = Math.round(face * 0.27);
  const colors = brand ? brand.colors : icon.colors;
  const base = colors[colors.length - 1];
  // Photo apps run their gradient corner to corner; the rest run top to bottom.
  const diagonal = brand ? brand.colors.length > 3 : platform === 'flashpic';

  return (
    <View style={{ width: size, height: size }}>
      {/* The icon's edge, and the shadow it throws on the wallpaper. */}
      <LinearGradient
        colors={[shade(base, -0.2), shade(base, -0.62)]}
        style={[
          styles.layer,
          {
            top: depth,
            left: 0,
            width: size,
            height: face,
            borderRadius: radius,
            boxShadow: `0px ${size * 0.12}px ${size * 0.22}px rgba(0,0,0,0.55)`,
          },
        ]}
      />
      <View style={[styles.layer, { top: 0, left: 0, width: size, height: face, borderRadius: radius, overflow: 'hidden' }]}>
        <LinearGradient
          colors={colors}
          start={diagonal ? { x: 0.08, y: 1 } : { x: 0.2, y: 0 }}
          end={diagonal ? { x: 0.92, y: 0 } : { x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {/* The gloss across the top. A dark icon stays matte, like the real ones. */}
        <LinearGradient
          colors={brand?.dark ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0)'] : ['rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.55 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, styles.bevel, { borderRadius: radius }]} />
      </View>
      <View style={[styles.layer, styles.center, { top: 0, left: 0, width: size, height: face }]}>
        {brand ? <BrandMark brand={brand} face={face} /> : <Mark platform={platform} face={face} base={base} />}
      </View>
    </View>
  );
}

/**
 * A look-alike mark: the brand glyph on the face, with the split-colour
 * offsets under it where the app has them.
 */
function BrandMark({ brand, face }: { brand: BrandFace; face: number }) {
  const g = Math.round(face * (brand.scale ?? 0.56));
  const mci = brand.glyph.startsWith('mci:');
  const name = mci ? brand.glyph.slice(4) : brand.glyph;
  const Comp = mci ? MaterialCommunityIcons : Ionicons;
  const off = Math.max(1, face * 0.035);

  return (
    <View style={[styles.center, { width: g, height: g }]}>
      {brand.chroma ? (
        <>
          <Comp
            name={name as never}
            size={g}
            color={brand.chroma[0]}
            style={[styles.layer, { transform: [{ translateX: -off }, { translateY: -off * 0.5 }] }]}
          />
          <Comp
            name={name as never}
            size={g}
            color={brand.chroma[1]}
            style={[styles.layer, { transform: [{ translateX: off }, { translateY: off * 0.5 }] }]}
          />
        </>
      ) : (
        // Not split: a soft shadow under the glyph so it lifts off the face.
        <Comp
          name={name as never}
          size={g}
          color={withAlpha('#000000', brand.dark ? 0.35 : 0.22)}
          style={[styles.layer, { transform: [{ translateY: Math.max(1, face * 0.018) }] }]}
        />
      )}
      <Comp name={name as never} size={g} color={brand.tint} />
    </View>
  );
}

/** Each app's own mark, with a shaded extrusion under the lit face. */
function Mark({ platform, face, base }: { platform: Platform; face: number; base: string }) {
  const mark = platformOf(platform).icon.mark;
  const g = Math.round(face * 0.56);
  const d = Math.max(1, Math.round(face * 0.035));
  const under = shade(base, -0.45);

  if (mark === 'wave') {
    // Four straight equalizer bars, extruded like every other mark. Not three
    // curved bars in a circle: that shape belongs to someone.
    const w = Math.max(2, Math.round(face * 0.075));
    const gap = Math.max(2, Math.round(face * 0.055));
    const heights = [0.3, 0.58, 0.44, 0.72];
    return (
      <View style={[styles.row, { height: g, gap }]}>
        {heights.map((h, i) => (
          <View key={i} style={{ width: w, height: Math.round(g * h), justifyContent: 'flex-end' }}>
            <View
              style={{
                height: Math.round(g * h),
                borderRadius: w / 2,
                backgroundColor: '#FFFFFF',
                borderBottomWidth: Math.max(1, Math.round(face * 0.03)),
                borderBottomColor: under,
              }}
            />
          </View>
        ))}
      </View>
    );
  }

  if (mark === 'note') {
    // One note, extruded like every other mark — no chromatic doubling.
    const o = Math.max(1.5, face * 0.03);
    return (
      <View style={[styles.center, { width: g, height: g }]}>
        <Ionicons name="musical-note" size={g} color={under} style={[styles.layer, { transform: [{ translateX: o }, { translateY: o }] }]} />
        <Ionicons name="musical-note" size={g} color="#FFFFFF" />
      </View>
    );
  }

  const glyph = (color: string, dy: number, key?: number) => {
    const style = dy ? [styles.layer, { transform: [{ translateY: dy }] }] : null;
    if (mark === 'quote') {
      return <MaterialCommunityIcons key={key} name="format-quote-close" size={g} color={color} style={style} />;
    }
    if (mark === 'photos') {
      return <Ionicons key={key} name="images" size={Math.round(g * 0.92)} color={color} style={style} />;
    }
    return <Ionicons key={key} name="pulse" size={g} color={color} style={style} />;
  };

  return (
    <View style={styles.center}>
      {Array.from({ length: d }, (_, i) => glyph(under, i + 1, i))}
      {glyph('#FFFFFF', 0)}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center', gap: 7 },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  layer: { position: 'absolute' },
  center: { alignItems: 'center', justifyContent: 'center' },
  bevel: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderBottomColor: 'rgba(0,0,0,0.25)',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 2px 6px rgba(0,0,0,0.45)',
  },
  badgeText: { fontSize: 11, letterSpacing: 0, lineHeight: 13 },
  name: {
    fontSize: 12,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
