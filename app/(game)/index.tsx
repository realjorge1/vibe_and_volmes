import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated from 'react-native-reanimated';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useIdentityStore } from '../../store/identityStore';
import { useProgressionStore } from '../../store/progressionStore';
import { useCareerStore } from '../../store/careerStore';
import { useStatusStore } from '../../store/statusStore';
import { useWeekEngine } from '../../hooks/useWeekEngine';
import { useDeckAlerts } from '../../hooks/useDeckAlerts';
import { useCondition } from '../../hooks/useCondition';
import { useNextMoves } from '../../hooks/useNextMoves';
import { NextMoveGrid } from '../../components/home/NextMoveGrid';
import { useUpcoming, whenLabel } from '../../hooks/useUpcoming';
import { Hint } from '../../components/ui/Hint';
import { Text } from '../../components/ui/Typography';
import { AdvanceBar, useAdvanceGate } from '../../components/home/AdvanceBar';
import { MonthBanner, type NextUp } from '../../components/home/MonthBanner';
import { InboxSheet } from '../../components/home/InboxSheet';
import { MonthRecap } from '../../components/home/MonthRecap';
import { DecisionSheet } from '../../components/deck/DecisionSheet';
import { Page } from '../../components/kit/Page';
import { AvatarRing } from '../../components/kit/AvatarRing';
import { ProgressBar, StatTile } from '../../components/kit/Bits';
import { GlossIcon, Icon } from '../../components/kit/Icon';
import { HeaderButton } from '../../components/kit/AppHeader';
import { SectionHeader } from '../../components/kit/SectionHeader';
import { energyColor } from '../../components/game/HudBar';
import { useCurrentLook } from '../../components/look/ArtistPortrait';
import { CountUp } from '../../components/motion/CountUp';
import { useReaction } from '../../components/motion/gameMotion';
import { ageAtWeek } from '../../systems/life/age';
import { getHome } from '../../data/life/homes';
import { portraitGrade } from '../../systems/look/condition';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { effectTone, statSnapshot, type StatSnapshot } from '../../systems/events/effects';
import { checkWeeklyNow } from '../../systems/identity/identityTick';
import { levelProgress } from '../../constants/progression';
import { formatFanCount, formatMoney } from '../../utils/statHelpers';
import { COLORS, FONTS, SPACING, withAlpha } from '../../constants/theme';
import type { EventHistoryEntry, GameEvent } from '../../types/events';

const fansText = (n: number) => formatFanCount(Math.max(0, n));
const moneyText = (n: number) => formatMoney(n);
const fansDelta = (d: number) => `${d > 0 ? '+' : '−'}${formatFanCount(Math.abs(d))}`;
const moneyDelta = (d: number) => `${d > 0 ? '+' : '−'}${formatMoney(Math.abs(d))}`;
const repText = (n: number) => `${Math.round(n)}%`;
const repDelta = (d: number) => `${d > 0 ? '+' : '−'}${Math.abs(Math.round(d))}`;

/**
 * Home: who the artist is right now (the face in its ring, the name, the
 * level), the three numbers that matter, this month's decision on a photo
 * banner, the quick ways into the rest of the game, and the one button that
 * moves time.
 *
 * Tapping the banner opens the decision over Home, and the outcome lands
 * right there. The numbers wait under it and count when it closes, and the
 * face reacts to how it went.
 */
