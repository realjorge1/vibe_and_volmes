import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { StockPhoto } from '../../data/photos/photoPack';
import { COLORS, FONTS, GRADIENTS, RADIUS, SPACING, SURFACE, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Photo } from '../visuals/Photo';
import { Surface } from './Surface';
import { GlossIcon, Icon } from './Icon';

type Stops = readonly [string, string, ...string[]];

// ─── Progress ─────────────────────────────────────────────────────────────────

/** A rounded progress bar: a recessed track with a purple fill. */
export function ProgressBar({
  value,
  height = 8,
  colors = GRADIENTS.primary,
  style,
}: {
  /** 0..1 */
  value: number;
  height?: number;
  colors?: Stops;
  style?: StyleProp<ViewStyle>;
}) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }, style]}>
      {pct > 0 ? (
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{ width: `${Math.max(pct * 100, 4)}%`, height, borderRadius: height / 2 }}
        />
      ) : null}
    </View>
  );
}

// ─── Stat tile ────────────────────────────────────────────────────────────────

interface StatTileProps {
  icon: string;
  color: string;
  label: string;
  value: string;
  /** Replaces the value text (a number that counts up). */
  valueNode?: React.ReactNode;
  /** "+18%": shown under the value with an arrow. */
  delta?: string;
  deltaUp?: boolean;
  /** Icon on top, centered (Home) or on the left of the text (Statistics). */
  layout?: 'stack' | 'row';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * One number on a card, with its icon and name. Stacked, the number is the
 * loudest thing on it: the label sits small and quiet above, the figure
 * reads big underneath, and the card carries a wash of the number's own
 * color so three of them side by side are three different things.
 */
export function StatTile({ icon, color, label, value, valueNode, delta, deltaUp = true, layout = 'stack', onPress, style }: StatTileProps) {
  const row = layout === 'row';
  const body = (pressed: boolean) => (
    <Surface
      tone="flat"
      tint={color}
      tintStrength={0.16}
      pressed={pressed}
      style={[styles.tile, row && styles.tileRow, style]}
    >
      <GlossIcon name={icon} size={row ? 34 : 24} color={color} pad={0.14} />
      <View style={row ? styles.tileTextRow : styles.tileText}>
        <Text numberOfLines={1} style={[styles.tileLabel, row && styles.tileLabelRow]}>
          {label}
        </Text>
        {valueNode ?? (
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.tileValue, row && styles.tileValueRow]}>
            {value}
          </Text>
        )}
        {delta ? (
          <View style={styles.delta}>
            <Icon name={deltaUp ? 'arrow-up' : 'arrow-down'} size={12} color={deltaUp ? COLORS.positive : COLORS.negative} />
            <Text style={[styles.deltaText, { color: deltaUp ? COLORS.positive : COLORS.negative }]}>{delta}</Text>
          </View>
        ) : null}
      </View>
    </Surface>
  );
  if (!onPress) return body(false);
  return (
    <Pressable onPress={onPress} style={styles.flex} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`}>
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

// ─── Photo banner ─────────────────────────────────────────────────────────────

/**
 * A photo on a rounded card, darkened where its text sits: from the left
 * (text on the left), the right, or the bottom.
 */
export function PhotoBanner({
  photo,
  height = 112,
  fade = 'bottom',
  children,
  onPress,
  accessibilityLabel,
  style,
  contentStyle,
}: {
  photo: StockPhoto;
  height?: number;
  fade?: 'left' | 'right' | 'bottom';
  children?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const dark = 'rgba(18,14,36,0.94)';
  const clear = 'rgba(18,14,36,0)';
  const grad =
    fade === 'left'
      ? { colors: [dark, 'rgba(18,14,36,0.55)', clear] as Stops, start: { x: 0, y: 0.5 }, end: { x: 0.85, y: 0.5 } }
      : fade === 'right'
        ? { colors: [clear, 'rgba(18,14,36,0.6)', dark] as Stops, start: { x: 0.1, y: 0.5 }, end: { x: 1, y: 0.5 } }
        : { colors: ['rgba(18,14,36,0.1)', 'rgba(18,14,36,0.35)', dark] as Stops, start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
  const body = (pressed: boolean) => (
    <View style={[styles.banner, { height }, pressed && styles.pressed, style]}>
      <Photo photo={photo} style={StyleSheet.absoluteFill} priority="high" />
      <LinearGradient colors={grad.colors} start={grad.start} end={grad.end} style={StyleSheet.absoluteFill} />
      <View style={[styles.bannerContent, contentStyle]}>{children}</View>
    </View>
  );
  if (!onPress) return body(false);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

// ─── Pill ─────────────────────────────────────────────────────────────────────

/** A small label in a pill: solid ("Live Event") or tinted. */
export function Pill({ label, color = COLORS.primary, icon, solid, style }: { label: string; color?: string; icon?: string; solid?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.pill, { backgroundColor: solid ? color : withAlpha(color, 0.18) }, style]}>
      {icon ? <Icon name={icon} size={12} color={solid ? '#FFFFFF' : color} /> : null}
      <Text numberOfLines={1} style={[styles.pillText, { color: solid ? '#FFFFFF' : color }]}>
        {label}
      </Text>
    </View>
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

/** The purple switch. */
export function Toggle({ value, onChange, disabled }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      trackColor={{ false: 'rgba(150,125,255,0.25)', true: COLORS.primary }}
      thumbColor="#FFFFFF"
      ios_backgroundColor="rgba(150,125,255,0.25)"
    />
  );
}

// ─── Sheet ────────────────────────────────────────────────────────────────────

/** A sheet from the bottom over a dimmed screen; tap outside to close. */
export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {visible ? (
        <SheetBody onClose={onClose} title={title} footer={footer}>
          {children}
        </SheetBody>
      ) : null}
    </Modal>
  );
}

function SheetBody({ onClose, title, children, footer }: { onClose: () => void; title?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <View style={styles.flex}>
      <Pressable style={[StyleSheet.absoluteFill, styles.scrim]} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { maxHeight: height - insets.top - SPACING.xl, paddingBottom: insets.bottom + SPACING.base }]}>
        <View style={styles.grip} />
        {title ? (
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <Icon name="close" size={22} color={COLORS.textSecondary} />
            </Pressable>
          </View>
        ) : null}
        <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  // A recessed groove, so the fill reads as sitting in it rather than on it.
  track: {
    backgroundColor: SURFACE.well.fill[0],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: SURFACE.well.stroke,
    overflow: 'hidden',
  },

  tile: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 11,
    paddingBottom: 12,
    paddingHorizontal: 6,
  },
  tileRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingHorizontal: 12, paddingVertical: 14 },
  tileText: { alignItems: 'center', marginTop: 3 },
  tileTextRow: { flex: 1, minWidth: 0 },
  tileLabel: { color: COLORS.textMuted, fontFamily: FONTS.families.body['600'], fontSize: 11, lineHeight: 14, letterSpacing: 0.3, textTransform: 'uppercase' },
  tileLabelRow: { fontSize: 13.5, lineHeight: 18, letterSpacing: 0, textTransform: 'none', color: COLORS.text, fontFamily: FONTS.families.body['600'] },
  tileValue: { color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 24, lineHeight: 29, letterSpacing: -0.7, marginTop: 2 },
  tileValueRow: { fontSize: 22, lineHeight: 27, letterSpacing: -0.4 },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
  deltaText: { fontFamily: FONTS.families.body['600'], fontSize: 12.5, lineHeight: 16 },

  banner: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceSolid,
  },
  bannerContent: { flex: 1, padding: SPACING.base },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 12,
    height: 26,
    borderRadius: 13,
  },
  pillText: { fontFamily: FONTS.families.body['600'], fontSize: 12.5, lineHeight: 16 },

  scrim: { backgroundColor: 'rgba(9,6,20,0.72)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  grip: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: 10 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.base + 4, paddingTop: SPACING.md },
  sheetTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 19, lineHeight: 24, letterSpacing: -0.4 },
  sheetScroll: { flexGrow: 0 },
  sheetContent: { paddingHorizontal: SPACING.base, paddingTop: SPACING.md, paddingBottom: SPACING.sm },
  sheetFooter: { paddingHorizontal: SPACING.base, paddingTop: SPACING.sm },
});
