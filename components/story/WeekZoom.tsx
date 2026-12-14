import { formatDate } from '../../utils/formatters';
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
import { WeekRule } from '../home/WeekRule';
import { ResolvedEventCard } from '../events/ResolvedEventCard';
import { useCareerFeed, type FeedItem } from '../../hooks/useCareerFeed';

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

/** The column split in two: this month (as it happened), and the months before it. */
function splitFeed(items: FeedItem[]): { now: FeedItem[]; earlier: { week: number; items: FeedItem[] }[] } {
  const at = items.findIndex((i) => i.kind === 'week' && i.isCurrent);
  const past = at < 0 ? [] : items.slice(0, at);
  const now = (at < 0 ? items : items.slice(at + 1)).filter((i) => i.kind !== 'active' && i.kind !== 'week');
  const earlier: { week: number; items: FeedItem[] }[] = [];
  for (const item of past) {
    if (item.kind === 'week') earlier.push({ week: item.week, items: [] });
    else earlier[earlier.length - 1]?.items.push(item);
  }
  // Newest month first: a log you read back from today.
  return { now, earlier: earlier.reverse() };
}

function FeedRow({ item }: { item: FeedItem }) {
  if (item.kind === 'note') return <LogLine entry={item.entry} />;
  if (item.kind === 'resolved') {
    return <ResolvedEventCard event={item.event} choiceText={item.choiceText} flavorText={item.flavorText} effects={item.effects} />;
  }
  return null;
}

/**
 * Story · This month: everything that has happened this month (each
 * decision with the move and what it did), where the songs sit on the
 * chart, the next big night, then the career log, month by month, back
 * from today. The Deck shows the month in front of you; this is the record.
 */
export function WeekZoom() {
  const router = useRouter();
  const week = useGameStore((s) => s.week);
  const chartHistory = useMusicStore((s) => s.chartHistory);
  const { items, truncated } = useCareerFeed();
  const { now, earlier } = splitFeed(items);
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
      <RuleLabel color={COLORS.primary}>{`${formatDate(week).toUpperCase()} SO FAR`}</RuleLabel>
      {now.length === 0 ? (
        <Text variant="caption" muted center>
          Nothing yet. Decide, make something, live a little.
        </Text>
      ) : (
        now.map((item) => <FeedRow key={item.key} item={item} />)
      )}

      <RuleLabel color={COLORS.accent}>ON THE CHART</RuleLabel>
      {mine.length === 0 ? (
        <Text variant="caption" muted center style={styles.gap}>
          None of your songs are on the Hot 100 this week.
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
      <Button label="Open the Hot 100" icon="stats-chart" variant="secondary" fullWidth onPress={() => router.push('/billboard')} />

      <RuleLabel color={next.color}>COMING UP</RuleLabel>
      <View style={styles.next}>
        <Ionicons name={next.icon as Glyph} size={18} color={next.color} />
        <Text variant="body" style={styles.flex}>
          {next.label}
        </Text>
        <Text variant="caption" muted>
          {inWeeks === 1 ? 'next month' : `in ${inWeeks} months`}
        </Text>
      </View>

      {earlier.length > 0 ? (
        <>
          <RuleLabel>EARLIER</RuleLabel>
          {earlier.map((m) => (
            <View key={`m-${m.week}`}>
              <WeekRule week={m.week} />
              {m.items.map((item) => (
                <FeedRow key={item.key} item={item} />
              ))}
            </View>
          ))}
          {truncated ? (
            <Text variant="caption" muted center style={styles.older}>
              Older than this lives in Career.
            </Text>
          ) : null}
        </>
      ) : null}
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
  older: { marginTop: SPACING.md },
});
