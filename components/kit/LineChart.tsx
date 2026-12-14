import React, { useMemo, useState } from 'react';
import { View, StyleSheet, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, Circle, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { COLORS, FONTS, shade, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';

interface Props {
  /** The values, oldest first. */
  data: readonly number[];
  /** One label per point (shown under it), or fewer to space evenly. */
  labels?: readonly string[];
  height?: number;
  color?: string;
  /** Draw a dot on each point. */
  dots?: boolean;
  style?: StyleProp<ViewStyle>;
}

const PAD_X = 10;
const PAD_TOP = 10;
const PAD_BOTTOM = 8;

/**
 * A smooth line over a soft fill, with a dot on each point and the labels
 * underneath: how a number moved over time.
 */
export function LineChart({ data, labels, height = 120, color = COLORS.primaryLight, dots = true, style }: Props) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width));

  const geo = useMemo(() => {
    if (w <= 0 || data.length === 0) return null;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || Math.max(1, Math.abs(max) * 0.1);
    const lo = max - min ? min : min - span / 2;
    const innerW = w - PAD_X * 2;
    const innerH = height - PAD_TOP - PAD_BOTTOM;
    const pts = data.map((v, i) => ({
      x: PAD_X + (data.length === 1 ? innerW / 2 : (innerW * i) / (data.length - 1)),
      y: PAD_TOP + innerH - ((v - lo) / (max - min || span)) * innerH,
    }));

    // Catmull-Rom through the points, as cubic Béziers: smooth, and it passes every point.
    const line = Skia.PathBuilder.Make();
    line.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      line.cubicTo(c1x, Math.min(PAD_TOP + innerH, c1y), c2x, Math.min(PAD_TOP + innerH, c2y), p2.x, p2.y);
    }
    const linePath = line.build();

    const area = Skia.PathBuilder.Make();
    area.addPath(linePath);
    area.lineTo(pts[pts.length - 1].x, height);
    area.lineTo(pts[0].x, height);
    area.close();
    return { pts, linePath, areaPath: area.build() };
  }, [w, data, height]);

  return (
    <View style={style}>
      <View style={{ height }} onLayout={onLayout}>
        {geo ? (
          <Canvas style={StyleSheet.absoluteFill}>
            <Path path={geo.areaPath}>
              <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[withAlpha(color, 0.34), withAlpha(color, 0)]} />
            </Path>
            <Path path={geo.linePath} style="stroke" strokeWidth={2.5} strokeCap="round" strokeJoin="round">
              <LinearGradient start={vec(0, 0)} end={vec(w, 0)} colors={[shade(color, -0.1), shade(color, 0.35)]} />
            </Path>
            {dots
              ? geo.pts.map((p, i) => (
                  <React.Fragment key={i}>
                    <Circle cx={p.x} cy={p.y} r={4.5} color={color} />
                    <Circle cx={p.x} cy={p.y} r={2.5} color="#FFFFFF" />
                  </React.Fragment>
                ))
              : null}
          </Canvas>
        ) : null}
      </View>
      {labels && labels.length > 0 ? (
        <View style={styles.labels}>
          {labels.map((l, i) => (
            <Text key={`${l}-${i}`} numberOfLines={1} style={styles.label}>
              {l}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, paddingHorizontal: 2 },
  label: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 11.5, lineHeight: 15, textAlign: 'center', minWidth: 24 },
});
