import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
// expo-router 58 runs its own tab navigator: the bar gets an emitter and navigateToTab, not `navigation`.
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';

type Glyph = keyof typeof Ionicons.glyphMap;

/** Per-tab glyph (outline when idle, filled when focused) and color. */
export const TAB_META: Record<string, { icon: string; color: string }> = {
  index: { icon: 'layers', color: COLORS.primary },
  studio: { icon: 'mic', color: COLORS.secondary },
  social: { icon: 'chatbubbles', color: COLORS.accent },
  life: { icon: 'heart', color: '#FF7EBD' },
  empire: { icon: 'trophy', color: COLORS.gold },
};

function TabItem({
  label,
  icon,
  color,
  focused,
  onPress,
  onLongPress,
}: {
  label: string;
  icon: string;
  color: string;
  focused: boolean;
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
      accessibilityLabel={label}
    >
      <Ionicons
        name={(focused ? icon : `${icon}-outline`) as Glyph}
        size={23}
        color={focused ? color : COLORS.textMuted}
      />
      <Text variant="label" color={focused ? COLORS.text : COLORS.textMuted} style={styles.label} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
    </Pressable>
  );
}

/**
 * The dock: a plain bar along the bottom edge. The screen you're on lights
 * up in its color; everything else stays out of the way.
 */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, SPACING.sm) }]}>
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
            color={meta.color}
            focused={focused}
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
    paddingTop: SPACING.sm + 2,
    backgroundColor: 'rgba(8,13,26,0.97)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingBottom: 2 },
  label: { fontSize: 9.5, letterSpacing: 0.8 },
});
