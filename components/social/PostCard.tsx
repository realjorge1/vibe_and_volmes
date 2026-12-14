import React, { useMemo, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import type { SocialPost } from '../../types/social';
import { planPostMedia } from '../../systems/visuals/scenes';
import { authoredAt } from '../../systems/social/authored';
import { platformOf } from '../../data/social/platforms';
import { shortNumber, relativeWeek } from '../../utils/formatters';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Avatar } from '../phone/Avatar';
import { AppFace } from '../phone/AppIcon';
import { PostMedia } from '../visuals/PostMedia';
import { Icon } from '../kit/Icon';

/** "now", "4m ago", "2h ago" for the artist's own posts; game time for the rest. */
export function postAgo(post: SocialPost, week: number, now = Date.now()): string {
  const at = authoredAt(post);
  if (at !== null) {
    const s = Math.max(0, Math.round((now - at) / 1000));
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86_400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86_400)}d ago`;
  }
  const rel = relativeWeek(week, post.week);
  return rel === 'just now' ? 'this month' : rel;
}

/**
 * One post in the Social feed: who posted it (and on which app), when, what
 * they said, the picture, and the likes and comments. Tapping it opens the
 * app it was posted on.
 */
export function PostCard({ post, week, onOpen }: { post: SocialPost; week: number; onOpen: () => void }) {
  const [liked, setLiked] = useState(false);
  const plan = useMemo(() => planPostMedia(post), [post]);
  const app = platformOf(post.platform);

  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${post.account.username}: ${post.content}`}>
      {({ pressed }) => (
        <View style={[styles.card, pressed && styles.pressed]}>
          <View style={styles.head}>
            <Avatar id={post.account.id} name={post.account.username} size={42} />
            <View style={styles.who}>
              <View style={styles.nameRow}>
                <Text numberOfLines={1} style={styles.name}>
                  {post.account.username}
                </Text>
                {post.account.isVerified ? <Icon name="checkmark-circle" size={15} color={COLORS.accent} /> : null}
              </View>
              <View style={styles.metaRow}>
                <AppFace platform={post.platform} size={13} />
                <Text numberOfLines={1} style={styles.meta}>
                  {`${app.name} · ${postAgo(post, week)}`}
                </Text>
              </View>
            </View>
            <Icon name="ellipsis-vertical" size={16} color={COLORS.textSecondary} />
          </View>

          {post.content ? (
            <Text numberOfLines={6} style={styles.body}>
              {post.content}
            </Text>
          ) : null}

          {plan ? <PostMedia plan={plan} thumb style={styles.media} /> : null}

          <View style={styles.actions}>
            <Pressable
              onPress={() => setLiked((v) => !v)}
              hitSlop={8}
              style={styles.action}
              accessibilityRole="button"
              accessibilityLabel={liked ? 'Unlike' : 'Like'}
            >
              <Icon name="heart" size={19} color={liked ? '#FF2E63' : COLORS.negative} />
              <Text style={styles.count}>{shortNumber(post.likes + (liked ? 1 : 0))}</Text>
            </Pressable>
            <View style={styles.action}>
              <Icon name="chatbubble-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.count}>{shortNumber(post.replies)}</Text>
            </View>
            <Icon name="arrow-redo-outline" size={19} color={COLORS.textSecondary} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: SPACING.md + 2,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  pressed: { opacity: 0.9 },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  who: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { flexShrink: 1, color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  meta: { flexShrink: 1, color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 12, lineHeight: 16 },
  body: { color: COLORS.text, fontFamily: FONTS.families.body['400'], fontSize: 14.5, lineHeight: 21, marginTop: SPACING.sm + 2 },
  media: { width: '100%', aspectRatio: 1.7, borderRadius: 14, overflow: 'hidden', marginTop: SPACING.md },
  actions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg, marginTop: SPACING.md },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 17 },
});
