import { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useIdentityStore } from '../../store/identityStore';
import { useWeekEngine } from '../../hooks/useWeekEngine';
import { useDeckAlerts } from '../../hooks/useDeckAlerts';
import { useCondition } from '../../hooks/useCondition';
import { Hint } from '../../components/ui/Hint';
import { AdvanceBar, useAdvanceGate } from '../../components/home/AdvanceBar';
import { DeckScene } from '../../components/deck/DeckScene';
import { MonthTable } from '../../components/deck/MonthTable';
import { NeedsYouStrip } from '../../components/deck/NeedsYouStrip';
import { DecisionSheet } from '../../components/deck/DecisionSheet';
import { WantsStrip } from '../../components/identity/WantsStrip';
import { useReaction } from '../../components/motion/gameMotion';
import { ageAtWeek } from '../../systems/life/age';
import { effectTone, statSnapshot, type StatSnapshot } from '../../systems/events/effects';
import { checkWeeklyNow } from '../../systems/identity/identityTick';
import { COLORS, SPACING } from '../../constants/theme';
import type { EventHistoryEntry, GameEvent } from '../../types/events';

/**
 * The Deck: a place, not a feed. The artist stands in their home with how
 * they are right now in the light on their face and in big type; this
 * month's decision lies on the table as a card; one button moves time.
 * Nothing on it scrolls.
 *
 * Tapping the card opens it over the Deck, and the outcome lands right
 * there. The Deck's numbers wait under it and count when it closes, and the
 * portrait reacts to how it went. The whole log of the career lives in the
 * Story (the book, top right).
 */
export default function Deck() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const thisMonth = useGameStore((s) => s.lastWeekSummary);
  const wants = useIdentityStore((s) => s.wants);
  const alerts = useDeckAlerts();
  const condition = useCondition();
  const locked = useAdvanceGate().locked;
  const { currentEvent, availableChoices, lockedChoices, choose, finishWeek, eventsThisWeek, eventNumber, pendingCount } =
    useWeekEngine();
  const { style: reactionStyle, play: react } = useReaction();

  const statsAtOpen = useRef<StatSnapshot | null>(null);

  // What arrives after the first frame arrived because of the player, and may move in.
  const [live, setLive] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLive(true), 0);
    return () => clearTimeout(t);
  }, []);

  // The table under the sheet stays as it was while the sheet is up (a
  // snapshot taken as it opens), and catches up when it closes, so the next
  // card is dealt where you can see it.
  const now: TableState = { event: currentEvent, index: eventNumber, total: eventsThisWeek, pending: pendingCount, done: thisMonth };
  const [frozen, setFrozen] = useState<TableState | null>(null);
  const sheetOpen = frozen !== null;
  const table = frozen ?? now;

  // The Deck coming into view starts (or advances) this real week's challenge,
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
    react(effectTone(before, statSnapshot()));
  }, [finishWeek, react]);

  if (!player) return null;

  // The portrait is the one tall thing at the top; the card takes what's left.
  // Short phones get a smaller portrait so the card still has room.
  const compact = height < 720;
  const portraitH = compact
    ? Math.max(120, Math.min(160, Math.round(height * 0.2)))
    : Math.max(150, Math.min(232, Math.round(height * 0.25)));

  return (
    <View style={styles.root}>
      <DeckScene
        player={player}
        week={week}
        age={ageAtWeek(player.startAge, week)}
        condition={condition}
        portraitH={portraitH}
        reactionStyle={reactionStyle}
        holdHud={sheetOpen}
        onPressYou={() => router.push('/you-modal')}
        onPressStory={() => router.push('/story-modal')}
      />
      <WantsStrip wants={wants} week={week} onPress={() => router.push('/you-modal')} />

      {/* The middle gives way first on a short screen: Advance never leaves it. */}
      <View style={styles.middle}>
        <Hint screen="deck" pendingCount={table.pending} style={styles.hint} />
        <MonthTable
          event={table.event}
          index={table.index}
          total={table.total}
          done={table.done}
          locked={locked}
          live={live}
          onOpen={openSheet}
          onOpenStory={() => router.push({ pathname: '/story-modal', params: { zoom: 'week' } })}
        />
        <NeedsYouStrip alerts={alerts} />
      </View>

      <AdvanceBar pendingCount={pendingCount} nextWeek={week + 1} onAdvance={onAdvance} onJumpToDecision={openSheet} />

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
    </View>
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
  // Solid, so the scene's art fades into exactly this color with no seam.
  root: { flex: 1, backgroundColor: COLORS.bg },
  middle: { flex: 1, minHeight: 0, overflow: 'hidden' },
  hint: { marginHorizontal: SPACING.base + 4, marginBottom: SPACING.sm },
});
