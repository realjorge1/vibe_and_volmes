import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { GameHero } from '../../components/game/GameHero';
import { HudBar } from '../../components/game/HudBar';
import { ResultToast, type GameToast } from '../../components/game/ResultPanel';
import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import { useActivityStore } from '../../store/activityStore';
import { buildActivityContext } from '../../systems/life/lifeContext';
import { activitiesPerWeek } from '../../systems/life/activityEngine';
import { SegmentedControl, type Segment } from '../../components/ui/SegmentedControl';
import { ActivitiesSection } from '../../components/life/ActivitiesSection';
import { PeopleSection } from '../../components/life/PeopleSection';
import { AssetsSection } from '../../components/life/AssetsSection';
import { Hint } from '../../components/ui/Hint';
import { DoorRow } from '../../components/ui/DoorRow';
import { COLORS, SPACING } from '../../constants/theme';

type Tab = 'activities' | 'people' | 'assets';

const SEGMENTS: readonly Segment<Tab>[] = [
  { key: 'activities', label: 'Activities' },
  { key: 'people', label: 'People' },
  { key: 'assets', label: 'Assets' },
];

/**
 * Life: everything outside the business. Key art and the one number that
 * matters here (what's left to do this week), then three views of rows you
 * scroll sideways: things to do, the people in your life, what you own.
 * Empire keeps the business (labels, tours, PR, level). Every result lands
 * in a toast above the dock and in the Deck.
 */
export default function Life() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('activities');
  const [toast, setToast] = useState<GameToast | null>(null);
  const week = useGameStore((s) => s.week);
  const done = useActivityStore((s) => s.weekTally(week).done);
  usePlayerStore((s) => s.player);

  // A toast belongs to the view it came from.
  const switchTab = (t: Tab) => {
    setTab(t);
    setToast(null);
  };

  const ctx = buildActivityContext();
  const perWeek = ctx ? activitiesPerWeek(ctx) : 0;
  const left = Math.max(0, perWeek - done);

  return (
    <View style={styles.flex}>
      <Screen scroll fullBleedTop>
        <GameHero
          title="Life"
          subtitle={left === 0 ? 'Nothing left to do this month.' : `${left} ${left === 1 ? 'thing' : 'things'} left to do this month.`}
          art={['lifestyle', 'city', 'friends', 'home']}
          seed={`life:${week}`}
        >
          <HudBar style={styles.hud} />
        </GameHero>
        <SegmentedControl segments={SEGMENTS} value={tab} onChange={switchTab} style={styles.tabs} />
        <Hint screen="life" />
        {tab === 'activities' && (
          <>
            <ActivitiesSection onToast={setToast} />
            <DoorRow
              icon="calendar"
              color={COLORS.accent}
              title="Daily Plan"
              sub="Your routine while the game is closed"
              onPress={() => router.push('/plan-modal')}
            />
          </>
        )}
        {tab === 'people' && <PeopleSection onToast={setToast} />}
        {tab === 'assets' && <AssetsSection onToast={setToast} />}
      </Screen>
      {toast ? <ResultToast toast={toast} onClose={() => setToast(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hud: { marginTop: SPACING.base },
  tabs: { marginBottom: SPACING.lg },
});
