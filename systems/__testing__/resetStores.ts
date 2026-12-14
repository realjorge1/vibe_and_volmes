import { resetFakeDb } from './nativeMocks';

/**
 * A CLEAN SAVE, for tests.
 *
 * Test fixtures used to reset the three or four stores each test happened to
 * care about. There are thirty-nine. Everything else — the career's economy
 * and lifestyle tier, the label contract, the team's payroll, rivals, the
 * people in the artist's life, the living world — carried over from whichever
 * test FILE ran before, because the stores are module singletons and the node
 * runner shares a process across files in a run.
 *
 * That produced tests that passed on their own and failed about one run in
 * three inside the full suite, with the failure landing on whichever test was
 * unlucky rather than on the one that leaked. Two of them were doing exactly
 * that before this existed: a month-two artist losing money because a
 * previous file had left a lifestyle tier and a payroll behind, and a
 * streaming log disagreeing with a fan count for the same reason.
 *
 * Call this instead of `resetFakeDb()` at the top of a fixture. It resets
 * every store that exposes a `reset`, so a test starts from a genuinely new
 * save. Stores are imported lazily, inside the function, so importing this
 * module doesn't pull the whole app graph into a test that doesn't need it.
 */
export function resetAllStores(): void {
  resetFakeDb();

  /* eslint-disable @typescript-eslint/no-require-imports */
  const stores: { reset?: () => void }[] = [
    require('../../store/activityStore').useActivityStore.getState(),
    require('../../store/audioStore').useAudioStore.getState(),
    require('../../store/calendarStore').useCalendarStore.getState(),
    require('../../store/careerStore').useCareerStore.getState(),
    require('../../store/ceremonyStore').useCeremonyStore.getState(),
    require('../../store/communityStore').useCommunityStore.getState(),
    require('../../store/crossoverStore').useCrossoverStore.getState(),
    require('../../store/cultureStore').useCultureStore.getState(),
    require('../../store/dramaStore').useDramaStore.getState(),
    require('../../store/gameStore').useGameStore.getState(),
    require('../../store/guideStore').useGuideStore.getState(),
    require('../../store/identityStore').useIdentityStore.getState(),
    require('../../store/labelStore').useLabelStore.getState(),
    require('../../store/legalStore').useLegalStore.getState(),
    require('../../store/liveStore').useLiveStore.getState(),
    require('../../store/milestoneStore').useMilestoneStore.getState(),
    require('../../store/mogulStore').useMogulStore.getState(),
    require('../../store/musicStore').useMusicStore.getState(),
    require('../../store/notificationStore').useNotificationStore.getState(),
    require('../../store/peopleStore').usePeopleStore.getState(),
    require('../../store/planStore').usePlanStore.getState(),
    require('../../store/playerStore').usePlayerStore.getState(),
    require('../../store/pressStore').usePressStore.getState(),
    require('../../store/progressionStore').useProgressionStore.getState(),
    require('../../store/realPhotoStore').useRealPhotoStore.getState(),
    require('../../store/relationshipStore').useRelationshipStore.getState(),
    require('../../store/rivalryStore').useRivalryStore.getState(),
    require('../../store/settingsStore').useSettingsStore.getState(),
    require('../../store/showStore').useShowStore.getState(),
    require('../../store/socialStore').useSocialStore.getState(),
    require('../../store/statusStore').useStatusStore.getState(),
    require('../../store/talkStore').useTalkStore.getState(),
    require('../../store/tourStore').useTourStore.getState(),
    require('../../store/vibeStore').useVibeStore.getState(),
    require('../../store/worldStore').useWorldStore.getState(),
  ];
  /* eslint-enable @typescript-eslint/no-require-imports */

  for (const store of stores) store.reset?.();
}
