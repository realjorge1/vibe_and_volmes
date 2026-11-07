import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import {
  MATURE_THEMES_NOTICE,
  PRIVACY_URL,
  TERMS_URL,
  hasPrivacy,
  hasTerms,
} from '../../constants/legalConfig';
import { openLink } from '../../systems/realworld/openLink';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Button } from '../ui/Button';
import { Text } from '../ui/Typography';

/**
 * THE ONE CARD THE GAME SHOWS ABOUT ITSELF.
 *
 * What the game is about (it does not look away from arrests, break-ups,
 * burnout and pile-ons), where the policies are, and — once A4/A5 lands —
 * the one question about anonymous usage data. Deliberately ONE card: a
 * second "before you play" screen is a second reason to put the game down.
 *
 * It is NOT shown before the first Advance. The first thing a new player does
 * is make an artist and tap the button; this comes after that, when they have
 * seen a week and the game has earned a sentence of explanation. Dismissing
 * it is final (`noticeSeen`, persisted with the other settings).
 */
export function FirstRunNotice() {
  const week = useGameStore((s) => s.week);
  const seen = useSettingsStore((s) => s.noticeSeen);
  const markSeen = useSettingsStore((s) => s.markNoticeSeen);
  const setConsent = useSettingsStore((s) => s.setAnalyticsConsent);

  /** One tap answers the analytics question and dismisses the card. */
  const answer = (decision: 'granted' | 'denied') => {
    setConsent(decision);
    markSeen();
  };

  // Week 2 is "the first Advance has happened". A save from before this card
  // existed is well past it, so it never interrupts an ongoing career.
  const due = !seen && week >= 2 && week <= 3;
  if (!due) return null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={markSeen}>
      <View style={styles.scrim}>
        <View style={styles.card}>
          <View style={styles.head}>
            <Ionicons name="information-circle-outline" size={22} color={COLORS.primary} />
            <Text variant="title" style={styles.title}>
              Before you go further
            </Text>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollBody}>
            <Text variant="body" color={COLORS.textSecondary} style={styles.body}>
              {MATURE_THEMES_NOTICE}
            </Text>
            <Text variant="caption" muted style={styles.body}>
              Everything happens on this phone. The game has no account, and it
              does not upload your save, your photos or anything you type.
            </Text>

            <View style={styles.consent}>
              <Text variant="body" weight="semibold">
                Help with the beta?
              </Text>
              <Text variant="caption" muted style={styles.body}>
                Anonymous counts only — which steps you reached, how long a
                session was, where you stopped. No account, no name, no
                photos, no lyrics, no money, nothing you typed. You can change
                this any time in Settings, and turning it off deletes the id.
              </Text>
            </View>

            {(hasPrivacy || hasTerms) && (
              <View style={styles.links}>
                {hasPrivacy && (
                  <Pressable onPress={() => void openLink(PRIVACY_URL)} accessibilityRole="link" style={styles.link}>
                    <Ionicons name="lock-closed-outline" size={15} color={COLORS.primary} />
                    <Text variant="caption" color={COLORS.primary} weight="semibold">
                      Privacy policy
                    </Text>
                  </Pressable>
                )}
                {hasTerms && (
                  <Pressable onPress={() => void openLink(TERMS_URL)} accessibilityRole="link" style={styles.link}>
                    <Ionicons name="document-text-outline" size={15} color={COLORS.primary} />
                    <Text variant="caption" color={COLORS.primary} weight="semibold">
                      Terms
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </ScrollView>

          <View style={styles.actions}>
            <View style={styles.action}>
              <Button label="No thanks" variant="secondary" fullWidth onPress={() => answer('denied')} />
            </View>
            <View style={styles.action}>
              <Button label="Sure, help out" icon="checkmark" fullWidth onPress={() => answer('granted')} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: COLORS.overlay, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surfaceSolid,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg - 4,
    gap: SPACING.base,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  title: { fontSize: 20 },
  scroll: { maxHeight: 340 },
  scrollBody: { gap: SPACING.base },
  body: { lineHeight: 20 },
  links: { flexDirection: 'row', gap: SPACING.lg, paddingTop: SPACING.xs },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  consent: { gap: SPACING.xs, paddingTop: SPACING.xs },
  actions: { flexDirection: 'row', gap: SPACING.sm },
  action: { flex: 1 },
});
