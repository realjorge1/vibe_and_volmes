import React from 'react';
import { View, ScrollView, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { RosterFighter } from '../../data/roster';
import { getArchetype, buildStartingStats } from '../../data/archetypes';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { formatFanCount, formatMoney } from '../../utils/statHelpers';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { FighterArt } from './FighterArt';
import { SelectTopBar } from './SelectTopBar';

interface Props {
  roster: readonly RosterFighter[];
  /** The fighter under the cursor (shown big). */
  focused: RosterFighter;
  onFocus: (f: RosterFighter) => void;
  onSelect: () => void;
  onRandom: () => void;
  /** Shown over the roster for a child continuing the family name. */
  banner?: string;
}

const PAD = SPACING.lg - 4;

function startingSkills(f: RosterFighter) {
  const s = buildStartingStats(getArchetype(f.archetype));
  return [
    { label: 'Vocals', value: s.vocalSkill, color: f.color },
    { label: 'Songwriting', value: s.writing, color: f.color },
    { label: 'Charisma', value: s.charisma, color: f.color },
    { label: 'Authenticity', value: s.authenticity, color: f.color },
    { label: 'Creativity', value: s.creativity, color: f.color },
    { label: 'Discipline', value: s.discipline, color: f.color },
  ];
}

/** Browse the starting stories and their skill profiles. */
export function RosterSelect({ roster, focused, onFocus, onSelect, onRandom, banner }: Props) {
  const { width } = useWindowDimensions();
  const w = Math.min(width, 560);
  const heroW = w - PAD * 2;
  const heroH = Math.round(Math.max(200, Math.min(300, heroW * 0.74)));
  const tileW = Math.floor((heroW - SPACING.sm * 2) / 3);
  const tileH = Math.round(tileW * 0.96);
  const def = getArchetype(focused.archetype);

  return (
    <View style={styles.root}>
      <SelectTopBar title="Choose your starting story" onRandom={onRandom} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {banner ? (
          <Text variant="caption" color={COLORS.gold} center style={styles.banner}>
            {banner}
          </Text>
        ) : null}

        <View style={[styles.hero, { height: heroH, borderColor: COLORS.border }]}>
          <FighterArt appearance={focused.appearance} width={heroW - 4} height={heroH - 4} radius={RADIUS.xl - 2} fill={0.5} />
          <LinearGradient
            colors={['rgba(18,14,36,0)', 'rgba(18,14,36,0.35)', 'rgba(18,14,36,0.94)']}
            locations={[0, 0.5, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.heroRound]}
          />
          <View style={styles.heroText}>
            <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.name}>
              {def.label}
            </Text>
            <Text variant="caption" color={COLORS.textSecondary} numberOfLines={2} style={styles.flavor}>
              {def.flavor}
            </Text>
          </View>
        </View>

        <View style={styles.skills}>
          {startingSkills(focused).map(({ label, value }) => (
            <View key={label} style={styles.skill}>
              <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>{label}</Text>
              <Text variant="caption" weight="bold">{value}</Text>
            </View>
          ))}
        </View>
        <Text variant="caption" color={COLORS.textSecondary} center style={styles.startLine}>
          {`Starts with ${formatMoney(def.startingMoney)} and ${formatFanCount(def.startingFans)} fans`}
        </Text>

        {/* The roster: three across, two down. */}
        <View style={styles.roster}>
          {roster.map((f) => {
            const on = f.archetype === focused.archetype;
            return (
              <Pressable
                key={f.archetype}
                onPress={() => onFocus(f)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={getArchetype(f.archetype).label}
              >
                <View style={[styles.tile, { width: tileW, height: tileH, borderColor: on ? COLORS.primary : COLORS.border }]}>
                  <FighterArt appearance={f.appearance} width={tileW - 6} height={tileH - 6} radius={RADIUS.md - 2} fill={0.5} />
                  <View style={styles.tileLabel}>
                    <Text variant="label" color="#FFFFFF" numberOfLines={1} style={styles.tileText}>
                      {f.short}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button label="Customize artist" icon="arrow-forward" variant="brand" size="lg" onPress={onSelect} fullWidth />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: PAD, paddingBottom: SPACING.base },
  banner: { marginBottom: SPACING.sm },
  hero: {
    borderRadius: RADIUS.xl,
    borderWidth: 2,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceSolid,
  },
  heroRound: { borderRadius: RADIUS.xl - 2 },
  heroText: { position: 'absolute', left: SPACING.base, right: SPACING.base, bottom: SPACING.md },
  name: {
    color: '#FFFFFF',
    fontFamily: FONTS.families.body['800'],
    fontSize: 31,
    lineHeight: 37,
    letterSpacing: -0.8,
  },
  flavor: { marginTop: 2 },
  skills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: SPACING.xs, marginTop: SPACING.md },
  skill: { flexBasis: '48%', flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.xs, padding: SPACING.xs },
  startLine: { marginTop: SPACING.md },
  roster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  tile: {
    borderRadius: RADIUS.md + 1,
    borderWidth: 3,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceSolid,
  },
  tileLabel: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 3, alignItems: 'center', backgroundColor: 'rgba(18,14,36,0.72)' },
  tileText: { fontSize: 9.5, letterSpacing: 0.4 },
  footer: { paddingHorizontal: PAD, paddingTop: SPACING.sm, paddingBottom: SPACING.sm },
});
