import { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import type { ArtistChartRow, BillboardRow } from '../types/billboard';
import type { Npc } from '../types/world';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useMusicStore } from '../store/musicStore';
import { useCalendarStore } from '../store/calendarStore';
import { useWorldStore } from '../store/worldStore';
import {
  allRuns,
  careerChartLine,
  chartHeadline,
  chartRun,
  honors,
  mine,
  readArtistChart,
  readChart,
  runSummary,
} from '../systems/charts/billboard';
import { formatDate } from '../utils/formatters';
import { Page } from '../components/kit/Page';
import { SectionHeader } from '../components/kit/SectionHeader';
import { Surface, SurfaceButton } from '../components/kit/Surface';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { SegmentedControl, type Segment } from '../components/ui/SegmentedControl';
import { ChartMasthead, HonorsStrip } from '../components/charts/ChartMasthead';
import { ArtistRowItem, ChartRowItem } from '../components/charts/ChartRowItem';
import { RunSheet } from '../components/charts/RunSheet';
import { COLORS, FONTS, RADIUS, SPACING } from '../constants/theme';

type Tab = 'hot100' | 'artists' | 'runs';

const SEGMENTS: readonly Segment<Tab>[] = [
  { key: 'hot100', label: 'Hot 100' },
  { key: 'artists', label: 'Artists' },
  { key: 'runs', label: 'Your runs' },
];

/** How much of the hundred is drawn before the "show the rest" step. */
const FIRST_PAGE = 40;

/**
 * THE CHART, AS A PLACE YOU CAN GO.
 *
 * The chart used to exist only as a modal that appeared on chart day and was
 * gone again — which meant the single number a music career is actually
 * measured by was something the player could not look up. This is the chart
 * as a destination: the whole hundred, the week's honours, who is biggest
 * right now, and every run the artist has ever had.
 *
 * Everything on screen is derived by `systems/charts/billboard` from the
 * board the simulation already keeps, so nothing here can disagree with what
 * the game recorded.
 */
