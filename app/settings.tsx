import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { usePlayerStore } from '../store/playerStore';
import { useSettingsStore } from '../store/settingsStore';
import { useMetaStore } from '../store/metaStore';
import { BACKEND_URL } from '../constants/aiConfig';
import { isEnabled } from '../constants/featureFlags';
import { PRIVACY_URL, TERMS_URL, hasFeedback, hasPrivacy, hasTerms } from '../constants/legalConfig';
import { openFeedback } from '../systems/compliance/reports';
import { diagnosticsText } from '../systems/telemetry';
import { openLink } from '../systems/realworld/openLink';
import { notificationsAvailable } from '../modules/phone-notifications';
import { clearShade, clearSchedule, requestNotificationPermission } from '../systems/notifications';
import { refreshRealWorld } from '../systems/realworld/refresh';
import { hashOf } from '../systems/visuals/photoIndex';
import { Page } from '../components/kit/Page';
import { ActionRow } from '../components/kit/ActionRow';
import { SectionHeader } from '../components/kit/SectionHeader';
import { Sheet, Toggle } from '../components/kit/Bits';
import { ListGroup } from '../components/ui/ListGroup';
import { Wave } from '../components/kit/Wave';
import { Text } from '../components/ui/Typography';
import { COLORS, SPACING } from '../constants/theme';

/**
 * Settings: the account, sound and notifications, the internet, help, and
 * the way back to the title screen. The rows sit in labelled groups — one
 * card per group, hairlines between the rows — rather than as a dozen
 * separate cards with nothing telling them apart.
 */
