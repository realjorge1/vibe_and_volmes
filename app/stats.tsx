import { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { FanSegment } from '../types/social';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useCareerStore, type StatPoint } from '../store/careerStore';
import { useMusicStore } from '../store/musicStore';
import { useProgressionStore } from '../store/progressionStore';
import { deriveFanbase } from '../systems/social/fanbase';
import { yearWeek } from '../systems/calendar/calendar';
import { monthOfYear, ordinal } from '../utils/formatters';
import { formatFanCount, formatMoney, formatStreams } from '../utils/statHelpers';
import { Page } from '../components/kit/Page';
import { LineChart } from '../components/kit/LineChart';
import { ProgressBar, StatTile } from '../components/kit/Bits';
import { ActionRow } from '../components/kit/ActionRow';
import { SectionHeader } from '../components/kit/SectionHeader';
import { GlossIcon, Icon } from '../components/kit/Icon';
import { SegmentedControl, type Segment } from '../components/ui/SegmentedControl';
import { Text } from '../components/ui/Typography';
import { COLORS, FONTS, RADIUS, SPACING } from '../constants/theme';

type Tab = 'overview' | 'music' | 'audience';

const SEGMENTS: readonly Segment<Tab>[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'music', label: 'Music' },
  { key: 'audience', label: 'Audience' },
];

const isTab = (t: unknown): t is Tab => t === 'overview' || t === 'music' || t === 'audience';

/** Months shown on a chart. */
const WINDOW = 6;

const SEGMENT_INFO: Record<FanSegment, { label: string; color: string }> = {
  hardcore: { label: 'Hardcore', color: '#9E7DFF' },
  casual: { label: 'Casual', color: '#4DA3FF' },
  stan: { label: 'Stans', color: '#FF5C8A' },
  toxic: { label: 'Toxic', color: '#FF4D6D' },
  local: { label: 'Hometown', color: '#FFC53D' },
  international: { label: 'International', color: '#3DDC84' },
};

/** "+24%" from the first point of the window to now, or null when it started at nothing. */
function growth(first: number, now: number): { text: string; up: boolean } | null {
  if (first <= 0) return now > 0 ? { text: 'New', up: true } : null;
  const pct = ((now - first) / first) * 100;
  const r = Math.abs(pct) >= 10 ? Math.round(pct) : Math.round(pct * 10) / 10;
  return { text: `${pct >= 0 ? '+' : '−'}${Math.abs(r)}%`, up: pct >= 0 };
}

/**
 * Statistics: how the career is moving, month by month. Overview (streams,
 * fans, money), Music (streams per month and the songs doing it), Audience
 * (fans, reputation, and who the fans are).
 */
