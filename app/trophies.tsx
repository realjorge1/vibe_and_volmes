import { useMemo, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import type { Trophy, TrophyKind, TrophyTier } from '../systems/goals/trophies';
import { useGameStore } from '../store/gameStore';
import { useMusicStore } from '../store/musicStore';
import { useCalendarStore } from '../store/calendarStore';
import { allRuns } from '../systems/charts/billboard';
import { buildShelf, shelvesByYear } from '../systems/goals/trophies';
import { AWARD_SHOW } from '../systems/calendar/awardsEngine';
import { Page } from '../components/kit/Page';
import { Surface } from '../components/kit/Surface';
import { SectionHeader } from '../components/kit/SectionHeader';
import { GlossIcon, Icon } from '../components/kit/Icon';
import { Sheet } from '../components/kit/Bits';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { COLORS, FONTS, RADIUS, SPACING, withAlpha } from '../constants/theme';

/** The metal each tier is cast in. */
const METAL: Record<TrophyTier, string> = {
  diamond: '#9EE7FF',
  platinum: '#E4E2F2',
  gold: COLORS.gold,
  silver: '#C9CEDB',
  bronze: '#D69062',
};

const ICON: Record<TrophyKind, string> = {
  award: 'trophy',
  nomination: 'ribbon',
  festival: 'mci:party-popper',
  'number-one': 'mci:numeric-1-circle',
  'top-ten': 'mci:chart-line-variant',
  cert: 'mci:album',
};

const KIND_LABEL: Record<TrophyKind, string> = {
  award: 'Award',
  nomination: 'Nomination',
  festival: 'Festival',
  'number-one': 'Chart',
  'top-ten': 'Chart',
  cert: 'Plaque',
};

/**
 * THE TROPHY ROOM.
 *
 * Every award, nomination, festival slot, number one, top ten and plaque the
 * career has earned, one shelf per year. Each item opens on the true story
 * of how it was won — the work, the year, the nominations it took — built by
 * `systems/goals/trophies` from the records the game already keeps.
 */
export default function Trophies() {
  const router = useRouter();
  const week = useGameStore((s) => s.week);
  const awards = useCalendarStore((s) => s.awardHistory);
  const festivals = useCalendarStore((s) => s.festivalHistory);
  const history = useMusicStore((s) => s.chartHistory);
  const discography = useMusicStore((s) => s.discography);
  const [open, setOpen] = useState<Trophy | null>(null);

  const shelf = useMemo(
    () => buildShelf({ awards, festivals, runs: allRuns(history, week), discography, show: AWARD_SHOW }),
    [awards, festivals, history, week, discography]
  );
  const years = useMemo(() => shelvesByYear(shelf.trophies), [shelf]);

  return (
    <>
      <Page title="Trophy Room" back>
        <View style={styles.counts}>
          <Count value={shelf.wins} label="Awards won" color={COLORS.gold} />
          <Count value={shelf.nominations} label="Nominations" color={COLORS.primaryLight} />
          <Count value={shelf.numberOnes} label="No. 1s" color={COLORS.accent} />
          <Count value={shelf.plaques} label="Plaques" color="#E4E2F2" />
        </View>

        {years.length === 0 ? (
          <Surface tone="well" radius={RADIUS.xl} style={styles.empty}>
            <GlossIcon name="trophy" size={52} color={withAlpha(COLORS.gold, 0.5)} />
            <Text style={styles.emptyTitle}>Your first one goes here.</Text>
            <Text style={styles.emptyBody}>
              Awards, number ones, festival slots and plaques all land on this wall. The goal card on
              Career shows exactly what the next one takes.
            </Text>
            <Button label="See your goal" variant="secondary" onPress={() => router.push('/(game)/career')} style={styles.emptyButton} />
          </Surface>
        ) : (
          years.map(({ year, items }) => (
            <View key={year}>
              <SectionHeader title={`Year ${year}`} meta={`${items.length} on the shelf`} />
              <Surface tone="well" radius={RADIUS.xl} style={styles.shelf}>
                {items.map((t) => (
                  <Pressable
                    key={t.id}
                    onPress={() => setOpen(t)}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.title}, ${t.sub}`}
                    style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
                  >
                    <View style={[styles.pedestal, { backgroundColor: withAlpha(METAL[t.tier], 0.1) }]}>
                      <GlossIcon name={ICON[t.kind]} size={40} color={METAL[t.tier]} pad={0.12} />
                    </View>
                    <Text numberOfLines={2} style={styles.cellTitle}>
                      {t.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.cellSub}>
                      {t.sub}
                    </Text>
                  </Pressable>
                ))}
              </Surface>
            </View>
          ))
        )}
      </Page>

      <Sheet visible={open !== null} onClose={() => setOpen(null)}>
        {open ? (
          <View style={styles.detail}>
            <View style={[styles.detailHalo, { backgroundColor: withAlpha(METAL[open.tier], 0.12) }]}>
              <GlossIcon name={ICON[open.kind]} size={84} color={METAL[open.tier]} pad={0.1} />
            </View>
            <View style={styles.detailTag}>
              <Icon name="time" size={11} color={COLORS.textMuted} />
              <Text style={styles.detailTagText}>{`${KIND_LABEL[open.kind].toUpperCase()} · YEAR ${open.year}`}</Text>
            </View>
            <Text style={[styles.detailTitle, { color: METAL[open.tier] }]}>{open.title}</Text>
            <Text style={styles.detailSub}>{open.sub}</Text>
            <Text style={styles.detailStory}>{open.story}</Text>
          </View>
        ) : null}
      </Sheet>
    </>
  );
}

function Count({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <Surface tone="flat" radius={RADIUS.lg} style={styles.count}>
      <Text style={[styles.countValue, { color }]}>{value}</Text>
      <Text numberOfLines={1} style={styles.countLabel}>
        {label}
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.82, transform: [{ scale: 0.97 }] },

  counts: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  count: { flex: 1, alignItems: 'center', paddingVertical: SPACING.md },
  countValue: { fontFamily: FONTS.families.display['800'], fontSize: 26, lineHeight: 31, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  countLabel: { color: COLORS.textMuted, fontFamily: FONTS.families.body['600'], fontSize: 10, lineHeight: 14 },

  shelf: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: SPACING.base, paddingHorizontal: SPACING.sm },
  cell: { width: '33.33%', alignItems: 'center', paddingHorizontal: SPACING.xs, marginBottom: SPACING.base },
  pedestal: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
  cellTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 12, lineHeight: 16, textAlign: 'center' },
  cellSub: { color: COLORS.textMuted, fontFamily: FONTS.families.body['500'], fontSize: 11, lineHeight: 15, textAlign: 'center', marginTop: 1 },

  empty: { alignItems: 'center', padding: SPACING.xl, marginTop: SPACING.base },
  emptyTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 18, lineHeight: 24, marginTop: SPACING.md },
  emptyBody: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: SPACING.sm },
  emptyButton: { marginTop: SPACING.base },

  detail: { alignItems: 'center', paddingTop: SPACING.sm, paddingBottom: SPACING.base },
  detailHalo: { width: 140, height: 140, borderRadius: 70, alignItems: 'center', justifyContent: 'center' },
  detailTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: SPACING.base },
  detailTagText: { color: COLORS.textMuted, fontFamily: FONTS.families.body['700'], fontSize: 10, lineHeight: 14, letterSpacing: 0.8 },
  detailTitle: { fontFamily: FONTS.families.display['800'], fontSize: 24, lineHeight: 30, letterSpacing: -0.6, textAlign: 'center', marginTop: SPACING.sm },
  detailSub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 15, lineHeight: 20, textAlign: 'center', marginTop: 2 },
  detailStory: { color: COLORS.text, fontFamily: FONTS.families.body['400'], fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: SPACING.base, paddingHorizontal: SPACING.sm },
});
