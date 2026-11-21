import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { releaseVocalSession } from '../../audio/vocal/activeSession';
import { ANIMATIONS_ENABLED, COLORS } from '../../constants/theme';

/**
 * The song creation pipeline as its own stack, pushed over the tabs:
 *   booth → swipe (run it again) → release → finalize
 * or, with the voiceFirst flag off or no audio engine:
 *   beat → lyrics → record → mix → release → finalize
 * Each screen reads/writes the single in-progress draft in audioStore.
 */
export default function CreateLayout() {
  useEffect(() => releaseVocalSession, []);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.bg },
        animation: ANIMATIONS_ENABLED ? 'slide_from_right' : 'none',
        gestureEnabled: false,
      }}
    />
  );
}
