import { useEffect, useRef } from 'react';
import { AppState, LogBox } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ReduceMotion, ReducedMotionConfig } from 'react-native-reanimated';
// One import per weight, so only these six font files ship (the package root pulls in all eighteen).
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { Inter_900Black } from '@expo-google-fonts/inter/900Black';
import { GrandHotel_400Regular } from '@expo-google-fonts/grand-hotel';
import { getDb } from '../database/db';
import { endSession, screenForPath, startSession } from '../systems/telemetry';
import { HeadsUpBanner } from '../components/live/HeadsUpBanner';
import { CeremonyHost } from '../components/ceremony/CeremonyHost';
import { ShareHost } from '../components/share/ShareHost';
import { ANIMATIONS_ENABLED, COLORS } from '../constants/theme';

void SplashScreen.preventAutoHideAsync();
// Reanimated warns in dev whenever reduced motion is forced; that's intended here.
if (!ANIMATIONS_ENABLED) LogBox.ignoreLogs(['Reduced motion setting is overwritten']);

const NAV_THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: COLORS.primary,
    background: COLORS.bg,
    card: COLORS.surfaceSolid,
    text: COLORS.text,
    border: COLORS.border,
  },
};

/** Pages pushed over the tabs: full screen, a back arrow, no tab bar. */
const PAGE = { animation: ANIMATIONS_ENABLED ? ('slide_from_right' as const) : ('none' as const) };

export default function RootLayout() {
  // Where the player is, kept in a ref so the AppState listener (registered
  // once) always reads the current screen rather than the one it closed over.
  const pathname = usePathname();
  const screen = useRef(pathname);
  screen.current = pathname;

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
    // VibeGram's script wordmark.
    GrandHotel_400Regular,
  });
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    // Open the DB once on boot so the schema is ready before any save.
    getDb();
  }, []);

  // The session's shape, for the beta's funnel. Records nothing unless the
  // player granted consent (systems/telemetry); the local diagnostics dump
  // keeps the event names either way, in memory only.
  useEffect(() => {
    startSession();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') endSession(screenForPath(screen.current));
      else if (state === 'active') startSession();
    });
    return () => sub.remove();
  }, [screen]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  return (
    <>
      {/* Animations off: every Reanimated animation jumps to its end. Mounted
          first and before fonts load, so it is set before any screen animates. */}
      {ANIMATIONS_ENABLED ? null : <ReducedMotionConfig mode={ReduceMotion.Always} />}
      {ready ? (
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: COLORS.bg }}>
          <SafeAreaProvider>
            <ThemeProvider value={NAV_THEME}>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: COLORS.bg },
                  animation: ANIMATIONS_ENABLED ? 'fade' : 'none',
                }}
              >
                {/* The pages: everything the tabs and More lead to. */}
                <Stack.Screen name="events" options={PAGE} />
                <Stack.Screen name="stats" options={PAGE} />
                <Stack.Screen name="shop" options={PAGE} />
                <Stack.Screen name="relationships" options={PAGE} />
                <Stack.Screen name="profile" options={PAGE} />
                <Stack.Screen name="edit-profile" options={PAGE} />
                <Stack.Screen name="settings" options={PAGE} />
                <Stack.Screen name="activities" options={PAGE} />
                <Stack.Screen name="business" options={PAGE} />
                <Stack.Screen name="empire" options={PAGE} />
                <Stack.Screen name="tracks" options={PAGE} />
                <Stack.Screen name="callbacks" options={PAGE} />
                {/* The chart as a destination, not only as chart day's modal. */}
                <Stack.Screen name="billboard" options={PAGE} />
                {/* Every award, number one, festival slot and plaque, one shelf per year. */}
                <Stack.Screen name="trophies" options={PAGE} />
                {/* A conversation: its own room, so it opens over everything. */}
                <Stack.Screen name="talk" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />

                <Stack.Screen
                  name="interview-modal"
                  options={{ presentation: 'modal' }}
                />
                {/* The artist's story at every scale: week, year, career, bloodline. */}
                <Stack.Screen name="story-modal" options={{ presentation: 'modal' }} />
                {/* A social app: transparent, so it can zoom out of its home-screen icon. */}
                <Stack.Screen
                  name="phone-app"
                  options={{
                    presentation: 'transparentModal',
                    animation: 'none',
                    gestureEnabled: false,
                    contentStyle: { backgroundColor: 'transparent' },
                  }}
                />
                <Stack.Screen name="plan-modal" options={{ presentation: 'modal' }} />
                <Stack.Screen name="store-modal" options={{ presentation: 'modal' }} />
                <Stack.Screen name="community-modal" options={{ presentation: 'modal' }} />
                <Stack.Screen name="era-modal" options={{ presentation: 'modal' }} />
                <Stack.Screen name="chart-modal" options={{ presentation: 'modal' }} />
                <Stack.Screen name="song-modal" options={{ presentation: 'modal' }} />
                <Stack.Screen name="lineup-modal" options={{ presentation: 'modal' }} />
                <Stack.Screen name="awards-modal" options={{ presentation: 'modal' }} />
                <Stack.Screen name="show-modal" options={{ presentation: 'modal', gestureEnabled: false }} />
                <Stack.Screen name="escape-modal" options={{ presentation: 'modal', gestureEnabled: false }} />
                <Stack.Screen name="wrapped-modal" options={{ presentation: 'fullScreenModal' }} />
                {/* Behind the soundLab flag: only reachable from the Studio when it's on. */}
                <Stack.Screen name="sound-lab" options={{ presentation: 'modal', gestureEnabled: false }} />
                {/* The end of a career: no swiping back into a life that is over. */}
                <Stack.Screen name="ending" options={{ gestureEnabled: false }} />
              </Stack>
              {/* The big reveals (a new fame tier, a plaque, a number one) play
                  over whatever is on screen, one at a time. */}
              <CeremonyHost />
              {/* Heads-up notifications sit above every screen, apps included. */}
              <HeadsUpBanner />
              {/* A share card, when one is open: over everything, Wrapped included. */}
              <ShareHost />
              <StatusBar style="light" />
            </ThemeProvider>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      ) : null}
    </>
  );
}
