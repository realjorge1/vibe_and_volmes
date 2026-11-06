import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../store/gameStore';
import { useMusicStore } from '../../store/musicStore';
import { CALENDAR, yearWeek } from '../../systems/calendar/calendar';
import { WEEKS_PER_YEAR } from '../../constants/gameConfig';
import { formatStreams } from '../../utils/statHelpers';
import { COLORS, SPACING } from '../../constants/theme';
import { RuleLabel } from '../ui/RuleLabel';
import { ListGroup } from '../ui/ListGroup';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { LogLine } from '../home/LogLine';

type Glyph = keyof typeof Ionicons.glyphMap;

/** The big nights of the music year, in order. */
const NIGHTS: { week: number; icon: string; label: string; color: string }[] = [
  { week: CALENDAR.lineup, icon: 'megaphone', label: 'The festival lineup drops', color: '#FF8A3D' },
  { week: CALENDAR.festival, icon: 'sunny', label: 'Festival weekend', color: '#FF8A3D' },
  { week: CALENDAR.nominations, icon: 'ribbon', label: 'Meridian nominations', color: COLORS.gold },
  { week: CALENDAR.awards, icon: 'trophy', label: 'The Meridians', color: COLORS.gold },
  { week: CALENDAR.holidayStart, icon: 'snow', label: 'Holiday season', color: COLORS.accent },
  { week: WEEKS_PER_YEAR + 1, icon: 'gift', label: 'Your Wrapped', color: COLORS.secondary },
];

/**
 * Story · This week: what has happened so far this week, last week for
 * comparison, where the songs sit on the chart, and the next big night.
 */
export function WeekZoom() {
  const router = useRouter();
  const week = useGameStore((s) => s.week);
  const thisWeek = useGameStore((s) => s.lastWeekSummary);
  const history = useGameStore((s) => s.historyLog);
  const chartHistory = useMusicStore((s) => s.chartHistory);

  const lastWeek = history.filter((e) => e.week === week - 1).reverse();
  const mine = chartHistory
    .filter((e) => e.week === week)
    .sort((a, b) => a.position - b.position)
    .filter((e, i, all) => all.findIndex((x) => x.trackId === e.trackId) === i);
  const lastPos = (trackId: string) => chartHistory.find((e) => e.week === week - 1 && e.trackId === trackId)?.position ?? null;
  const yw = yearWeek(week);
  const next = NIGHTS.find((n) => n.week > yw) ?? NIGHTS[0];
  const inWeeks = next.week > yw ? next.week - yw : next.week + WEEKS_PER_YEAR - yw;

  return (
    <View>
      <RuleLabel color={COLORS.primary}>{`WEEK ${week} SO FAR`}</RuleLabel>
      {thisWeek.length === 0 ? (
        <Text variant="caption" muted center>
          Nothing yet. Decide, make something, live a little.
        </Text>
      ) : (
        thisWeek.map((e, i) => <LogLine key={`${e.eventId}-${i}`} entry={e} />)
      )}

      {lastWeek.length > 0 ? (
        <>
          <RuleLabel>LAST WEEK</RuleLabel>
          {lastWeek.map((e, i) => (
            <LogLine key={`${e.eventId}-${i}`} entry={e} />
          ))}
        </>
      ) : null}

      <RuleLabel color={COLORS.accent}>ON THE CHART</RuleLabel>
      {mine.length === 0 ? (
        <Text variant="caption" muted center style={styles.gap}>
          None of your songs are on the Hot 50 this week.
        </Text>
      ) : (
        <ListGroup>
          {mine.map((e) => {
            const last = lastPos(e.trackId);
            const move = last === null ? 'New' : last > e.position ? `▲${last - e.position}` : last < e.position ? `▼${e.position - last}` : '=';
            const moveColor = last === null ? COLORS.accent : last > e.position ? COLORS.positive : last < e.position ? COLORS.negative : COLORS.textMuted;
            return (
              <View key={e.trackId} style={styles.row}>
                <Text variant="metric" color={COLORS.text} style={styles.pos}>
                  {`#${e.position}`}
                </Text>
                <Text variant="body" numberOfLines={1} style={styles.flex}>
                  {e.trackTitle}
                </Text>
                <View style={styles.right}>
                  <Text variant="label" color={moveColor}>
                    {move}
                  </Text>
                  <Text variant="caption" muted>
                    {formatStreams(e.streams)}
                  </Text>
                </View>
              </View>
            );
          })}
        </ListGroup>
      )}
      <Button label="Open the Hot 50" icon="stats-chart" variant="secondary" fullWidth onPress={() => router.push('/chart-modal')} />

      <RuleLabel color={next.color}>COMING UP</RuleLabel>
      <View style={styles.next}>
        <Ionicons name={next.icon as Glyph} size={18} color={next.color} />
        <Text variant="body" style={styles.flex}>
          {next.label}
        </Text>
        <Text variant="caption" muted>
          {inWeeks === 1 ? 'next week' : `in ${inWeeks} weeks`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginBottom: SPACING.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2 },
  pos: { width: 46, fontSize: 17 },
  right: { alignItems: 'flex-end', gap: 2 },
  next: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
});
