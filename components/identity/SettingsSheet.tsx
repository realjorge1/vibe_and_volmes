import React from 'react';
import { Modal, Pressable, Share, View, StyleSheet, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSettingsStore } from '../../store/settingsStore';
import { BACKEND_URL } from '../../constants/aiConfig';
import { isEnabled } from '../../constants/featureFlags';
import { PRIVACY_URL, TERMS_URL, hasFeedback, hasPrivacy, hasTerms } from '../../constants/legalConfig';
import { openFeedback } from '../../systems/compliance/reports';
import { diagnosticsText } from '../../systems/telemetry';
import { openLink } from '../../systems/realworld/openLink';
import { notificationsAvailable } from '../../modules/phone-notifications';
import { clearShade, clearSchedule, requestNotificationPermission } from '../../systems/notifications';
import { refreshRealWorld } from '../../systems/realworld/refresh';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { ListGroup } from '../ui/ListGroup';
import { Button } from '../ui/Button';
import { Text } from '../ui/Typography';

function Toggle({
  title,
  body,
  value,
  disabled,
  onChange,
}: {
  title: string;
  body: string;
  value: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text variant="body" weight="semibold">
          {title}
        </Text>
        <Text variant="caption" muted style={styles.body}>
          {body}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: COLORS.surface3, true: COLORS.primary }}
        thumbColor={COLORS.text}
      />
    </View>
  );
}

/** A row that opens something outside the game (a policy, the feedback channel). */
function LinkRow({
  title,
  icon,
  onPress,
}: {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <Ionicons name={icon} size={18} color={COLORS.textSecondary} />
      <View style={styles.text}>
        <Text variant="body" weight="semibold">
          {title}
        </Text>
      </View>
      <Ionicons name="open-outline" size={16} color={COLORS.textMuted} />
    </Pressable>
  );
}

/**
 * Settings, behind the gear on the You screen: AI immersion, real phone
 * notifications, the real-world news lane, and the compliance links (hidden
 * when this build has no URLs configured — see constants/legalConfig.ts).
 * A sheet from the bottom.
 */
export function SettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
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
  // Android-only, and only in a build that includes the module.
  const hasNotifications = notificationsAvailable();
  // Off for launch: with the lane out of the build there is nothing to toggle.
  const hasRealWorldLane = isEnabled('realWorldLane');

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
   * share sheet, where "copy" is one of the choices. Uses React Native's own
   * Share so the game needs no clipboard dependency.
   */
  const shareDiagnostics = async () => {
    try {
      await Share.share({ message: diagnosticsText(), title: 'Vibe & Volumes diagnostics' });
    } catch {
      // The player closed the sheet, or there is nothing to share with.
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + SPACING.base }]}>
        <Text variant="label" color={COLORS.textSecondary} center style={styles.title}>
          SETTINGS
        </Text>
        <ListGroup>
          <Toggle
            title="Game sounds"
            body="The sound of your choices, a new month, a release, and the title music."
            value={gameSounds}
            onChange={setGameSounds}
          />
          <Toggle
            title="AI immersion"
            body={
              BACKEND_URL
                ? 'Let the cloud write reactive internet drama. Off = free deterministic generation.'
                : 'No backend configured. The game runs on free deterministic generation.'
            }
            value={aiCloudEnabled}
            disabled={!BACKEND_URL}
            onChange={setAiCloudEnabled}
          />
          <Toggle
            title="Phone notifications"
            body={
              hasNotifications
                ? 'Chirp, VibeGram, TokTalk and VibeNews ping your real notification bar. Off = banners inside the game.'
                : 'This build has no notification module yet. Rebuild the app to get real notifications; banners show in the game meanwhile.'
            }
            value={phoneNotifications && hasNotifications}
            disabled={!hasNotifications}
            onChange={(v) => void togglePhone(v)}
          />
          {hasRealWorldLane && (
            <Toggle
              title="Real-world news & trends"
              body="The apps' everyday internet talks about what's really happening in sports, tech, games, science, space, wellness and luxury. Never politics, religion, crime or gossip. Off = the game's own world only."
              value={realWorld}
              onChange={toggleRealWorld}
            />
          )}
          <Toggle
            title="Anonymous usage data"
            body="Counts only — which steps you reached, how long a session was, where you stopped. Never your name, photos, lyrics, song titles, money or anything you typed. Off deletes the random id this phone was given."
            value={analyticsConsent === 'granted'}
            onChange={(on) => setAnalyticsConsent(on ? 'granted' : 'denied')}
          />
        </ListGroup>
        <ListGroup>
          <LinkRow title="Share diagnostics" icon="bug-outline" onPress={() => void shareDiagnostics()} />
        </ListGroup>
        {(hasPrivacy || hasTerms || hasFeedback) && (
          <ListGroup>
            {hasPrivacy && <LinkRow title="Privacy policy" icon="lock-closed-outline" onPress={() => void openLink(PRIVACY_URL)} />}
            {hasTerms && <LinkRow title="Terms" icon="document-text-outline" onPress={() => void openLink(TERMS_URL)} />}
            {hasFeedback && (
              <LinkRow
                title="Send feedback"
                icon="chatbox-ellipses-outline"
                onPress={() => void openFeedback('Feedback')}
              />
            )}
          </ListGroup>
        )}
        <Button label="Done" icon="checkmark" variant="secondary" fullWidth onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(6,5,16,0.7)' },
  sheet: {
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg - 4,
    paddingTop: SPACING.base,
    gap: SPACING.sm,
  },
  title: { letterSpacing: 2, marginBottom: SPACING.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.base, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md },
  rowPressed: { backgroundColor: COLORS.glass },
  text: { flex: 1 },
  body: { marginTop: 3, lineHeight: 17 },
});
