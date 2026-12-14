import React from 'react';
import { View, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, FONTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { GlossIcon, Icon } from './Icon';

export interface HeaderAction {
  icon: string;
  color?: string;
  label: string;
  onPress: () => void;
  /** A red count on the icon (0 hides it). */
  badge?: number;
  /** Draw it as a glossy object instead of a flat glyph. */
  gloss?: boolean;
}

/** One icon button in a header, with an optional red count. */
export function HeaderButton({ icon, color = COLORS.primaryLight, label, onPress, badge, gloss }: HeaderAction) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
      {gloss ? <GlossIcon name={icon} size={24} color={color} pad={0.12} /> : <Icon name={icon} size={24} color={color} />}
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

interface Props {
  title: string;
  /** Show the back arrow: true (go back), a handler, or false. Defaults to "if there is somewhere to go back to". */
  back?: boolean | (() => void);
  actions?: HeaderAction[];
  /** Anything else on the right. */
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** A page's header: the back arrow, the page's name, and its icon on the right. */
export function AppHeader({ title, back, actions, right, style }: Props) {
  const router = useRouter();
  const showBack = back === undefined ? router.canGoBack() : back !== false;
  const goBack = typeof back === 'function' ? back : () => (router.canGoBack() ? router.back() : router.replace('/(game)'));
  return (
    <View style={[styles.bar, style]}>
      {showBack ? (
        <Pressable onPress={goBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back" style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="chevron-back" size={26} color={COLORS.text} />
        </Pressable>
      ) : null}
      <Text numberOfLines={1} style={[styles.title, !showBack && styles.titleFlush]}>
        {title}
      </Text>
      <View style={styles.right}>
        {actions?.map((a) => <HeaderButton key={a.label} {...a} />)}
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: SPACING.base - 4,
  },
  back: { width: 36, height: 40, alignItems: 'flex-start', justifyContent: 'center', marginRight: 2 },
  pressed: { opacity: 0.6 },
  title: {
    flex: 1,
    color: COLORS.text,
    fontFamily: FONTS.families.body['800'],
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.6,
  },
  titleFlush: { marginLeft: 4 },
  right: { flexDirection: 'row', alignItems: 'center', gap: SPACING.base },
  action: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 3,
    right: 2,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: COLORS.negative,
    borderWidth: 2,
    borderColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontFamily: FONTS.families.body['700'], fontSize: 9.5, lineHeight: 11 },
});