export default function Billboard() {
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const board = useCalendarStore((s) => s.chart);
  const history = useMusicStore((s) => s.chartHistory);
  const world = useWorldStore((s) => s.world);
  const [tab, setTab] = useState<Tab>('hot100');
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<BillboardRow | null>(null);

  const rows = useMemo(() => readChart(board), [board]);
  const ours = useMemo(() => mine(rows), [rows]);
  const week1 = useMemo(() => honors(rows), [rows]);
  const runs = useMemo(() => allRuns(history, week), [history, week]);

  const artists = useMemo(() => {
    if (rows.length === 0) return [];
    const reach = new Map<string, { followers: number; npcId?: string }>();
    for (const npc of Object.values(world?.npcs ?? {}) as Npc[]) {
      if (npc.role === 'artist' && npc.active) reach.set(npc.name, { followers: npc.social.followers, npcId: npc.id });
    }
    if (player) reach.set(player.artistName, { followers: player.stats.fans });
    return readArtistChart({ rows, playerName: player?.artistName ?? '', reach });
  }, [rows, world, player]);

  if (!player) return null;

  const openRun = open?.trackId ? chartRun(history, open.trackId, week) : null;

  const shown = all ? rows : rows.slice(0, FIRST_PAGE);
  const header = <ChartMasthead dateLine={formatDate(week)} headline={chartHeadline(rows)} />;

  return (
    <>
      <Page title="Billboard" back>
        {header}

        {rows.length === 0 ? (
          <Surface tone="flat" radius={RADIUS.lg} style={styles.empty}>
            <Text style={styles.emptyTitle}>The chart hasn’t turned over yet.</Text>
            <Text style={styles.emptyBody}>
              Release something and let a month pass. The week it charts, this page fills with the
              hundred records you’re up against.
            </Text>
          </Surface>
        ) : (
          <>
            <SegmentedControl segments={SEGMENTS} value={tab} onChange={setTab} style={styles.tabs} />

            {tab === 'hot100' ? (
              <>
                <HonorsStrip honors={week1} onPress={setOpen} />
                {ours.length > 0 ? (
                  <>
                    <SectionHeader title="Yours this week" meta={`${ours.length} on the chart`} />
                    {ours.map((r) => (
                      <ChartRowItem key={r.key} row={r} onPress={() => setOpen(r)} />
                    ))}
                  </>
                ) : null}
                <SectionHeader title="The Hot 100" meta={`${rows.length} records`} />
                {shown.map((r) => (
                  <ChartRowItem key={r.key} row={r} onPress={() => setOpen(r)} />
                ))}
                {!all && rows.length > FIRST_PAGE ? (
                  <Button
                    label={`Show the other ${rows.length - FIRST_PAGE}`}
                    icon="chevron-down"
                    variant="secondary"
                    fullWidth
                    onPress={() => setAll(true)}
                    style={styles.more}
                  />
                ) : null}
              </>
            ) : null}

            {tab === 'artists' ? (
              <>
                <Text style={styles.note}>
                  Standing is earned from the chart itself: a number one is worth a hundred points,
                  a top ten about eighty, a fifty about twenty-five. Reach keeps a big name on the
                  table the week they have nothing out.
                </Text>
                {artists.slice(0, all ? artists.length : FIRST_PAGE).map((a: ArtistChartRow) => (
                  <ArtistRowItem key={a.key} row={a} />
                ))}
                {!all && artists.length > FIRST_PAGE ? (
                  <Button
                    label={`Show the other ${artists.length - FIRST_PAGE}`}
                    icon="chevron-down"
                    variant="secondary"
                    fullWidth
                    onPress={() => setAll(true)}
                    style={styles.more}
                  />
                ) : null}
              </>
            ) : null}

            {tab === 'runs' ? (
              <>
                {runs.length === 0 ? (
                  <Surface tone="flat" radius={RADIUS.lg} style={styles.empty}>
                    <Text style={styles.emptyTitle}>Nothing of yours has charted yet.</Text>
                    <Text style={styles.emptyBody}>
                      Every record that makes the hundred keeps its run here — where it came in,
                      what it peaked at, how long it held.
                    </Text>
                  </Surface>
                ) : (
                  <>
                    <Text style={styles.career}>{careerChartLine(runs)}</Text>
                    {runs.map((run) => {
                      const row = rows.find((r) => r.trackId === run.trackId);
                      // Off the chart now: the sheet reads `run.current` (null)
                      // for "this week", so the rank here is never shown as one.
                      const target: BillboardRow = row ?? {
                        key: `t:${run.trackId}`,
                        rank: run.peak,
                        title: run.title,
                        artist: player.artistName,
                        last: null,
                        peak: run.peak,
                        weeks: run.weeksOn,
                        isPlayer: true,
                        isRival: false,
                        bullets: [],
                        trackId: run.trackId,
                      };
                      return (
                        <SurfaceButton
                          key={run.trackId}
                          tone={run.peak === 1 ? 'raised' : 'flat'}
                          tint={run.peak <= 10 ? COLORS.gold : undefined}
                          tintStrength={0.12}
                          radius={RADIUS.lg}
                          onPress={() => setOpen(target)}
                          accessibilityLabel={`${run.title}. ${runSummary(run)} See the run.`}
                          style={styles.run}
                        >
                          <View style={styles.runHead}>
                            <Text numberOfLines={1} style={styles.runTitle}>
                              {run.title}
                            </Text>
                            <Text style={styles.runPeak}>{`PEAK ${run.peak}`}</Text>
                          </View>
                          <Text style={styles.runLine}>{runSummary(run)}</Text>
                          <Text style={styles.runOpen}>{run.current === null ? 'Off the chart · see the run' : `Now at ${run.current} · see the run`}</Text>
                        </SurfaceButton>
                      );
                    })}
                  </>
                )}
              </>
            ) : null}
          </>
        )}
      </Page>

      <RunSheet
        visible={open !== null}
        onClose={() => setOpen(null)}
        row={open}
        run={openRun}
        history={history}
      />
    </>
  );
}

const styles = StyleSheet.create({
  tabs: { marginBottom: SPACING.base },
  note: { color: COLORS.textMuted, fontFamily: FONTS.families.body['400'], fontSize: 12.5, lineHeight: 18, marginBottom: SPACING.md },

  empty: { padding: SPACING.lg, marginTop: SPACING.sm },
  emptyTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 17, lineHeight: 23 },
  emptyBody: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 14, lineHeight: 21, marginTop: SPACING.sm },

  more: { marginTop: SPACING.sm },

  career: { color: COLORS.gold, fontFamily: FONTS.families.body['700'], fontSize: 16, lineHeight: 22, marginBottom: SPACING.base },
  run: { padding: SPACING.base, marginBottom: SPACING.sm },
  runHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  runTitle: { flex: 1, color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 16, lineHeight: 21 },
  runPeak: { color: COLORS.gold, fontFamily: FONTS.families.body['800'], fontSize: 11, lineHeight: 15, letterSpacing: 0.6 },
  runLine: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  runOpen: { color: COLORS.primaryLight, fontFamily: FONTS.families.body['700'], fontSize: 13, lineHeight: 18, marginTop: SPACING.sm },
});
