import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
// expo-router 58 runs its own tab navigator: the bar gets an emitter and navigateToTab, not `navigation`.
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNotificationStore } from '../../store/notificationStore';
import { COLORS, FONTS, GRADIENTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';

type Glyph = keyof typeof Ionicons.glyphMap;

/** Per-tab glyph (outline when idle, filled when open) and the color of its screen. */
export const TAB_META: Record<string, { icon: string; color: string }> = {
  index: { icon: 'home', color: COLORS.primary },
  career: { icon: 'star', color: COLORS.primary },
  studio: { icon: 'mic', color: COLORS.primary },
  social: { icon: 'people', color: COLORS.primary },
  more: { icon: 'grid', color: COLORS.primary },
};

const IDLE = '#7E7799';
const SLAB = '#171231';

function TabItem({
  label,
  icon,
  focused,
  badge,
  onPress,
  onLongPress,
}: {
  label: string;
  icon: string;
  focused: boolean;
  badge: number;
  onPress: () => void;
  onLongPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.item}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge > 0 ? `${label}, ${badge} new` : label}
    >
      {({ pressed }) => (
        <>
          <View style={[styles.slot, pressed && !focused && styles.slotPressed]}>
            {/* The open tab's icon sits on a lit purple pill — the one thing on the bar that glows. */}
            {focused ? (
              <LinearGradient
                colors={GRADIENTS.primary}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={[StyleSheet.absoluteFill, styles.pill]}
              />
            ) : null}
            <Ionicons
              name={(focused ? icon : `${icon}-outline`) as Glyph}
              size={focused ? 21 : 22}
              color={focused ? '#FFFFFF' : IDLE}
            />
            {badge > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
              </View>
            ) : null}
          </View>
          <Text numberOfLines={1} style={[styles.label, focused ? styles.labelOn : styles.labelOff]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/**
 * The tab bar: five tabs on an opaque slab, lit along its top edge. The open
 * one rides a purple pill with a filled glyph and a white label; the rest are
 * outline glyphs in grey. Social carries a red count when the apps have
 * something new.
 */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const unread = useNotificationStore((s) => s.items.reduce((n, i) => n + (!i.read && i.app !== 'game' ? 1 : 0), 0));
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, SPACING.sm) }]}>
      <View style={styles.topLight} />
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const meta = TAB_META[route.name] ?? { icon: 'ellipse', color: COLORS.primary };
        const label = typeof options.title === 'string' ? options.title : route.name;

        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        const onLongPress = () => emitter.emit({ type: 'tabLongPress', target: route.key });

        return (
          <TabItem
            key={route.key}
            label={label}
            icon={meta.icon}
            focused={focused}
            badge={route.name === 'social' ? unread : 0}
            onPress={onPress}
            onLongPress={onLongPress}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: SPACING.sm,
    backgroundColor: SLAB,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.5)',
  },
  // The lit edge along the top of the slab, inside the dark hairline.
  topLight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.11)',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingBottom: 2 },
  slot: {
    width: 56,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  slotPressed: { opacity: 0.6 },
  pill: { borderRadius: 16, boxShadow: '0px 4px 12px rgba(108,59,242,0.5)' },
  label: { fontFamily: FONTS.families.body['600'], fontSize: 11, lineHeight: 14, letterSpacing: -0.1 },
  labelOn: { color: COLORS.text, fontFamily: FONTS.families.body['700'] },
  labelOff: { color: IDLE },
  badge: {
    position: 'absolute',
    top: 0,
    right: 11,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: COLORS.negative,
    borderWidth: 2,
    borderColor: SLAB,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontFamily: FONTS.families.body['700'], fontSize: 9.5, lineHeight: 11 },
});
