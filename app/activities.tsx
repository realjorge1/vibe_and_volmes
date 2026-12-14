import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useGameStore } from '../store/gameStore';
import { usePlayerStore } from '../store/playerStore';
import { useActivityStore } from '../store/activityStore';
import { useStatusStore } from '../store/statusStore';
import { useLegalStore } from '../store/legalStore';
import { buildActivityContext } from '../systems/life/lifeContext';
import { activitiesPerWeek } from '../systems/life/activityEngine';
import { getHome } from '../data/life/homes';
import { homePhoto } from '../systems/visuals/activityArt';
import { Page } from '../components/kit/Page';
import { PhotoBanner, Pill } from '../components/kit/Bits';
import { ActionRow } from '../components/kit/ActionRow';
import { SectionHeader } from '../components/kit/SectionHeader';
import { Text } from '../components/ui/Typography';
import { Hint } from '../components/ui/Hint';
import { ResultToast, type GameToast } from '../components/game/ResultPanel';
import { ActivitiesSection } from '../components/life/ActivitiesSection';
import { COLORS, FONTS, SPACING } from '../constants/theme';
import { isEnabled } from '../constants/featureFlags';

/**
 * Life: everything outside the music. Where the artist lives and what's
 * left to do this month, then the things to do as rows of photos. Every
 * result lands in a toast and in the month's story.
 */
export default function Activities() {
  const router = useRouter();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const [toast, setToast] = useState<GameToast | null>(null);
  const week = useGameStore((s) => s.week);
  const done = useActivityStore((s) => s.weekTally(week).done);
  const homeId = useStatusStore((s) => s.homeId) ?? 'shared-apartment';
  const stage = useLegalStore((s) => s.activeCase?.stage ?? null);
  usePlayerStore((s) => s.player);

  const ctx = buildActivityContext();
  const perWeek = ctx ? activitiesPerWeek(ctx) : 0;
  const left = Math.max(0, perWeek - done);
  const home = getHome(homeId);

  return (
    <View style={styles.flex}>
      <Page title="Life">
        <PhotoBanner photo={homePhoto(homeId)} height={150} fade="left" onPress={() => router.push('/shop')} contentStyle={styles.bannerContent}>
          <Pill label={stage === 'jailed' ? 'Inside' : stage === 'fugitive' ? 'On the run' : 'Home'} color={COLORS.primary} solid />
          <Text numberOfLines={1} style={styles.home}>
            {stage === 'jailed' ? 'Locked up' : home.label}
          </Text>
          <Text style={styles.left}>{left === 0 ? 'Nothing left to do this month' : `${left} ${left === 1 ? 'thing' : 'things'} left to do this month`}</Text>
        </PhotoBanner>

        <Hint screen="life" style={styles.hint} />

        <ActivitiesSection onToast={setToast} focus={focus} />

        <SectionHeader title="Your Routine" />
        {isEnabled('passivePlan') ? (
          <ActionRow icon="calendar-clear" color={COLORS.accent} iconStyle="tile" title="Daily Plan" sub="Your routine while the game is closed" onPress={() => router.push('/plan-modal')} />
        ) : null}
        <ActionRow icon="heart" color="#FF5C8A" iconStyle="tile" title="Relationships" sub="Friends, love, family and your team" onPress={() => router.push('/relationships')} />
        <ActionRow icon="home" color={COLORS.gold} iconStyle="tile" title="Homes & Things" sub="Move up, or buy what money buys" onPress={() => router.push('/shop')} />
      </Page>
      {toast ? <ResultToast toast={toast} onClose={() => setToast(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bannerContent: { justifyContent: 'flex-end' },
  home: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 22, lineHeight: 28, letterSpacing: -0.5, marginTop: SPACING.sm },
  left: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18, marginTop: 2 },
  hint: { marginTop: SPACING.md },
});
