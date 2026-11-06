import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { Orb3D } from '../../components/fx/Orb3D';
import {
  SegmentedControl,
  type Segment,
} from '../../components/ui/SegmentedControl';
import { Hint } from '../../components/ui/Hint';
import { OverviewSection } from '../../components/empire/OverviewSection';
import { BusinessSection } from '../../components/empire/BusinessSection';
import { BadgesSection } from '../../components/empire/BadgesSection';
import { MogulSection } from '../../components/empire/MogulSection';
import { useRevealed } from '../../hooks/useGuide';
import { syncDisclosure } from '../../systems/guide/sync';
import { COLORS, SPACING } from '../../constants/theme';

type Tab = 'overview' | 'business' | 'mogul';

const SEGMENTS: readonly Segment<Tab>[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'business', label: 'Business' },
  { key: 'mogul', label: 'Mogul' },
];

const isTab = (t: unknown): t is Tab => t === 'overview' || t === 'business' || t === 'mogul';

/**
 * Empire — the business side of the career: stage, level, badges, labels,
 * tours and PR. One header, a segmented control, and a single focused
 * section at a time. Business appears once the career has business to do
 * (a label offer, a controversy, real fans); Mogul once a label or a
 * business of their own is within reach (systems/guide/disclosure). What the
 * artist owns and where they live is in Life.
 */
export default function Empire() {
  const { section, at } = useLocalSearchParams<{ section?: string; at?: string }>();
  const business = useRevealed('business');
  const mogul = useRevealed('mogul');
  const [tab, setTab] = useState<Tab>('overview');

  // An alert can open a section directly (`at` makes a repeat tap count).
  useEffect(() => {
    if (!isTab(section)) return;
    syncDisclosure();
    setTab(section);
  }, [section, at]);

  const segments = SEGMENTS.filter((s) => s.key === 'overview' || (s.key === 'business' && business) || (s.key === 'mogul' && mogul));
  const shown: Tab = segments.some((s) => s.key === tab) ? tab : 'overview';

  return (
    <Screen scroll>
      <ScreenHeader
        eyebrow="YOUR EMPIRE"
        title="Empire"
        subtitle={segments.length > 1 ? 'Stage, legacy, labels, tours and PR.' : 'Your stage, your level, your legacy.'}
        accent={COLORS.gold}
        right={<Orb3D size={52} color={COLORS.gold} icon="trophy" />}
      />
      <Hint screen="empire" />
      {segments.length > 1 ? (
        <SegmentedControl segments={segments} value={shown} onChange={setTab} style={styles.segment} />
      ) : null}
      {shown === 'overview' && (
        <>
          <OverviewSection />
          <BadgesSection />
        </>
      )}
      {shown === 'business' && <BusinessSection />}
      {shown === 'mogul' && <MogulSection />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { marginBottom: SPACING.lg },
});
