import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../store/gameStore';
import { useMetaStore } from '../../store/metaStore';
import { useIdentityStore } from '../../store/identityStore';
import { CHALLENGES, getChallenge } from '../../data/meta/challenges';
import { getWeeklyChallenge } from '../../data/meta/weeklyChallenges';
import { getDream } from '../../data/identity/dreams';
import { startRun } from '../../systems/meta/challengeEngine';
import { liveStreak, weeklyIndex } from '../../systems/meta/weeklyChallenge';
import { titleCollection } from '../../systems/legacy/careerTitles';
import { IDENTITY_TITLES } from '../../systems/legacy/chronicleEngine';
import { getSyncAdapter } from '../../systems/sync';
import { saveProgress } from '../../systems/persistence';
import type { IdentityLabel } from '../../types/legacy';
import type { CommunityLegend } from '../../types/sync';
import type { CareerTitleDef } from '../../types/titles';
import { formatFanCount } from '../../utils/statHelpers';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Grid } from '../ui/Grid';
import { ListGroup } from '../ui/ListGroup';
import { RuleLabel } from '../ui/RuleLabel';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { PressableScale } from '../ui/PressableScale';
import { Tile3D } from '../fx/Tile3D';

type Glyph = keyof typeof Ionicons.glyphMap;

