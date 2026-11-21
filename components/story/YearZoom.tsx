import { formatDate, monthOfYear } from '../../utils/formatters';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../store/gameStore';
import { useCalendarStore } from '../../store/calendarStore';
import { useMusicStore } from '../../store/musicStore';
import { usePlayerStore } from '../../store/playerStore';
import { CALENDAR, careerYear, yearWeek } from '../../systems/calendar/calendar';
import { slotLabel } from '../../systems/calendar/festivalEngine';
import { awardCard } from '../../systems/share/shareCards';
import { openShareCard } from '../../store/shareStore';
import { WEEKS_PER_YEAR } from '../../constants/gameConfig';
import { formatStreams } from '../../utils/statHelpers';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Grid } from '../ui/Grid';
import { ListGroup } from '../ui/ListGroup';
import { RuleLabel } from '../ui/RuleLabel';
import { Text } from '../ui/Typography';
import { PressableScale } from '../ui/PressableScale';

type Glyph = keyof typeof Ionicons.glyphMap;

const MARKS: Record<number, { icon: string; label: string; color: string }> = {
  1: { icon: 'gift', label: 'Wrapped', color: COLORS.secondary },
  [CALENDAR.lineup]: { icon: 'megaphone', label: 'Lineup', color: '#FF8A3D' },
  [CALENDAR.festival]: { icon: 'sunny', label: 'Festival', color: '#FF8A3D' },
  [CALENDAR.nominations]: { icon: 'ribbon', label: 'Noms', color: COLORS.gold },
  [CALENDAR.awards]: { icon: 'trophy', label: 'Awards', color: COLORS.gold },
  [CALENDAR.holidayStart]: { icon: 'snow', label: 'Holidays', color: COLORS.accent },
};

/**
 * Story · This year: the music year at a glance (where you are in it and
 * what it holds), the trophies, the festivals, and every Wrapped so far.
 */
