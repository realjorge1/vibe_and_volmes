import { formatDate } from '../utils/formatters';
import { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { ZoomIn, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import type { ChartRow } from '../types/calendar';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useMusicStore } from '../store/musicStore';
import { useCalendarStore } from '../store/calendarStore';
import { useLabelStore } from '../store/labelStore';
import { hottestRival } from '../systems/drama/publish';
import { saveProgress } from '../systems/persistence';
import { chartCard } from '../systems/share/shareCards';
import { openShareCard } from '../store/shareStore';
import { celebrateNumberOne } from '../systems/stardom/milestoneTick';
import { ceremonyEnter, ceremonySpring, useCountUp } from '../components/ceremony/motion';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { Card } from '../components/ui/Card';
import { RuleLabel } from '../components/ui/RuleLabel';
import { Text } from '../components/ui/Typography';
import { ChartBreakdown } from '../components/music/ChartBreakdown';
import { chartVerdict, movement as readMovement, type MoveKind } from '../systems/charts/chartRead';
import { Button } from '../components/ui/Button';
import { Orb3D } from '../components/fx/Orb3D';
import { ArtistPortrait } from '../components/look/ArtistPortrait';
import { Avatar as PhoneAvatar } from '../components/phone/Avatar';
import { formatStreams } from '../utils/statHelpers';
import { COLORS, GRADIENTS, RADIUS, SPACING, withAlpha } from '../constants/theme';

/** The colour a move is shown in. The words come from `systems/charts/chartRead`. */
const MOVE_COLOR: Record<MoveKind, string> = {
  new: COLORS.accent,
  up: COLORS.positive,
  down: COLORS.negative,
  same: COLORS.textMuted,
};

function movement(row: { pos: number; lastPos: number | null }): { text: string; color: string } {
  const move = readMovement(row.pos, row.lastPos);
  return { text: move.text, color: MOVE_COLOR[move.kind] };
}

/**
 * The chart: the artist's songs among the world's. On chart day the
 * artist's positions start face down — tap to see where they landed.
 */
export default function ChartModal() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const chart = useCalendarStore((s) => s.chart);
  const chartDay = useCalendarStore((s) => s.chartDay);
  const history = useMusicStore((s) => s.chartHistory);
  const contract = useLabelStore((s) => s.contract);
  const pendingReveal = !!chartDay && !chartDay.seen && chartDay.week === week;
  const [revealed, setRevealed] = useState(!pendingReveal);
  /** Revealed by the player just now: the positions land one by one. */
  const [justRevealed, setJustRevealed] = useState(false);
  /** The song whose "why it charted" reading is open, if any. */
  const [explain, setExplain] = useState<string | null>(null);
  if (!player) return null;

  const mine = history
    .filter((e) => e.week === week)
    .sort((a, b) => a.position - b.position)
    .filter((e, i, all) => all.findIndex((x) => x.trackId === e.trackId) === i);
  const lastPos = (trackId: string) => history.find((e) => e.week === week - 1 && e.trackId === trackId)?.position ?? null;
  const rival = hottestRival();
  const rivalRow = chart?.rows.find((r) => r.isRival) ?? null;
  const best = mine[0];

  const reveal = () => {
    setRevealed(true);
    setJustRevealed(true);
    useCalendarStore.getState().markChartDaySeen();
    saveProgress();
    // A first number one gets its own moment, once the numbers have landed.
    const top = mine[0];
    if (top && top.position === 1) {
      setTimeout(() => celebrateNumberOne(top.trackId, top.trackTitle), justRevealDelay(mine.length) + 700);
    }
  };

  const verdict = best ? chartVerdict(best.position, lastPos(best.trackId)) : null;

  return (
    <Screen scroll tint={COLORS.accent}>
      <ScreenHeader
        eyebrow={`THE CHART · ${formatDate(week).toUpperCase()}`}
        title={pendingReveal && !revealed ? 'Chart day' : 'The Hot 100'}
        subtitle="Your songs against everyone else’s."
        accent={COLORS.accent}
        right={<Orb3D size={52} color={COLORS.accent} icon="stats-chart" />}
      />

      {mine.length > 0 ? (
        <>
          <RuleLabel color={COLORS.primary}>YOUR SONGS THIS MONTH</RuleLabel>
          {mine.map((e, i) => {
            const last = lastPos(e.trackId);
            const m = movement({ pos: e.position, lastPos: last });
            // Why it landed there is recorded with the entry; tapping the song
            // opens it. Older saves have no reading, so there's nothing to open.
            const why = e.factors ?? null;
            const open = why !== null && revealed && explain === e.trackId;
            return (
              <Card key={e.trackId} accent={COLORS.primary}>
                <Pressable
                  onPress={why && revealed ? () => setExplain(open ? null : e.trackId) : undefined}
                  accessibilityRole={why && revealed ? 'button' : undefined}
                  accessibilityLabel={why && revealed ? `${e.trackTitle}: why it charted at ${e.position}` : undefined}
                >
                  <View style={styles.row}>
                    <View style={styles.posBox}>
                      {revealed ? (
                        <LandingPosition pos={e.position} from={last ?? 100} delay={i * STAGGER} animate={justRevealed} />
                      ) : (
                        <Ionicons name="help" size={30} color={COLORS.textMuted} />
                      )}
                    </View>
                    <View style={styles.flex}>
                      <Text variant="subheading" numberOfLines={1}>
                        {e.trackTitle}
                      </Text>
                      {revealed ? (
                        <Text variant="caption" color={m.color} style={styles.small}>
                          {`${m.text === 'NEW' ? 'New entry' : m.text === '=' ? 'Same spot' : m.text} · ${formatStreams(e.streams)} streams`}
                        </Text>
                      ) : (
                        <Text variant="caption" muted style={styles.small}>
                          {last !== null ? `Last month: #${last}` : 'First month on the chart'}
                        </Text>
                      )}
                    </View>
                    {why && revealed ? (
                      <Ionicons
                        name={open ? 'chevron-up' : 'help-circle-outline'}
                        size={20}
                        color={COLORS.textSecondary}
                      />
                    ) : null}
                  </View>
                </Pressable>
                {open && why ? (
                  <View style={styles.why}>
                    <ChartBreakdown
                      factors={why}
                      score={e.score}
                      position={e.position}
                      beatenBy={e.beatenBy}
                    />
                  </View>
                ) : null}
              </Card>
            );
          })}
          {!revealed ? (
            <Button label="Reveal" icon="eye" variant="brand" size="lg" onPress={reveal} fullWidth />
          ) : verdict ? (
            <Animated.View
              entering={justRevealed ? ceremonyEnter(ZoomIn.delay(justRevealDelay(mine.length)).springify().damping(12)) : undefined}
              style={styles.verdict}
            >
              <LinearGradient
                colors={best && best.position === 1 ? GRADIENTS.gold : [withAlpha(COLORS.primary, 0.25), 'rgba(255,255,255,0.02)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text variant="title" center color={best && best.position === 1 ? '#2A1A00' : COLORS.text}>
                {verdict}
              </Text>
              {rival && rivalRow ? (
                <Text variant="caption" center color={best && best.position === 1 ? '#3A2600' : COLORS.textSecondary} style={styles.small}>
                  {best && best.position < rivalRow.pos
                    ? `${rival.name} sits at #${rivalRow.pos}. You're ahead.`
                    : `${rival.name} sits at #${rivalRow.pos}. They're ahead. For now.`}
                </Text>
              ) : null}
              {best && best.position <= 10 && contract ? (
                <Text variant="caption" center color={best.position === 1 ? '#3A2600' : COLORS.textSecondary} style={styles.small}>
                  Your label: “call me.”
                </Text>
              ) : null}
            </Animated.View>
          ) : null}
          {revealed && best ? (
            <Button
              label={best.position === 1 ? 'Share the number one' : `Share #${best.position}`}
              icon="share-social"
              variant="secondary"
              fullWidth
              onPress={() => openShareCard(chartCard(player.artistName, best.trackTitle, best.position, week, best.streams))}
              style={styles.share}
            />
          ) : null}
        </>
      ) : (
        <Text variant="caption" muted center style={styles.small}>
          Nothing of yours is charting this week.
        </Text>
      )}

      {revealed ? (
        <>
          <RuleLabel>THE TOP TEN</RuleLabel>
          {!chart ? (
            <Text variant="caption" muted center>
              The chart turns over when the week does.
            </Text>
          ) : (
            <>
              {/* Chart day is the reveal. The whole hundred lives on Billboard. */}
              <View style={styles.board}>
                {chart.rows.slice(0, 10).map((r) => (
                  <BoardRow key={`${r.pos}-${r.title}`} row={r} rivalId={rival?.id ?? null} />
                ))}
              </View>
              <Button
                label={`See all ${chart.rows.length} on Billboard`}
                icon="arrow-forward"
                variant="secondary"
                fullWidth
                onPress={() => router.push('/billboard')}
                style={styles.share}
              />
            </>
          )}
        </>
      ) : null}
    </Screen>
  );
}

/** Gap between songs as the positions land. */
const STAGGER = 380;
/** When the last song has landed: the verdict comes in after it. */
function justRevealDelay(songs: number): number {
  return Math.max(0, songs - 1) * STAGGER + 950;
}

/** A chart position counting down from last week's to this week's, then settling. */
function LandingPosition({ pos, from, delay, animate }: { pos: number; from: number; delay: number; animate: boolean }) {
  const shown = useCountUp(pos, 850, delay, animate ? Math.max(pos, from) : pos);
  const s = useSharedValue(animate ? 0.82 : 1);
  useEffect(() => {
    if (animate) s.value = ceremonySpring(1, delay + 850, { damping: 9, stiffness: 260 });
  }, [animate, delay, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={st}>
      <Text variant="display" style={styles.pos}>
        {`#${Math.round(shown)}`}
      </Text>
    </Animated.View>
  );
}

function BoardRow({ row, rivalId }: { row: ChartRow; rivalId: string | null }) {
  const m = movement(row);
  const tint = row.isPlayer ? COLORS.primary : row.isRival ? COLORS.negative : null;
  return (
    <View style={[styles.boardRow, tint ? { backgroundColor: withAlpha(tint, 0.14), borderColor: withAlpha(tint, 0.4) } : null]}>
      <Text variant="subheading" style={styles.boardPos}>
        {row.pos}
      </Text>
      <Text variant="label" color={m.color} style={styles.boardMove}>
        {m.text}
      </Text>
      {/* Who it is: the artist's own face on their rows, the rival's on theirs. */}
      {row.isPlayer ? (
        <ArtistPortrait size={28} shape="rounded" radius={8} />
      ) : row.isRival && rivalId ? (
        <PhoneAvatar id={`artist-${rivalId}`} name={row.artist} size={28} shape="rounded" />
      ) : (
        <View style={styles.thumb}>
          <Ionicons name="musical-note" size={13} color={COLORS.textMuted} />
        </View>
      )}
      <View style={styles.flex}>
        <Text variant="body" weight="semibold" numberOfLines={1}>
          {row.title}
        </Text>
        <Text variant="caption" color={tint ?? COLORS.textMuted} numberOfLines={1}>
          {row.isRival ? `${row.artist} · your rival` : row.artist}
        </Text>
      </View>
      <Text variant="caption" muted>
        {`${row.weeksOn} wk`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  share: { marginTop: SPACING.md },
  flex: { flex: 1 },
  why: { marginTop: SPACING.md },
  small: { marginTop: 4, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.base },
  posBox: { width: 72, alignItems: 'center', justifyContent: 'center' },
  pos: { fontSize: 30, lineHeight: 36 },
  verdict: {
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  board: { gap: 4 },
  boardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: 7,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.sm + 2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  boardPos: { width: 28, textAlign: 'center' },
  thumb: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardMove: { width: 34, fontSize: 9.5 },
});