function Figure({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.figure}>
      <Text variant="metric" color={color} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="label" muted center numberOfLines={1} style={styles.figureLabel}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Story · The bloodline: everything that outlives a life. Lifetime legacy,
 * the weekly streak, the career titles and ribbons collected across lives
 * (and the ones still missing), the life challenges, dreams that came true,
 * the past lives still out in the world, and the Hall of Fame.
 */
export function BloodlineZoom() {
  const week = useGameStore((s) => s.week);
  const run = useIdentityStore((s) => s.challenge);
  const lifetimeLegacy = useMetaStore((s) => s.lifetimeLegacy);
  const totalCareers = useMetaStore((s) => s.totalCareers);
  const earned = useMetaStore((s) => s.identitiesEarned);
  const pastLives = useMetaStore((s) => s.pastLives);
  const completed = useMetaStore((s) => s.challengesCompleted);
  const dreamsEarned = useMetaStore((s) => s.dreamsEarned);
  const titlesEarned = useMetaStore((s) => s.titlesEarned);
  const weekly = useMetaStore((s) => s.weekly);
  const [picked, setPicked] = useState<CareerTitleDef | null>(null);
  const [hof, setHof] = useState<CommunityLegend[]>([]);

  useEffect(() => {
    let alive = true;
    getSyncAdapter()
      .fetchHallOfFame(8)
      .then((l) => alive && setHof(l))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const current = run ? getChallenge(run.id) : undefined;
  const doneIds = new Set(completed.map((c) => c.id));
  const titles = titleCollection(titlesEarned);
  const streak = liveStreak(weekly, weeklyIndex(Date.now()));

  const take = (id: string) => {
    const def = getChallenge(id);
    if (!def) return;
    useIdentityStore.getState().setChallenge(startRun(def, week));
    useGameStore.getState().addStoryLine(`You took on a life challenge: ${def.title}.`, 'personal', 'identity:challenge');
    saveProgress();
  };

  return (
    <View>
      <Grid columns={3} gap={SPACING.sm} style={styles.figures}>
        <Figure value={lifetimeLegacy.toLocaleString('en-US')} label="LIFETIME LEGACY" color={COLORS.gold} />
        <Figure value={`${totalCareers}`} label={totalCareers === 1 ? 'LIFE LIVED' : 'LIVES LIVED'} color={COLORS.primary} />
        <Figure value={`${streak}`} label="WEEKS IN A ROW" color={COLORS.positive} />
      </Grid>

      {/* ─── Titles ─── */}
      <RuleLabel color={COLORS.gold}>{`CAREER TITLES · ${titles.have.length}/${titles.have.length + titles.missing.length}`}</RuleLabel>
      <View style={styles.chips}>
        {titles.have.map(({ def, count }) => (
          <PressableScale key={def.id} onPress={() => setPicked(def)} scaleTo={0.95}>
            <View style={[styles.chip, { borderColor: withAlpha(def.color, 0.55), backgroundColor: withAlpha(def.color, 0.12) }]}>
              <Ionicons name={def.icon as Glyph} size={12} color={def.color} />
              <Text variant="caption" weight="semibold" color={COLORS.text}>
                {`${def.label}${count > 1 ? ` ×${count}` : ''}`}
              </Text>
            </View>
          </PressableScale>
        ))}
        {titles.missing.map(({ def }) => (
          <PressableScale key={def.id} onPress={() => setPicked(def)} scaleTo={0.95}>
            <View style={styles.chip}>
              <Ionicons name="lock-closed" size={11} color={COLORS.textMuted} />
              <Text variant="caption" color={COLORS.textMuted}>
                {def.label}
              </Text>
            </View>
          </PressableScale>
        ))}
      </View>
      <Text variant="caption" color={picked ? COLORS.textSecondary : COLORS.textMuted} center style={styles.pickedLine}>
        {picked
          ? `${picked.label}: ${(titlesEarned[picked.id] ?? 0) > 0 ? picked.blurb : picked.hint}`
          : 'Titles are given when a life ends. Tap one to see how it’s earned.'}
      </Text>

      {/* ─── Ribbons ─── */}
      <RuleLabel color={COLORS.gold}>{`RIBBONS · ${Object.keys(earned).length}/${Object.keys(IDENTITY_TITLES).length}`}</RuleLabel>
      <View style={styles.chips}>
        {(Object.keys(IDENTITY_TITLES) as IdentityLabel[]).map((id) => {
          const n = earned[id] ?? 0;
          return (
            <View key={id} style={[styles.chip, n > 0 && styles.goldOn]}>
              <Text variant="caption" weight={n > 0 ? 'semibold' : 'regular'} color={n > 0 ? COLORS.gold : COLORS.textMuted}>
                {`${IDENTITY_TITLES[id].replace(/^The /, '')}${n > 1 ? ` ×${n}` : ''}`}
              </Text>
            </View>
          );
        })}
      </View>
      <Text variant="caption" muted center style={styles.pickedLine}>
        One ribbon per life: who the world remembers you as.
      </Text>

      {/* ─── Weekly challenges ─── */}
      {weekly.history.length > 0 ? (
        <>
          <RuleLabel color={COLORS.positive}>{`WEEKLY CHALLENGES · ${weekly.total} DONE · BEST STREAK ${weekly.best}`}</RuleLabel>
          <ListGroup>
            {weekly.history.slice(0, 6).map((h) => {
              const def = getWeeklyChallenge(h.id);
              return (
                <View key={h.index} style={styles.row}>
                  <Ionicons name={(def?.icon ?? 'flag') as Glyph} size={16} color={def?.color ?? COLORS.positive} />
                  <Text variant="body" style={styles.flex}>
                    {def?.title ?? h.id}
                  </Text>
                  <Text variant="caption" muted>
                    {h.artistName}
                  </Text>
                </View>
              );
            })}
          </ListGroup>
        </>
      ) : null}

      {/* ─── Life challenges ─── */}
      <RuleLabel color={COLORS.accent}>{`LIFE CHALLENGES · ${doneIds.size}/${CHALLENGES.length}`}</RuleLabel>
      <Text variant="caption" muted center style={styles.lead}>
        A kind of life to try and live, any time. Finish one and it pays lifetime legacy, forever.
      </Text>
      {current && run ? (
        <View style={[styles.current, { borderColor: withAlpha(current.color, 0.45) }]}>
          <View style={styles.rowTight}>
            <Tile3D icon={current.icon} color={current.color} size={36} />
            <View style={styles.flex}>
              <Text variant="label" color={current.color}>
                {run.completedWeek !== null ? 'COMPLETED THIS LIFE' : 'YOUR LIFE CHALLENGE'}
              </Text>
              <Text variant="subheading">{current.title}</Text>
            </View>
          </View>
          {current.steps.map((s, i) => (
            <View key={s.label} style={styles.stepRow}>
              <Ionicons name={run.done[i] ? 'checkmark-circle' : 'ellipse-outline'} size={15} color={run.done[i] ? COLORS.positive : COLORS.textMuted} />
              <Text variant="caption" color={run.done[i] ? COLORS.text : COLORS.textSecondary}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      <ListGroup>
        {CHALLENGES.map((c) => {
          const done = doneIds.has(c.id);
          const mine = run?.id === c.id;
          return (
            <View key={c.id} style={styles.row}>
              <Ionicons name={(done ? 'checkmark-circle' : c.icon) as Glyph} size={18} color={done ? COLORS.positive : c.color} />
              <View style={styles.flex}>
                <Text variant="body" weight="semibold">
                  {c.title}
                </Text>
                <Text variant="caption" muted>
                  {`${c.blurb} +${c.legacy} legacy`}
                </Text>
              </View>
              {mine ? (
                <Text variant="label" color={c.color}>
                  ON IT
                </Text>
              ) : (
                <Button label={run ? 'Switch' : 'Take it on'} variant="secondary" onPress={() => take(c.id)} />
              )}
            </View>
          );
        })}
      </ListGroup>

      {/* ─── Dreams ─── */}
      {Object.keys(dreamsEarned).length > 0 ? (
        <>
          <RuleLabel color={COLORS.gold}>DREAMS THAT CAME TRUE</RuleLabel>
          <View style={styles.chips}>
            {Object.entries(dreamsEarned).map(([id, n]) => (
              <View key={id} style={[styles.chip, styles.goldOn]}>
                <Text variant="caption" color={COLORS.gold}>
                  {`${getDream(id)?.label ?? id}${(n ?? 0) > 1 ? ` ×${n}` : ''}`}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* ─── Past lives ─── */}
      <RuleLabel color={COLORS.primary}>{`PAST LIVES · ${pastLives.length}`}</RuleLabel>
      {pastLives.length === 0 ? (
        <Text variant="caption" muted center>
          When this life ends, this artist lives on in the next world: on the radio, in the comparisons, in the samples.
        </Text>
      ) : (
        <ListGroup>
          {pastLives.map((p) => (
            <View key={p.id} style={styles.row}>
              <View style={styles.flex}>
                <Text variant="subheading">{p.artistName}</Text>
                <Text variant="caption" muted style={styles.small}>
                  {`${p.identityTitle} · ${p.died ? `died at ${p.ageAtEnd}` : `retired at ${p.ageAtEnd}`} · peak ${formatFanCount(p.peakFans)} fans`}
                </Text>
                {p.hits.length > 0 ? (
                  <Text variant="caption" color={COLORS.textSecondary} style={styles.small}>
                    {p.hits.map((h) => `"${h.title}"${h.peak ? ` #${h.peak}` : ''}`).join(' · ')}
                  </Text>
                ) : null}
              </View>
              <Text variant="label" color={p.died ? COLORS.textMuted : COLORS.positive}>
                {p.died ? 'ESTATE' : 'STILL OUT THERE'}
              </Text>
            </View>
          ))}
        </ListGroup>
      )}

      {/* ─── Hall of Fame ─── */}
      {hof.length > 0 ? (
        <>
          <RuleLabel color={COLORS.gold}>HALL OF FAME</RuleLabel>
          <ListGroup>
            {hof.map((h, i) => (
              <View key={h.id} style={styles.row}>
                <Text variant="caption" color={COLORS.accent} style={styles.rank}>
                  {`#${i + 1}`}
                </Text>
                <View style={styles.flex}>
                  <Text variant="body">
                    {h.artistName}
                    {!h.seeded ? (
                      <Text variant="caption" color={COLORS.accent}>
                        {' (you)'}
                      </Text>
                    ) : null}
                  </Text>
                  <Text variant="caption" muted>
                    {`${h.identityTitle} · ${h.legacyTotal} · ${h.era}`}
                  </Text>
                </View>
              </View>
            ))}
          </ListGroup>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  small: { marginTop: 3, lineHeight: 17 },
  lead: { marginBottom: SPACING.md, lineHeight: 18 },
  figures: { marginTop: SPACING.sm },
  figure: { alignItems: 'center', gap: 2, paddingVertical: SPACING.sm },
  figureLabel: { fontSize: 8.5, letterSpacing: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  goldOn: { borderColor: withAlpha(COLORS.gold, 0.5), backgroundColor: withAlpha(COLORS.gold, 0.08) },
  pickedLine: { marginTop: SPACING.sm, lineHeight: 18, paddingHorizontal: SPACING.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2 },
  rowTight: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  current: { borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md, marginBottom: SPACING.sm },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: 6 },
  rank: { width: 28 },
});
