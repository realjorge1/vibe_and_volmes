import { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { useGameStore } from '../../store/gameStore';
import { COLORS } from '../../constants/theme';
import { useLiveResume } from '../../hooks/useLiveResume';
import { useDisclosureSync } from '../../hooks/useGuide';
import { AwayReportModal } from '../../components/live/AwayReportModal';
import { FirstRunNotice } from '../../components/identity/FirstRunNotice';
import { askNotificationPermissionOnce, consumePendingOpen } from '../../systems/notifications/open';
import { AmbientBackground } from '../../components/fx/AmbientBackground';
import { BackdropProvided } from '../../components/fx/Backdrop';
import { GlassTabBar } from '../../components/nav/GlassTabBar';

export default function GameLayout() {
  // Living-world heartbeat: energy regen + "while you were away" on focus.
  useLiveResume();
  // Parts of the game appear as the career grows into them (and stay).
  useDisclosureSync();
  useEffect(() => {
    // A notification tapped while the game was closed lands now.
    consumePendingOpen();
    // The first time in, ask Android for permission to post notifications.
    const t = setTimeout(() => void askNotificationPermissionOnce(), 1500);
    return () => clearTimeout(t);
  }, []);
  // A career that has ended belongs to the end screen, not the tabs.
  const ended = useGameStore((s) => s.ending !== null);
  if (ended) return <Redirect href="/ending" />;

  return (
    <View style={styles.root}>
      {/* One canvas behind every tab, so switching tabs never repaints it. */}
      <AmbientBackground />
      <BackdropProvided>
        <Tabs
          tabBar={(props) => <GlassTabBar {...props} />}
          screenOptions={{
            headerShown: false,
            sceneStyle: styles.scene,
          }}
        >
          <Tabs.Screen name="index" options={{ title: 'Home' }} />
          <Tabs.Screen name="career" options={{ title: 'Career' }} />
          <Tabs.Screen name="studio" options={{ title: 'Studio' }} />
          <Tabs.Screen name="social" options={{ title: 'Social' }} />
          <Tabs.Screen name="more" options={{ title: 'More' }} />
        </Tabs>
      </BackdropProvided>

      <AwayReportModal />
      {/* The one card about the game itself — after the first Advance, never before it. */}
      <FirstRunNotice />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scene: { backgroundColor: 'transparent' },
});