export default function Home() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const thisMonth = useGameStore((s) => s.lastWeekSummary);
  const wants = useIdentityStore((s) => s.wants);
  const xp = useProgressionStore((s) => s.xp);
  const debt = useCareerStore((s) => s.economy.debt);
  const homeId = useStatusStore((s) => s.homeId) ?? 'shared-apartment';
  const alerts = useDeckAlerts();
  const upcoming = useUpcoming();
  const condition = useCondition();
  const look = useCurrentLook();
  const locked = useAdvanceGate().locked;
  const { currentEvent, availableChoices, lockedChoices, choose, finishWeek, eventsThisWeek, eventNumber, pendingCount } =
    useWeekEngine();
  const { style: reactionStyle, play: react } = useReaction();
  const { moves, snapshot: moveSnapshot } = useNextMoves();
  const [inbox, setInbox] = useState(false);
  // What the month just did, shown once, right after the clock moves.
  const [recap, setRecap] = useState<{ fans: number; money: number } | null>(null);

  const statsAtOpen = useRef<StatSnapshot | null>(null);

  // What arrives after the first frame arrived because of the player, and may move in.
  const [live, setLive] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLive(true), 0);
    return () => clearTimeout(t);
  }, []);

  // The banner under the sheet stays as it was while the sheet is up (a
  // snapshot taken as it opens), and catches up when it closes, so the next
  // decision is dealt where you can see it.
  const now: TableState = { event: currentEvent, index: eventNumber, total: eventsThisWeek, pending: pendingCount, done: thisMonth };
  const [frozen, setFrozen] = useState<TableState | null>(null);
  const sheetOpen = frozen !== null;
  const table = frozen ?? now;

  // Home coming into view starts (or advances) this real week's challenge,
  // so its progress counts from before the player does anything.
  useFocusEffect(
    useCallback(() => {
      checkWeeklyNow();
    }, [])
  );

  const openSheet = () => {
    statsAtOpen.current = statSnapshot();
    setFrozen(now);
  };

  const closeSheet = useCallback(() => {
    setFrozen(null);
    const before = statsAtOpen.current;
    statsAtOpen.current = null;
    if (before) react(effectTone(before, statSnapshot()));
  }, [react]);

  const onAdvance = useCallback(() => {
    const before = statSnapshot();
    if (!finishWeek()) return;
    const after = statSnapshot();
    react(effectTone(before, after));
    setRecap({
      fans: Math.round((after.fans ?? 0) - (before.fans ?? 0)),
      money: Math.round((after.money ?? 0) - (before.money ?? 0)),
    });
  }, [finishWeek, react]);

  const nextItem = upcoming[0];
  const next: NextUp = useMemo(
    () =>
      nextItem
        ? {
            title: nextItem.title,
            where: nextItem.sub,
            when: whenLabel(nextItem.inWeeks, nextItem.week, nextItem.live),
            photo: pickPhoto(nextItem.art, `next:${nextItem.id}`, { orientation: 'landscape' }),
            onPress: nextItem.onPress ?? (() => router.push('/events')),
          }
        : {
            title: 'Month handled',
            where: 'Time moves when you’re ready',
            when: 'This month',
            photo: pickPhoto(['stage', 'crowd'], 'next:none', { orientation: 'landscape' }),
            onPress: () => router.push('/events'),
          },
    [nextItem, router]
  );

  if (!player) return null;

  const prog = levelProgress(xp);
  const age = ageAtWeek(player.startAge, week);
  const energy = Math.round(player.stats.energy);
  const netWorth = player.money - debt;
  const badge = alerts.length;

  const header = (
    <View style={styles.header}>
      <GlossIcon name="mci:waveform" size={30} color={COLORS.primaryLight} pad={0.1} />
      <View style={styles.when}>
        <Text numberOfLines={1} style={styles.date}>
          {`Age ${age}`}
        </Text>
        <Text numberOfLines={1} style={styles.place}>
          {getHome(homeId).label}
        </Text>
      </View>
      <Pressable
        onPress={() => router.push('/profile')}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`${energy} percent energy`}
        style={[styles.energy, { backgroundColor: withAlpha(energyColor(energy), 0.14) }]}
      >
        <Icon name="flash" size={14} color={energyColor(energy)} />
        <Text style={[styles.energyText, { color: energyColor(energy) }]}>{energy}</Text>
      </Pressable>
      <HeaderButton icon="notifications" label={badge > 0 ? `${badge} things need you` : 'Needs you'} badge={badge} onPress={() => setInbox(true)} />
    </View>
  );

  return (
    <>
      <Page
        title="Home"
        header={header}
        inTabs
        footer={<AdvanceBar pendingCount={pendingCount} onAdvance={onAdvance} onJumpToDecision={openSheet} />}
      >
        <Hint screen="deck" pendingCount={table.pending} style={styles.hint} />

        {/* Who you are: the face, the name, the level. */}
        <View style={styles.profile}>
          <Animated.View style={reactionStyle}>
            <AvatarRing
              size={92}
              crown={false}
              grade={portraitGrade(condition, !!look?.real)}
              onPress={() => router.push('/profile')}
              accessibilityLabel={`${player.artistName}: your profile`}
            />
          </Animated.View>
          <View style={styles.who}>
            <View style={styles.nameRow}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.name}>
                {player.artistName}
              </Text>
              <Icon name="star" size={18} color={COLORS.gold} />
            </View>
            <Text style={styles.level}>{`Lv. ${prog.level}`}</Text>
            <ProgressBar value={prog.ratio} style={styles.xpBar} />
            <Text style={styles.xp}>
              {prog.ratio >= 1 && prog.span <= 1
                ? `${Math.round(xp).toLocaleString('en-US')} XP · max level`
                : `${Math.max(0, Math.round(prog.intoLevel)).toLocaleString('en-US')} / ${Math.round(prog.span).toLocaleString('en-US')} XP`}
            </Text>
          </View>
        </View>

        {/* The three numbers. */}
        <View style={styles.tiles}>
          <StatTile
            icon="people"
            color={COLORS.accent}
            label="Fans"
            value={fansText(player.stats.fans)}
            valueNode={<CountUp value={player.stats.fans} format={fansText} formatDelta={fansDelta} hold={sheetOpen} style={styles.tileValue} />}
            onPress={() => router.push('/stats')}
          />
          <StatTile
            icon="trophy"
            color={COLORS.gold}
            label="Net Worth"
            value={moneyText(netWorth)}
            valueNode={<CountUp value={netWorth} format={moneyText} formatDelta={moneyDelta} hold={sheetOpen} style={styles.tileValue} />}
            onPress={() => router.push('/stats')}
          />
          <StatTile
            icon="star"
            color={COLORS.gold}
            label="Reputation"
            value={`${Math.round(player.stats.reputation)}%`}
            valueNode={
              <CountUp
                value={player.stats.reputation}
                format={repText}
                formatDelta={repDelta}
                hold={sheetOpen}
                style={styles.tileValue}
              />
            }
            onPress={() => router.push({ pathname: '/stats', params: { tab: 'audience' } })}
          />
        </View>

        {/* This month: the decision on the table, or what's next. */}
        <MonthBanner
          event={table.event}
          index={table.index}
          total={table.total}
          next={next}
          locked={locked}
          onOpen={openSheet}
          live={live}
        />

        {/* The month's options, each saying what is actually going on. */}
        <SectionHeader title="Your next move" />
        <NextMoveGrid moves={moves} snapshot={moveSnapshot} />
      </Page>

      <DecisionSheet
        visible={sheetOpen}
        event={currentEvent}
        index={eventNumber}
        total={eventsThisWeek}
        availableChoices={availableChoices}
        lockedChoices={lockedChoices}
        onChoose={choose}
        onClose={closeSheet}
      />
      <InboxSheet visible={inbox} onClose={() => setInbox(false)} alerts={alerts} wants={wants} week={week} />

      <MonthRecap
        visible={recap !== null}
        onClose={() => setRecap(null)}
        entries={thisMonth}
        fansDelta={recap?.fans ?? 0}
        moneyDelta={recap?.money ?? 0}
        fansText={fansText}
        moneyText={moneyText}
      />
    </>
  );
}

interface TableState {
  event: GameEvent | null;
  index: number;
  total: number;
  pending: number;
  done: EventHistoryEntry[];
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, height: 56, paddingHorizontal: SPACING.base - 4 },
  when: { flex: 1, minWidth: 0 },
  date: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 18 },
  place: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 12, lineHeight: 16 },
  energy: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 28, paddingHorizontal: 10, borderRadius: 14 },
  energyText: { fontFamily: FONTS.families.body['700'], fontSize: 13, lineHeight: 17 },
  hint: { marginTop: SPACING.xs, marginBottom: SPACING.sm },

  profile: { flexDirection: 'row', alignItems: 'center', gap: SPACING.base + 2, marginTop: SPACING.sm, marginBottom: SPACING.lg - 4 },
  who: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1, color: COLORS.gold, fontFamily: FONTS.families.body['700'], fontSize: 23, lineHeight: 29, letterSpacing: -0.5 },
  level: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 15, lineHeight: 20, marginTop: 2 },
  xpBar: { marginTop: SPACING.sm },
  xp: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18, marginTop: 6 },

  tiles: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  tileValue: { color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 24, lineHeight: 29, letterSpacing: -0.7, marginTop: 2, textAlign: 'center' },

});
