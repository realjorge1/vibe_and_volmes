import React from 'react';
import { View, ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, SPACING } from '../../constants/theme';
import { ScreenBackdrop } from '../fx/Backdrop';
import { AppHeader, type HeaderAction } from './AppHeader';

interface Props {
  title: string;
  /** See AppHeader: the back arrow. */
  back?: boolean | (() => void);
  actions?: HeaderAction[];
  headerRight?: React.ReactNode;
  /** Replaces the standard header (Home has its own). */
  header?: React.ReactNode;
  children: React.ReactNode;
  /** Pinned under the content (a Buy button, the Advance bar). */
  footer?: React.ReactNode;
  /** Scrolls by default; false for a screen that lays itself out. */
  scroll?: boolean;
  /** Content padding on the sides (default: the gutter). */
  padded?: boolean;
  /** This page sits above the tab bar, so it doesn't pad for the home indicator. */
  inTabs?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * A screen of the game: the violet canvas, a header pinned at the top (back
 * arrow, name, icon), the content scrolling under it, and an optional footer
 * pinned at the bottom.
 */
export function Page({
  title,
  back,
  actions,
  headerRight,
  header,
  children,
  footer,
  scroll = true,
  padded = true,
  inTabs,
  contentStyle,
}: Props) {
  const insets = useSafeAreaInsets();
  const bottomPad = inTabs ? 0 : insets.bottom;
  return (
    <View style={styles.root}>
      <ScreenBackdrop />
      <View style={{ paddingTop: insets.top }}>
        {header ?? <AppHeader title={title} back={back} actions={actions} right={headerRight} />}
      </View>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            padded && styles.padded,
            { paddingBottom: (footer ? SPACING.base : SPACING['2xl']) + (footer ? 0 : bottomPad) },
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, padded && styles.padded, contentStyle]}>{children}</View>
      )}
      {footer ? <View style={[styles.footer, { paddingBottom: SPACING.md + bottomPad }]}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Transparent: the canvas comes from ScreenBackdrop, or from the tabs' shared one.
  root: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  padded: { paddingHorizontal: GUTTER },
  footer: { paddingHorizontal: GUTTER, paddingTop: SPACING.sm },
});