export default function Settings() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const aiCloudEnabled = useSettingsStore((s) => s.aiCloudEnabled);
  const setAiCloudEnabled = useSettingsStore((s) => s.setAiCloudEnabled);
  const phoneNotifications = useSettingsStore((s) => s.phoneNotifications);
  const setPhoneNotifications = useSettingsStore((s) => s.setPhoneNotifications);
  const realWorld = useSettingsStore((s) => s.realWorld);
  const setRealWorld = useSettingsStore((s) => s.setRealWorld);
  const gameSounds = useSettingsStore((s) => s.gameSounds);
  const setGameSounds = useSettingsStore((s) => s.setGameSounds);
  const analyticsConsent = useSettingsStore((s) => s.analyticsConsent);
  const setAnalyticsConsent = useSettingsStore((s) => s.setAnalyticsConsent);
  const [about, setAbout] = useState(false);
  const [tips, setTips] = useState(false);
  // Android-only, and only in a build that includes the module.
  const hasNotifications = notificationsAvailable();
  // Off for launch: with the lane out of the build there is nothing to toggle.
  const hasRealWorldLane = isEnabled('realWorldLane');
  const version = Constants.expoConfig?.version ?? '1.0.0';

  const togglePhone = async (on: boolean) => {
    setPhoneNotifications(on);
    if (on) await requestNotificationPermission();
    else {
      clearSchedule();
      clearShade();
    }
  };
  const toggleRealWorld = (on: boolean) => {
    setRealWorld(on);
    if (on) void refreshRealWorld(true);
  };

  /**
   * Hand the local dump (event names, version, week — no content) to the OS
   * share sheet, where "copy" is one of the choices.
   */
  const shareDiagnostics = async () => {
    try {
      await Share.share({ message: diagnosticsText(), title: 'Vibe & Volumes diagnostics' });
    } catch {
      // The player closed the sheet, or there is nothing to share with.
    }
  };

  const showTipsAgain = () => {
    useMetaStore.setState({ hintsSeen: [] });
    useMetaStore.getState().save();
    setTips(true);
  };

  return (
    <Page title="Settings">
      <ActionRow
        raised
        icon="person"
        color="#3D8BFF"
        iconStyle="circle"
        title={player ? player.artistName : 'Account'}
        sub={player ? `Player ID: #${String(hashOf(player.id) % 100_000).padStart(5, '0')}` : 'No career yet'}
        style={styles.first}
      />

      <SectionHeader title="Sound & Alerts" />
      <ListGroup>
        <ActionRow
          grouped
          icon="notifications"
          color="#FF4D6D"
          iconStyle="circle"
          title="Notifications"
          sub={hasNotifications ? 'Your apps ping your real notification bar' : 'Needs an app rebuild; banners show in the game meanwhile'}
          right={<Toggle value={phoneNotifications && hasNotifications} disabled={!hasNotifications} onChange={(v) => void togglePhone(v)} />}
        />
        <ActionRow
          grouped
          icon="volume-high"
          color="#3DDC84"
          iconStyle="circle"
          title="Game Sounds"
          sub="Choices, a new month, a release, the title music"
          right={<Toggle value={gameSounds} onChange={setGameSounds} />}
        />
      </ListGroup>

      <SectionHeader title="The Internet" />
      <ListGroup>
        <ActionRow
          grouped
          icon="sparkles"
          color="#9E7DFF"
          iconStyle="circle"
          title="AI Immersion"
          sub={BACKEND_URL ? 'Cloud-written internet drama' : 'No backend set up: free built-in writing'}
          right={<Toggle value={aiCloudEnabled} disabled={!BACKEND_URL} onChange={setAiCloudEnabled} />}
        />
        {hasRealWorldLane ? (
          <ActionRow
            grouped
            icon="earth"
            color="#2FC6E6"
            iconStyle="circle"
            title="Real-World Trends"
            sub="Sports, tech, games, science. Never politics or gossip."
            right={<Toggle value={realWorld} onChange={toggleRealWorld} />}
          />
        ) : null}
        <ActionRow
          grouped
          icon="analytics"
          color="#FFB347"
          iconStyle="circle"
          title="Anonymous Usage Data"
          sub="Counts only. Never your name, photos, lyrics or money."
          right={<Toggle value={analyticsConsent === 'granted'} onChange={(on) => setAnalyticsConsent(on ? 'granted' : 'denied')} />}
        />
      </ListGroup>

      <SectionHeader title="Help & About" />
      <ListGroup>
        <ActionRow grouped icon="help" color="#3D8BFF" iconStyle="circle" title="Game Help" sub="Show the tips again" onPress={showTipsAgain} />
        <ActionRow grouped icon="information" color="#3D8BFF" iconStyle="circle" title="About the Game" sub={`Version ${version}`} onPress={() => setAbout(true)} />
        <ActionRow grouped icon="globe" color="#8B5CFF" iconStyle="circle" title="Language" value="English" />
      </ListGroup>

      <ActionRow
        icon="log-out"
        color="#FF4D6D"
        iconStyle="circle"
        title="Exit to Title Screen"
        onPress={() => router.replace('/')}
        right={<View />}
        style={styles.exit}
      />

      <Wave height={130} style={styles.wave} />

      <Sheet visible={tips} onClose={() => setTips(false)} title="Tips are back">
        <Text variant="body" color={COLORS.textSecondary} style={styles.sheetText}>
          Each screen shows its tip again, one at a time. Close a tip and it stays closed.
        </Text>
      </Sheet>

      <Sheet visible={about} onClose={() => setAbout(false)} title="About the Game">
        <Text variant="body" color={COLORS.textSecondary} style={styles.sheetText}>
          {`Vibe & Volumes ${version}. A music career, one month at a time: record your voice, drop songs, chase the charts, and live the life around it.\n\nEvery face in the game is synthetic, and the photos are free-to-use stock.`}
        </Text>
        <SectionHeader title="More" style={styles.sheetHead} />
        <ActionRow icon="bug" color="#7B7599" iconStyle="circle" title="Share Diagnostics" sub="Event names and version only" onPress={() => void shareDiagnostics()} />
        {hasPrivacy ? <ActionRow icon="lock-closed" color="#7B7599" iconStyle="circle" title="Privacy Policy" onPress={() => void openLink(PRIVACY_URL)} /> : null}
        {hasTerms ? <ActionRow icon="document-text" color="#7B7599" iconStyle="circle" title="Terms" onPress={() => void openLink(TERMS_URL)} /> : null}
        {hasFeedback ? <ActionRow icon="chatbox-ellipses" color="#7B7599" iconStyle="circle" title="Send Feedback" onPress={() => void openFeedback('Feedback')} /> : null}
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  first: { marginTop: SPACING.xs },
  exit: { marginTop: SPACING.sm },
  wave: { marginTop: SPACING.lg, marginHorizontal: -SPACING.base },
  sheetText: { lineHeight: 22, paddingHorizontal: SPACING.xs, marginBottom: SPACING.sm },
  sheetHead: { marginTop: SPACING.sm },
});