export default function Stats() {
  const router = useRouter();
  const { tab: start } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(isTab(start) ? start : 'overview');
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const history = useCareerStore((s) => s.stats);
  const debt = useCareerStore((s) => s.economy.debt);
  const totalStreams = useMusicStore((s) => s.totalStreams);
  const discography = useMusicStore((s) => s.discography);
  const level = useProgressionStore((s) => s.level);

  // The recorded months, plus where things stand right now.
  const series: StatPoint[] = useMemo(() => {
    if (!player) return history;
    const nowPoint: StatPoint = { week, fans: player.stats.fans, money: player.money, reputation: player.stats.reputation, streams: totalStreams };
    return [...history.filter((p) => p.week < week), nowPoint].slice(-(WINDOW + 1));
  }, [history, player, week, totalStreams]);

  if (!player) return null;

  const shown = series.slice(-WINDOW);
  const labels = shown.map((p) => monthOfYear(yearWeek(p.week)).slice(0, 3));
  const first = shown[0];
  const streamGrowth = growth(first?.streams ?? 0, totalStreams);
  const fanGrowth = growth(first?.fans ?? 0, player.stats.fans);
  const moneyGrowth = growth(first ? first.money : 0, player.money);
  const monthly = series.slice(1).map((p, i) => Math.max(0, p.streams - series[i].streams));
  const monthlyShown = monthly.slice(-WINDOW);
  const monthlyLabels = series.slice(1).slice(-WINDOW).map((p) => monthOfYear(yearWeek(p.week)).slice(0, 3));
  const top = [...discography].sort((a, b) => b.totalStreams - a.totalStreams).slice(0, 6);
  const fanbase = deriveFanbase(player);
  const segments = (Object.keys(SEGMENT_INFO) as FanSegment[])
    .map((k) => ({ key: k, share: fanbase.shares[k] ?? 0 }))
    .sort((a, b) => b.share - a.share);

  return (
    <Page title="Statistics" actions={[{ icon: 'bar-chart', label: 'Charts', onPress: () => router.push('/chart-modal') }]}>
      <SegmentedControl segments={SEGMENTS} value={tab} onChange={setTab} style={styles.tabs} />

      {tab === 'overview' ? (
        <>
          <ChartCard
            icon="trending-up"
            color={COLORS.positive}
            label="Total Streams"
            value={formatStreams(totalStreams)}
            growth={streamGrowth}
            data={shown.map((p) => p.streams)}
            labels={labels}
          />
          <View style={styles.pair}>
            <StatTile
              layout="row"
              icon="people"
              color={COLORS.accent}
              label="Fans"
              value={formatFanCount(player.stats.fans)}
              delta={fanGrowth?.text}
              deltaUp={fanGrowth?.up}
            />
            <StatTile
              layout="row"
              icon="mci:sack"
              color={COLORS.gold}
              label="Net Worth"
              value={formatMoney(player.money - debt)}
              delta={moneyGrowth?.text}
              deltaUp={moneyGrowth?.up}
            />
          </View>
          <View style={styles.pair}>
            <StatTile layout="row" icon="star" color={COLORS.gold} label="Reputation" value={`${Math.round(player.stats.reputation)}%`} />
            <StatTile layout="row" icon="ribbon" color={COLORS.primaryLight} label="Level" value={`${level}`} />
          </View>
          <Text variant="caption" color={COLORS.textMuted} center style={styles.foot}>
            {series.length > 1 ? `Change over the last ${Math.max(1, shown.length - 1)} month${shown.length - 1 === 1 ? '' : 's'}.` : 'Your first months fill these charts in.'}
          </Text>
        </>
      ) : null}

      {tab === 'music' ? (
        <>
          <ChartCard
            icon="musical-notes"
            color={COLORS.primaryLight}
            label="Streams per month"
            value={formatStreams(monthlyShown[monthlyShown.length - 1] ?? 0)}
            growth={monthlyShown.length > 1 ? growth(monthlyShown[0], monthlyShown[monthlyShown.length - 1]) : null}
            data={monthlyShown.length > 0 ? monthlyShown : [0]}
            labels={monthlyLabels}
          />
          <SectionHeader title="Top Songs" meta={`${discography.length} released`} />
          {top.length === 0 ? (
            <Text variant="body" color={COLORS.textSecondary} style={styles.empty}>
              No songs out yet. Your first release starts the count.
            </Text>
          ) : (
            top.map((t, i) => (
              <ActionRow
                key={t.id}
                left={
                  <View style={styles.rank}>
                    <Text style={[styles.rankText, i === 0 && styles.rankGold]}>{i + 1}</Text>
                  </View>
                }
                title={t.title}
                sub={`${formatStreams(t.totalStreams)} streams${t.peakChartPosition ? ` · peaked ${ordinal(t.peakChartPosition)}` : ''}`}
                value={t.wentViral ? 'Viral' : undefined}
                valueColor={COLORS.gold}
              />
            ))
          )}
        </>
      ) : null}

      {tab === 'audience' ? (
        <>
          <ChartCard
            icon="people"
            color={COLORS.accent}
            label="Fans"
            value={formatFanCount(player.stats.fans)}
            growth={fanGrowth}
            data={shown.map((p) => p.fans)}
            labels={labels}
          />
          <View style={styles.card}>
            <Meter icon="star" color={COLORS.gold} label="Reputation" value={player.stats.reputation} />
            <Meter icon="heart" color={COLORS.secondary} label="Fan loyalty" value={player.stats.fanLoyalty} />
            <Meter icon="briefcase" color={COLORS.primaryLight} label="Industry respect" value={player.stats.industryRespect} />
          </View>
          <SectionHeader title="Who Your Fans Are" />
          <View style={styles.card}>
            {segments.map((s) => (
              <View key={s.key} style={styles.segRow}>
                <View style={[styles.segDot, { backgroundColor: SEGMENT_INFO[s.key].color }]} />
                <Text style={styles.segLabel}>{SEGMENT_INFO[s.key].label}</Text>
                <ProgressBar value={s.share} height={6} colors={[SEGMENT_INFO[s.key].color, SEGMENT_INFO[s.key].color]} style={styles.segBar} />
                <Text style={styles.segPct}>{`${Math.round(s.share * 100)}%`}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </Page>
  );
}

/** A big number with its trend, over a line chart. */
function ChartCard({
  icon,
  color,
  label,
  value,
  growth: g,
  data,
  labels,
}: {
  icon: string;
  color: string;
  label: string;
  value: string;
  growth: { text: string; up: boolean } | null;
  data: number[];
  labels: string[];
}) {
  return (
    <View style={styles.card}>
      <View style={styles.chartHead}>
        <GlossIcon name={icon} size={40} color={color} pad={0.1} />
        <View style={styles.flex}>
          <Text style={styles.chartLabel}>{label}</Text>
          <View style={styles.valueRow}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.chartValue}>
              {value}
            </Text>
            {g ? (
              <View style={styles.growth}>
                <Icon name={g.up ? 'arrow-up' : 'arrow-down'} size={14} color={g.up ? COLORS.positive : COLORS.negative} />
                <Text style={[styles.growthText, { color: g.up ? COLORS.positive : COLORS.negative }]}>{g.text}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      <LineChart data={data} labels={labels} height={118} style={styles.chart} />
    </View>
  );
}

/** A 0..100 number as a labelled bar. */
function Meter({ icon, color, label, value }: { icon: string; color: string; label: string; value: number }) {
  return (
    <View style={styles.meter}>
      <Icon name={icon} size={16} color={color} />
      <Text style={styles.meterLabel}>{label}</Text>
      <ProgressBar value={value / 100} height={6} colors={[color, color]} style={styles.meterBar} />
      <Text style={styles.meterValue}>{Math.round(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  tabs: { marginTop: SPACING.xs, marginBottom: SPACING.base },
  card: {
    padding: SPACING.base,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  chartHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  chartLabel: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 15, lineHeight: 20 },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  chartValue: { flexShrink: 1, color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  growth: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  growthText: { fontFamily: FONTS.families.body['700'], fontSize: 14, lineHeight: 18 },
  chart: { marginTop: SPACING.md },
  pair: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  foot: { marginTop: SPACING.sm },
  empty: { paddingVertical: SPACING.md },
  rank: { width: 32, height: 32, borderRadius: 10, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  rankText: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['700'], fontSize: 14, lineHeight: 18 },
  rankGold: { color: COLORS.gold },
  meter: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: 7 },
  meterLabel: { width: 118, color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 13.5, lineHeight: 18 },
  meterBar: { flex: 1 },
  meterValue: { width: 30, textAlign: 'right', color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 13.5, lineHeight: 18 },
  segRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: 7 },
  segDot: { width: 10, height: 10, borderRadius: 5 },
  segLabel: { width: 104, color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 13.5, lineHeight: 18 },
  segBar: { flex: 1 },
  segPct: { width: 40, textAlign: 'right', color: COLORS.textSecondary, fontFamily: FONTS.families.body['600'], fontSize: 13, lineHeight: 18 },
});
