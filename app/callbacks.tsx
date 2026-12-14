import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useIdentityStore } from '../store/identityStore';
import { useGameStore } from '../store/gameStore';
import { pastSeedLines, seedLines, type PastSeedLine, type SeedLine, type SeedWhoKind } from '../systems/identity/seedEngine';
import { Page } from '../components/kit/Page';
import { SectionHeader } from '../components/kit/SectionHeader';
import { Surface } from '../components/kit/Surface';
import { Icon, IconTile } from '../components/kit/Icon';
import { ListGroup } from '../components/ui/ListGroup';
import { Text } from '../components/ui/Typography';
import { COLORS, FONTS, RADIUS, SPACING } from '../constants/theme';

/** Who the seed is about decides its icon. Never how it will go. */
const WHO: Record<SeedWhoKind, { icon: string; color: string }> = {
  rival: { icon: 'flame', color: '#FF8A3D' },
  person: { icon: 'heart', color: '#FF5C8A' },
  someone: { icon: 'person', color: '#9E7DFF' },
  nobody: { icon: 'time', color: COLORS.gold },
};

/** Past seeds behind the artist: the ones that showed up, and the ones let go. */
const PAST_KEPT = 8;

/**
 * Might Come Back: the choices that aren't finished with the artist.
 *
 * Every line is a deed in the game's own words and when it happened, so an
 * ordinary choice reads as a bet the moment it's made. No odds and no
 * months-to-go: a line only says it could surface any time now, or that it
 * is fading. Under them, the last few that came back or were let go, so a
 * seed never disappears without the player seeing it leave.
 */
export default function Callbacks() {
  const seeds = useIdentityStore((s) => s.seeds);
  const log = useIdentityStore((s) => s.seedLog);
  const week = useGameStore((s) => s.week);

  const lines = useMemo(() => seedLines(seeds, week), [seeds, week]);
  const past = useMemo(() => pastSeedLines(log, week).slice(0, PAST_KEPT), [log, week]);

  return (
    <Page title="Might Come Back">
      <Text style={styles.intro}>Some of what you do doesn’t end when the month does.</Text>

      {lines.length > 0 ? (
        <ListGroup divider="text" style={styles.group}>
          {lines.map((line) => (
            <SeedRow key={line.id} line={line} />
          ))}
        </ListGroup>
      ) : (
        <Surface tone="well" radius={RADIUS.lg} style={styles.empty}>
          <IconTile name="time" color={COLORS.gold} size={52} />
          <Text style={styles.emptyTitle}>Nothing out there yet</Text>
          <Text style={styles.emptyBody}>
            Lend someone money. Leave someone on read. Make a promise. When a choice might come back to you, it shows up here.
          </Text>
        </Surface>
      )}

      {past.length > 0 ? (
        <>
          <SectionHeader title="Behind You" />
          <ListGroup divider="text">
            {past.map((p) => (
              <PastRow key={p.id} line={p} />
            ))}
          </ListGroup>
        </>
      ) : null}
    </Page>
  );
}

function SeedRow({ line }: { line: SeedLine }) {
  const who = WHO[line.who];
  const state = line.fading ? 'Fading' : line.stirring ? 'Could come back any time' : null;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${line.note} ${line.when}.${state ? ` ${state}.` : ''}`}>
      <IconTile name={who.icon} color={who.color} size={48} dim={line.fading} />
      <View style={styles.text}>
        <Text style={[styles.note, line.fading && styles.noteFading]}>{line.note}</Text>
        <View style={styles.meta}>
          <Text style={styles.when}>{line.when}</Text>
          {state ? (
            <>
              <View style={styles.dot} />
              <Text style={[styles.state, { color: line.fading ? COLORS.textMuted : COLORS.gold }]}>{state}</Text>
            </>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function PastRow({ line }: { line: PastSeedLine }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${line.note} ${line.when}.`}>
      <View style={styles.pastIcon}>
        <Icon name={line.cameBack ? 'time' : 'hourglass-outline'} size={20} color={line.cameBack ? COLORS.gold : COLORS.textMuted} />
      </View>
      <View style={styles.text}>
        <Text style={styles.pastNote}>{line.note}</Text>
        <Text numberOfLines={1} style={styles.pastWhen}>
          {line.title ? `${line.when} · ${line.title}` : line.when}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.families.body['500'],
    fontSize: 14,
    lineHeight: 20,
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  group: { marginBottom: SPACING.sm },

  row: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md, paddingHorizontal: 14, paddingVertical: 14 },
  text: { flex: 1, minWidth: 0 },
  note: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 15.5, lineHeight: 22, letterSpacing: -0.2 },
  noteFading: { color: COLORS.textSecondary },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 4 },
  when: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18 },
  dot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: COLORS.textMuted, marginHorizontal: 7 },
  state: { fontFamily: FONTS.families.body['600'], fontSize: 13, lineHeight: 18 },

  empty: { alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.xl, gap: SPACING.sm },
  emptyTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 17, lineHeight: 22, marginTop: SPACING.xs },
  emptyBody: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.families.body['500'],
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },

  pastIcon: { width: 48, alignItems: 'center', paddingTop: 1 },
  pastNote: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 14.5, lineHeight: 20 },
  pastWhen: { color: COLORS.textMuted, fontFamily: FONTS.families.body['500'], fontSize: 12.5, lineHeight: 17, marginTop: 3 },
});
