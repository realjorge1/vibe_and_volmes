import { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { ensurePortrait, syncArtistLook } from '../systems/look/portrait';
import { restoreSelfie } from '../systems/look/selfie';
import { useMusicStore } from '../store/musicStore';
import { useSocialStore } from '../store/socialStore';
import { useRelationshipStore } from '../store/relationshipStore';
import { useAudioStore } from '../store/audioStore';
import { useLabelStore } from '../store/labelStore';
import { useTourStore } from '../store/tourStore';
import { usePressStore } from '../store/pressStore';
import { useCareerStore } from '../store/careerStore';
import { useRivalryStore } from '../store/rivalryStore';
import { useSettingsStore } from '../store/settingsStore';
import { useCultureStore } from '../store/cultureStore';
import { useMetaStore } from '../store/metaStore';
import { useProgressionStore } from '../store/progressionStore';
import { useLiveStore } from '../store/liveStore';
import { useStatusStore } from '../store/statusStore';
import { usePlanStore } from '../store/planStore';
import { usePremiumStore } from '../store/premiumStore';
import { useCommunityStore } from '../store/communityStore';
import { useWorldStore } from '../store/worldStore';
import { useActivityStore } from '../store/activityStore';
import { usePeopleStore } from '../store/peopleStore';
import { useNotificationStore } from '../store/notificationStore';
import { useDramaStore } from '../store/dramaStore';
import { useIdentityStore } from '../store/identityStore';
import { useCalendarStore } from '../store/calendarStore';
import { useLegalStore } from '../store/legalStore';
import { useMogulStore } from '../store/mogulStore';
import { useShowStore } from '../store/showStore';
import { useMilestoneStore } from '../store/milestoneStore';
import { useCeremonyStore } from '../store/ceremonyStore';
import { useCrossoverStore } from '../store/crossoverStore';
import { useGuideStore } from '../store/guideStore';
import { useTalkStore } from '../store/talkStore';
import { useVibeStore } from '../store/vibeStore';
import { useRealPhotoStore } from '../store/realPhotoStore';
import { ensureFamily } from '../systems/life/peopleTick';
import { ensureHome } from '../systems/life/assetTick';
import { setWeeklyChallengeLive, startIdentity } from '../systems/identity/identityTick';
import { refreshCommunity } from '../systems/community';
import { bootstrapWorld } from '../systems/weekEngine';
import { loadBudget } from '../ai/budget/ledger';
import { COLORS } from '../constants/theme';
import { Equalizer } from '../components/fx/Equalizer';
import { TitleScreen } from '../components/title/TitleScreen';
import { preloadSfx } from '../audio/sfx/sfx';

export default function Index() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const pendingOpen = useNotificationStore((s) => s.pendingOpen);
  const player = usePlayerStore((s) => s.player);
  const ended = useGameStore((s) => s.ending !== null);

  useEffect(() => {
    // This week's challenge runs on the real clock, in the app only.
    setWeeklyChallengeLive(true);
    usePlayerStore.getState().loadPlayer();
    useGameStore.getState().loadGameState();
    useMusicStore.getState().load();
    useSocialStore.getState().load();
    // After the social store: real photos no post uses any more are deleted.
    useRealPhotoStore.getState().load();
    // The artist's face: older saves get one; a real photo of the player is re-registered
    // after the real-photo store (which resets the registry).
    ensurePortrait();
    restoreSelfie();
    useRelationshipStore.getState().load();
    useAudioStore.getState().load();
    useLabelStore.getState().load();
    useTourStore.getState().load();
    usePressStore.getState().load();
    useCareerStore.getState().load();
    useRivalryStore.getState().load();
    useSettingsStore.getState().load();
    preloadSfx();
    useCultureStore.getState().load();
    useMetaStore.getState().load();
    useProgressionStore.getState().load();
    useLiveStore.getState().load();
    useStatusStore.getState().load();
    usePlanStore.getState().load();
    useCommunityStore.getState().load();
    useActivityStore.getState().load();
    usePeopleStore.getState().load();
    useNotificationStore.getState().load();
    useDramaStore.getState().load();
    useIdentityStore.getState().load();
    useCalendarStore.getState().load();
    useLegalStore.getState().load();
    useMogulStore.getState().load();
    useShowStore.getState().load();
    useMilestoneStore.getState().load();
    useCeremonyStore.getState().load();
    useCrossoverStore.getState().load();
    useGuideStore.getState().load();
    useTalkStore.getState().load();
    useVibeStore.getState().load();
    // Account-level premium entitlements (own table; survive retirement).
    usePremiumStore.getState().load();
    usePremiumStore.getState().ensureStarter();
    loadBudget();
    // Every store is in: the photo planners get the artist's current look.
    syncArtistLook();

    // Living world (NPC life engine). Load the saved world; if a career exists
    // but predates this system, bootstrap one now so it starts remembering.
    useWorldStore.getState().loadWorld();
    const existing = usePlayerStore.getState().player;
    if (existing && !useWorldStore.getState().world) {
      bootstrapWorld(existing.createdAt);
    }
    // Careers from before People and homes get them now.
    if (existing) {
      ensureFamily();
      ensureHome(false);
      // Careers from before wants and dreams start wanting things now.
      startIdentity();
    }

    setReady(true);
    // Fire-and-forget: refresh the anonymous community snapshot (offline-safe).
    void refreshCommunity();
  }, []);

  if (!ready) {
    return (
      <View style={styles.center}>
        <Equalizer bars={7} height={34} barWidth={5} gap={4} />
      </View>
    );
  }

  // A tapped notification goes straight to what it's about; every other
  // launch opens on the title screen, like a game.
  if (pendingOpen && player) return <Redirect href={ended ? '/ending' : '/(game)'} />;

  return (
    <TitleScreen
      ended={ended}
      onContinue={() => router.replace(ended ? '/ending' : '/(game)')}
      onNewCareer={() => router.replace('/onboarding')}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
