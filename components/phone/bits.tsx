import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { SocialPost } from '../../types/social';
import { hasFeedback } from '../../constants/legalConfig';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { reportText, type ReportKind } from '../../systems/compliance/reports';
import { Text } from '../ui/Typography';
import { hashOf } from './kit';

/**
 * Small pieces every phone app needs, drawn the way each real app draws
 * them: verification badges, timestamps, counts.
 */

/** Chirp and VibeGram: a scalloped blue check. TokTalk: a round teal one. */
export function Verified({ app, size = 16 }: { app: 'chirp' | 'gram' | 'tok'; size?: number }) {
  if (app === 'tok') return <Ionicons name="checkmark-circle" size={size} color="#2FE6D2" />;
  return <MaterialCommunityIcons name="check-decagram" size={size} color={app === 'chirp' ? '#4DA8FF' : '#59B2FF'} />;
}

/** In-game posts carry a week; inside this week they get a stable hour. Real-world stories have a real time. */
function hoursAgo(post: SocialPost, week: number): number {
  if (post.world && post.world.at > 0 && !post.world.evergreen) {
    // Somewhere between when the story broke and now (people post about it over the next hours).
    const age = Math.max(0, (Date.now() - post.world.at) / 3_600_000);
    return Math.max(1, Math.round(age * (0.15 + (hashOf(post.id) % 85) / 100)));
  }
  const diff = week - post.week;
  return diff <= 0 ? (hashOf(post.id) % 22) + 1 : diff * 24 * 30;
}

/** Chirp: "3h", "2d", or a date. */
export function chirpTime(post: SocialPost, week: number): string {
  const h = hoursAgo(post, week);
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  return d < 7 ? `${d}d` : `${d}d`;
}

/** VibeGram feed: "3 hours ago", "2 days ago". */
export function gramTime(post: SocialPost, week: number): string {
  const h = hoursAgo(post, week);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} day${d === 1 ? '' : 's'} ago`;
  if (d < 30) {
    const w = Math.round(d / 7);
    return `${w} week${w === 1 ? '' : 's'} ago`;
  }
  const mo = Math.round(d / 30);
  return `${mo} month${mo === 1 ? '' : 's'} ago`;
}

/** VibeGram activity / comments and TokTalk: "3h", "2d", "1w". */
export function compactTime(post: SocialPost | null, week: number, seed = ''): string {
  const h = post ? hoursAgo(post, week) : (hashOf(seed) % 22) + 1;
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  return d < 7 ? `${d}d` : d < 30 ? `${Math.round(d / 7)}w` : `${Math.round(d / 30)}mo`;
}

/** Wall-clock notifications: "now", "4m", "2h", "3d". */
export function sinceMs(at: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86_400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86_400)}d`;
}

/** Counts the way the apps print them: 1,234 stays, 12.3K, 4.5M. */
export function count(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  if (n >= 1_000) return n.toLocaleString('en-US');
  return String(n);
}

/** Like `count`, but compact from a thousand up (TokTalk's rail, Chirp's actions). */
export function countShort(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

export function Hairline({ color, inset = 0 }: { color: string; inset?: number }) {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: color, marginLeft: inset }} />;
}

/**
 * The "..." on a post. Decoration, as it always was — EXCEPT on a line a
 * cloud model wrote at runtime, which is the only text in the game nobody
 * has read. There it becomes a button that offers to report it.
 *
 * Cloud AI is off by default and no backend ships, so in a stock build this
 * is the same inert glyph it has always been.
 */
export function PostMore({
  post,
  kind = 'social-post',
  color,
  size = 17,
  vertical = false,
}: {
  post: SocialPost;
  kind?: ReportKind;
  color: string;
  size?: number;
  vertical?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const glyph = (
    <Ionicons name={vertical ? 'ellipsis-vertical' : 'ellipsis-horizontal'} size={size} color={color} />
  );

  if (post.aiProvider !== 'cloud') return glyph;

  const send = async () => {
    await reportText(post.id, kind);
    setDone(true);
    setTimeout(() => {
      setOpen(false);
      setDone(false);
    }, 1400);
  };

  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Post options">
        {glyph}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <Pressable style={reportStyles.scrim} onPress={() => setOpen(false)} />
        <View style={reportStyles.sheet}>
          {done ? (
            <Text variant="body" weight="semibold" center style={reportStyles.thanks}>
              Reported. Thank you.
            </Text>
          ) : (
            <>
              <Text variant="caption" muted style={reportStyles.why}>
                A model wrote this line while you played, so no one has read it but you.
              </Text>
              <Pressable onPress={() => void send()} style={reportStyles.action} accessibilityRole="button">
                <Ionicons name="flag-outline" size={18} color={COLORS.negative} />
                <Text variant="body" weight="semibold" color={COLORS.negative}>
                  {hasFeedback ? 'Report this text' : 'Report this text (kept on this phone)'}
                </Text>
              </Pressable>
              <Pressable onPress={() => setOpen(false)} style={reportStyles.action} accessibilityRole="button">
                <Ionicons name="close" size={18} color={COLORS.textSecondary} />
                <Text variant="body" color={COLORS.textSecondary}>
                  Cancel
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </Modal>
    </>
  );
}

const reportStyles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(6,5,16,0.7)' },
  sheet: {
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg - 4,
    paddingTop: SPACING.base,
    paddingBottom: SPACING.xl,
    gap: SPACING.xs,
  },
  why: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.xs, lineHeight: 17 },
  action: { flexDirection: 'row', alignItems: 'center', gap: SPACING.base, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md },
  thanks: { paddingVertical: SPACING.lg },
});
