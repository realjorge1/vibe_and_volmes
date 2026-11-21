import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePlayerStore } from '../../store/playerStore';
import { COLORS, FONTS } from '../../constants/theme';
import { formatFanCount, formatMoney } from '../../utils/statHelpers';
import { CountUp } from '../motion/CountUp';

type Glyph = keyof typeof Ionicons.glyphMap;

export function energyColor(energy: number): string {
  return energy < 25 ? COLORS.negative : energy < 50 ? COLORS.warning : COLORS.positive;
}

const fansText = (n: number) => formatFanCount(Math.max(0, n));
const fansDelta = (d: number) => `${d > 0 ? '+' : '−'}${formatFanCount(Math.abs(d))}`;
const moneyDelta = (d: number) => `${d > 0 ? '+' : '−'}${formatMoney(Math.abs(d))}`;
const energyText = (n: number) => `${Math.round(n)}%`;
const energyDelta = (d: number) => `${d > 0 ? '+' : '−'}${Math.abs(Math.round(d))}`;

interface CellProps {
  icon: string;
  color: string;
  value: number;
  format: (n: number) => string;
  formatDelta?: (d: number) => string;
  minDelta?: number;
  label: string;
  hold?: boolean;
}

function Cell({ icon, color, value, format, formatDelta, minDelta, label, hold }: CellProps) {
  return (
    <View style={styles.cell} accessibilityLabel={label}>
      <Ionicons name={icon as Glyph} size={15} color={color} />
      <CountUp value={value} format={format} formatDelta={formatDelta} minDelta={minDelta} hold={hold} style={styles.value} />
    </View>
  );
}

interface Props {
  style?: ViewStyle;
  /** Hold the numbers where they are (something covers them); they count when released. */
  hold?: boolean;
}

/**
 * The resources, like a game's top bar with the chrome taken off: fans,
 * cash and energy, an icon and a number each, evenly across the width.
 * When one changes it counts to its new value, and the change floats off it.
 */
export function HudBar({ style, hold }: Props) {
  const fans = usePlayerStore((s) => s.player?.stats.fans ?? 0);
  const money = usePlayerStore((s) => s.player?.money ?? 0);
  const energy = usePlayerStore((s) => Math.round(s.player?.stats.energy ?? 0));
  return (
    <View style={[styles.bar, style]}>
      <Cell icon="people" color={COLORS.accent} value={fans} format={fansText} formatDelta={fansDelta} label={`${formatFanCount(fans)} fans`} hold={hold} />
      <Cell icon="cash" color={COLORS.gold} value={money} format={formatMoney} formatDelta={moneyDelta} label={`${formatMoney(money)} cash`} hold={hold} />
      {/* Energy ticks back on its own while the app is open: only a real spend or a refill counts. */}
      <Cell icon="flash" color={energyColor(energy)} value={energy} format={energyText} formatDelta={energyDelta} minDelta={5} label={`${energy} percent energy`} hold={hold} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row' },
  cell: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  value: { color: COLORS.text, fontFamily: FONTS.families.display['700'], fontSize: 20, lineHeight: 25, letterSpacing: 0.2 },
});
