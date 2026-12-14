import React, { useEffect, useMemo, useSyncExternalStore } from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Blur,
  Canvas,
  Group,
  LinearGradient,
  Shadow,
  Skia,
  Text as SkText,
  loadData,
  vec,
  type SkTypeface,
} from '@shopify/react-native-skia';
import { shade, withAlpha } from '../../constants/theme';

/**
 * Icons by name: an Ionicons name ("trophy"), or a Material Community one
 * with an `mci:` prefix ("mci:handshake"), for the shapes Ionicons lacks.
 */
type Family = 'ion' | 'mci';

const FONT_SOURCE: Record<Family, number> = {
  ion: require('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf'),
  mci: require('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf'),
};

const GLYPHS: Record<Family, Record<string, number>> = {
  ion: Ionicons.glyphMap as Record<string, number>,
  mci: MaterialCommunityIcons.glyphMap as Record<string, number>,
};

function parse(name: string): { family: Family; glyph: string } {
  return name.startsWith('mci:') ? { family: 'mci', glyph: name.slice(4) } : { family: 'ion', glyph: name };
}

/** True when `name` names an icon that exists. */
export function iconExists(name: string): boolean {
  const { family, glyph } = parse(name);
  return glyph in GLYPHS[family];
}

// ─── The icon fonts, decoded once for every glossy icon on screen ─────────────

const faces: Partial<Record<Family, SkTypeface | null>> = {};
const loading: Partial<Record<Family, true>> = {};
const listeners = new Set<() => void>();
let version = 0;

function load(family: Family): void {
  if (loading[family]) return;
  loading[family] = true;
  void loadData(FONT_SOURCE[family], (data) => Skia.Typeface.MakeFreeTypeFaceFromData(data)).then((face) => {
    faces[family] = face;
    version += 1;
    listeners.forEach((l) => l());
  });
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

const getVersion = () => version;

function useTypefaceOf(family: Family): SkTypeface | null {
  useSyncExternalStore(subscribe, getVersion);
  useEffect(() => load(family), [family]);
  return faces[family] ?? null;
}

// ─── Flat ─────────────────────────────────────────────────────────────────────

interface IconProps {
  name: string;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/** A plain glyph from either icon font. */
export function Icon({ name, size = 22, color = '#FFFFFF', style }: IconProps) {
  const { family, glyph } = parse(name);
  const Comp = family === 'mci' ? MaterialCommunityIcons : Ionicons;
  const known = glyph in GLYPHS[family];
  return (
    <View style={style} pointerEvents="none">
      <Comp name={(known ? glyph : family === 'mci' ? 'help-circle' : 'ellipse') as never} size={size} color={color} />
    </View>
  );
}

// ─── Glossy ───────────────────────────────────────────────────────────────────

interface GlossProps extends IconProps {
  /** How much room is left around the glyph for its shadow (fraction of size). */
  pad?: number;
}

/**
 * A glossy, lit icon: the glyph's own shape filled with a top-lit gradient,
 * a bright rim along its top edges, a shaded underside, a sheen over the top
 * half and a soft contact shadow under it. Drawn in Skia from the icon font,
 * so any glyph becomes a little 3D object (a gold trophy, a purple mic).
 * Until the font is decoded it shows the flat glyph in the same spot.
 */
export function GlossIcon({ name, size = 28, color = '#FFFFFF', pad = 0.18, style }: GlossProps) {
  const { family, glyph } = parse(name);
  const face = useTypefaceOf(family);
  const box = Math.round(size * (1 + pad * 2));
  const code = GLYPHS[family][glyph];

  const draw = useMemo(() => {
    if (!face || code === undefined) return null;
    const font = Skia.Font(face, size);
    const ch = String.fromCodePoint(code);
    const b = font.measureText(ch);
    const x = (box - b.width) / 2 - b.x;
    const y = (box - b.height) / 2 - b.y;
    const top = y + b.y;
    const bottom = top + b.height;
    return { font, ch, x, y, top, bottom };
  }, [face, code, size, box]);

  if (!draw) {
    return (
      <View style={[{ width: box, height: box }, styles.center, style]} pointerEvents="none">
        <Icon name={name} size={size} color={color} />
      </View>
    );
  }

  const light = shade(color, 0.5);
  const dark = shade(color, -0.42);
  const deep = shade(color, -0.68);
  const { font, ch, x, y, top, bottom } = draw;
  const mid = top + (bottom - top) * 0.5;

  return (
    <View style={[{ width: box, height: box }, style]} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        {/* Contact shadow, cast down and softened. */}
        <SkText x={x} y={y + size * 0.07} text={ch} font={font} color="rgba(0,0,0,0.42)">
          <Blur blur={size * 0.05} />
        </SkText>
        {/* The body: lit from the top, a bright rim above, shade below. */}
        <SkText x={x} y={y} text={ch} font={font}>
          <LinearGradient start={vec(0, top)} end={vec(0, bottom)} colors={[light, color, dark]} positions={[0, 0.48, 1]} />
          <Shadow dx={0} dy={size * 0.045} blur={size * 0.03} color="rgba(255,255,255,0.6)" inner />
          <Shadow dx={0} dy={-size * 0.06} blur={size * 0.05} color={withAlpha(deep, 0.75)} inner />
        </SkText>
        {/* Sheen over the top half. */}
        <Group opacity={0.55}>
          <SkText x={x} y={y} text={ch} font={font}>
            <LinearGradient
              start={vec(0, top)}
              end={vec(0, mid)}
              colors={['rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']}
            />
          </SkText>
        </Group>
      </Canvas>
    </View>
  );
}

// ─── Icon on a tile / in a circle ─────────────────────────────────────────────

interface TileProps {
  name: string;
  color: string;
  /** Outer size of the tile. */
  size?: number;
  /** Rounded square (default) or circle. */
  shape?: 'square' | 'circle';
  /** Greyed out. */
  dim?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * A glossy icon sitting on a tile of its own color, the way the mockup's
 * event rows show a gold star on a gold-dark square.
 */
export function IconTile({ name, color, size = 52, shape = 'square', dim, style }: TileProps) {
  const base = dim ? '#5A5478' : color;
  const radius = shape === 'circle' ? size / 2 : Math.round(size * 0.28);
  const glyph = Math.round(size * 0.5);
  return (
    <View style={[{ width: size, height: size, borderRadius: radius }, styles.tile, style]}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius, backgroundColor: withAlpha(base, dim ? 0.14 : 0.2) },
        ]}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          styles.tileEdge,
          { borderRadius: radius, borderColor: withAlpha(shade(base, 0.3), dim ? 0.12 : 0.28) },
        ]}
      />
      <GlossIcon name={name} size={glyph} color={dim ? '#8F89AD' : base} pad={0.12} />
    </View>
  );
}

/** A flat white glyph in a solid colored circle (the settings rows). */
export function IconCircle({ name, color, size = 36, style }: { name: string; color: string; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, styles.center, style]}>
      <Icon name={name} size={Math.round(size * 0.56)} color="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  tileEdge: { borderWidth: 1 },
});
