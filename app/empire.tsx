import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useRevealed } from '../hooks/useGuide';
import { Page } from '../components/kit/Page';
import { SegmentedControl, type Segment } from '../components/ui/SegmentedControl';
import { OverviewSection } from '../components/empire/OverviewSection';
import { MogulSection } from '../components/empire/MogulSection';
import { SPACING } from '../constants/theme';

type Tab = 'overview' | 'mogul';

const SEGMENTS: readonly Segment<Tab>[] = [
  { key: 'overview', label: 'Career Stage' },
  { key: 'mogul', label: 'Mogul' },
];

/**
 * Career Stage: the level, the stage and what it opens, plaques, the era,
 * legacy, discography and the history. Mogul (your own label and
 * businesses) sits beside it once it's within reach.
 */
export default function Empire() {
  const { tab: start } = useLocalSearchParams<{ tab?: string }>();
  const mogul = useRevealed('mogul');
  const [tab, setTab] = useState<Tab>(start === 'mogul' ? 'mogul' : 'overview');
  const shown: Tab = mogul ? tab : 'overview';

  return (
    <Page title={shown === 'mogul' ? 'Mogul' : 'Career Stage'}>
      {mogul ? <SegmentedControl segments={SEGMENTS} value={shown} onChange={setTab} style={styles.tabs} /> : null}
      {shown === 'overview' ? <OverviewSection /> : <MogulSection />}
    </Page>
  );
}

const styles = StyleSheet.create({
  tabs: { marginTop: SPACING.xs, marginBottom: SPACING.base },
});