export function YearZoom() {
  const router = useRouter();
  const week = useGameStore((s) => s.week);
  const artist = usePlayerStore((s) => s.player?.artistName ?? '');
  const festival = useCalendarStore((s) => s.festival);
  const awards = useCalendarStore((s) => s.awards);
  const awardHistory = useCalendarStore((s) => s.awardHistory);
  const festivalHistory = useCalendarStore((s) => s.festivalHistory);
  const wrappedHistory = useCalendarStore((s) => s.wrappedHistory);
  const holidaySongs = useMusicStore((s) => s.discography.filter((t) => t.seasonal === 'holiday').length);
  const yw = yearWeek(week);
  const year = careerYear(week);
  const trophies = awardHistory.filter((a) => a.won);
  const myNoms = awards?.nominations.filter((n) => n.nominees.some((x) => x.isPlayer)) ?? [];

  return (
    <View>
      <RuleLabel color={'#FF8A3D'}>{`YEAR ${year} · ${monthOfYear(yw).toUpperCase()}`}</RuleLabel>
      <Grid columns={6} gap={6}>
        {Array.from({ length: WEEKS_PER_YEAR }, (_, k) => k + 1).map((w) => {
          const mark = MARKS[w] ?? (w > CALENDAR.holidayStart ? { icon: 'snow', label: '', color: COLORS.accent } : null);
          const now = w === yw;
          const past = w < yw;
          return (
            <View
              key={w}
              style={[styles.cell, mark && { backgroundColor: withAlpha(mark.color, past ? 0.06 : 0.14) }, now && styles.cellNow]}
            >
              <Text variant="label" color={now ? COLORS.text : past ? COLORS.textDisabled : COLORS.textMuted}>
                {w}
              </Text>
              {mark ? <Ionicons name={mark.icon as Glyph} size={14} color={past ? COLORS.textDisabled : mark.color} /> : <View style={styles.iconSpace} />}
              <Text variant="label" color={past ? COLORS.textDisabled : COLORS.textSecondary} numberOfLines={1} style={styles.cellLabel}>
                {mark?.label ?? ''}
              </Text>
            </View>
          );
        })}
      </Grid>
      <Text variant="caption" muted center style={styles.lead}>
        Every year has the same big nights. Plan for them.
      </Text>

      <RuleLabel color={'#FF8A3D'}>THIS YEAR</RuleLabel>
      <ListGroup>
        <PressableScale onPress={() => router.push('/lineup-modal')} style={styles.row}>
          <Ionicons name="sunny" size={18} color={'#FF8A3D'} />
          <Text variant="body" style={styles.flex}>
            {festival && festival.year === year ? festival.name : 'Festival'}
          </Text>
          <Text variant="caption" muted>
            {!festival || festival.year !== year
              ? `Lineup in ${monthOfYear(CALENDAR.lineup)}`
              : !festival.slot
                ? 'Not on the poster'
                : festival.played
                  ? `Played · ${festival.score}/100`
                  : festival.accepted === null
                    ? `${slotLabel(festival.slot)} · answer`
                    : festival.accepted
                      ? `${slotLabel(festival.slot)} · ${formatDate(festival.week)}`
                      : 'Passed'}
          </Text>
        </PressableScale>
        <PressableScale onPress={() => router.push('/awards-modal')} style={styles.row}>
          <Ionicons name="trophy" size={18} color={COLORS.gold} />
          <Text variant="body" style={styles.flex}>
            The Meridians
          </Text>
          <Text variant="caption" muted>
            {!awards || awards.year !== year
              ? `Nominations in ${monthOfYear(CALENDAR.nominations)}`
              : awards.resolved
                ? `${(awards.results ?? []).filter((r) => r.playerWon).length} won`
                : myNoms.length > 0
                  ? `${myNoms.length} nomination${myNoms.length === 1 ? '' : 's'}`
                  : 'Not nominated'}
          </Text>
        </PressableScale>
        <View style={styles.row}>
          <Ionicons name="snow" size={18} color={COLORS.accent} />
          <Text variant="body" style={styles.flex}>
            Holiday songs
          </Text>
          <Text variant="caption" muted>
            {holidaySongs > 0 ? `${holidaySongs} in rotation every December` : 'None yet'}
          </Text>
        </View>
      </ListGroup>

      {trophies.length > 0 ? (
        <>
          <RuleLabel color={COLORS.gold}>{`TROPHIES · ${trophies.length}`}</RuleLabel>
          <ListGroup>
            {trophies.map((t, i) => (
              <PressableScale key={`${t.year}-${t.category}-${i}`} onPress={() => openShareCard(awardCard(artist, t))} style={styles.row}>
                <Ionicons name="trophy" size={16} color={COLORS.gold} />
                <View style={styles.flex}>
                  <Text variant="body">{t.label}</Text>
                  <Text variant="caption" muted>
                    {`Year ${t.year}${t.work ? ` · "${t.work}"` : ''}`}
                  </Text>
                </View>
                <Ionicons name="share-social-outline" size={16} color={COLORS.textMuted} />
              </PressableScale>
            ))}
          </ListGroup>
        </>
      ) : null}

      {festivalHistory.length > 0 ? (
        <>
          <RuleLabel color={'#FF8A3D'}>FESTIVALS</RuleLabel>
          <ListGroup>
            {festivalHistory.map((f) => (
              <View key={`${f.year}-${f.name}`} style={styles.row}>
                <Ionicons name="sunny" size={16} color={'#FF8A3D'} />
                <Text variant="body" style={styles.flex}>
                  {`${f.name} · ${slotLabel(f.slot)}`}
                </Text>
                <Text variant="caption" muted>
                  {`Year ${f.year} · ${f.score}/100`}
                </Text>
              </View>
            ))}
          </ListGroup>
        </>
      ) : null}

      <RuleLabel color={COLORS.secondary}>WRAPPED</RuleLabel>
      {wrappedHistory.length === 0 ? (
        <Text variant="caption" muted center>
          Your first Wrapped arrives when your first year ends.
        </Text>
      ) : (
        <ListGroup>
          {wrappedHistory.map((w) => (
            <PressableScale
              key={w.year}
              onPress={() => router.push({ pathname: '/wrapped-modal', params: { year: String(w.year) } })}
              style={styles.row}
            >
              <Ionicons name="gift" size={16} color={COLORS.secondary} />
              <Text variant="subheading" style={styles.flex}>
                {`Year ${w.year}`}
              </Text>
              <Text variant="caption" muted numberOfLines={1} style={styles.wrapLine}>
                {`${formatStreams(w.streams)} streams${w.topSong ? ` · "${w.topSong.title}"` : ''}`}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={COLORS.textMuted} />
            </PressableScale>
          ))}
        </ListGroup>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  lead: { marginTop: SPACING.sm },
  cell: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    paddingVertical: 6,
    gap: 3,
  },
  cellNow: { borderColor: COLORS.text, borderWidth: 1.5 },
  cellLabel: { fontSize: 8 },
  iconSpace: { height: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2 },
  wrapLine: { maxWidth: '55%' },
});
