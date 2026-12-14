import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, GUTTER, SPACING } from '../../constants/theme';
import { ScreenBackdrop } from '../fx/Backdrop';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Color of the stage light when this screen paints its own backdrop. */
  tint?: string;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  /** Let the first child (a GameHero) paint under the status bar. */
  fullBleedTop?: boolean;
}

/**
 * A screen on the stage: transparent over the ambient light the tabs share,
 * or painting its own when it stands alone (modals, the song flow).
 */
export function Screen({
  children,
  scroll = false,
  padded = true,
  tint,
  style,
  contentStyle,
  fullBleedTop,
}: Props) {
  const inner = (
    <View style={[padded && styles.padded, !scroll && styles.flex, contentStyle]}>
      {children}
    </View>
  );

  return (
    <View style={styles.flex}>
      <ScreenBackdrop tint={tint} />
      <SafeAreaView style={[styles.safe, style]} edges={fullBleedTop ? [] : ['top']}>
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.scrollContent, fullBleedTop && styles.solidPage]}
            showsVerticalScrollIndicator={false}
          >
            {inner}
          </ScrollView>
        ) : (
          inner
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  padded: { paddingHorizontal: GUTTER },
  scrollContent: { paddingBottom: SPACING['3xl'] },
  // Key art fades into COLORS.bg. The canvas behind it is lighter near the top, so
  // without this the fade's end shows as a hard line, worse the further you scroll.
  solidPage: { flexGrow: 1, backgroundColor: COLORS.bg },
});
