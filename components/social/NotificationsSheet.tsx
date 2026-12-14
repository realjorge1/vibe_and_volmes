import React, { useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { PhoneNotification } from '../../types/notifications';
import { useNotificationStore } from '../../store/notificationStore';
import { openNotification } from '../../systems/notifications/open';
import { clearShade } from '../../systems/notifications/deliver';
import { NOTIFY_APPS } from '../../systems/notifications/compose';
import { photoByKey } from '../../systems/visuals/photoIndex';
import { COLORS, FONTS, GRADIENTS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Sheet } from '../kit/Bits';
import { Icon } from '../kit/Icon';
import { AppFace } from '../phone/AppIcon';
import { Avatar } from '../phone/Avatar';
import { Photo } from '../visuals/Photo';

/** "now", "4m", "2h", "3d": how a phone stamps a notification. */
function ago(at: number, now: number): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86_400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86_400)}d`;
}

/**
 * Everything the apps pinged about: likes, comments, follows, news. Tapping
 * one opens that app on that post or story.
 */
export function NotificationsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const items = useNotificationStore((s) => s.items);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Notifications"
      footer={
        items.length > 0 ? (
          <Pressable
            onPress={() => {
              useNotificationStore.getState().clearAll();
              useNotificationStore.getState().save();
              clearShade();
            }}
            style={styles.clear}
            accessibilityRole="button"
          >
            <Text style={styles.clearText}>Clear all</Text>
          </Pressable>
        ) : undefined
      }
    >
      <Rows items={items} onClose={onClose} />
    </Sheet>
  );
}

/** The list, mounted with the sheet: its "2h" stamps count from when it opened. */
function Rows({ items, onClose }: { items: PhoneNotification[]; onClose: () => void }) {
  const [now] = useState(() => Date.now());
  const shown = items.slice(0, 30);
  return (
    <>
      {shown.length === 0 ? (
        <View style={styles.empty}>
          <Icon name="notifications-off-outline" size={28} color={COLORS.textMuted} />
          <Text variant="body" color={COLORS.textSecondary} center>
            Likes, comments, follows and news about you land here and on your phone.
          </Text>
        </View>
      ) : (
        shown.map((n) => (
          <Row
            key={n.id}
            n={n}
            now={now}
            onPress={() => {
              onClose();
              openNotification(n);
            }}
          />
        ))
      )}
    </>
  );
}

function Row({ n, now, onPress }: { n: PhoneNotification; now: number; onPress: () => void }) {
  const app = NOTIFY_APPS[n.app];
  const photo = photoByKey(n.image?.photoKey);
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ pressed }) => (
        <View style={[styles.row, !n.read && styles.unread, pressed && styles.pressed]}>
          {n.actor ? (
            <Avatar id={n.actor.id} name={n.actor.name} size={40} />
          ) : n.app === 'game' ? (
            <LinearGradient colors={GRADIENTS.primary} style={styles.gameFace}>
              <Icon name="sparkles" size={18} color="#FFFFFF" />
            </LinearGradient>
          ) : (
            <AppFace platform={n.app} size={40} />
          )}
          <View style={styles.text}>
            <View style={styles.meta}>
              {n.app !== 'game' ? <AppFace platform={n.app} size={13} /> : null}
              <Text numberOfLines={1} style={styles.metaText}>{`${app.name} · ${ago(n.at, now)}`}</Text>
              {!n.read ? <View style={[styles.dot, { backgroundColor: app.color }]} /> : null}
            </View>
            {n.title ? (
              <Text numberOfLines={2} style={styles.title}>
                {n.title}
              </Text>
            ) : null}
            <Text numberOfLines={3} style={styles.body}>
              {n.body}
            </Text>
          </View>
          {photo ? <Photo photo={photo} style={styles.thumb} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.xl, paddingHorizontal: SPACING.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  unread: { backgroundColor: COLORS.surface2 },
  pressed: { opacity: 0.85 },
  gameFace: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { flexShrink: 1, color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12, lineHeight: 16 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 19, marginTop: 3 },
  body: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 13.5, lineHeight: 19, marginTop: 2 },
  thumb: { width: 52, height: 52, borderRadius: 10 },
  clear: { alignSelf: 'center', paddingHorizontal: 18, paddingVertical: 9, borderRadius: 18, backgroundColor: COLORS.surface2 },
  clearText: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 13.5, lineHeight: 18 },
});
