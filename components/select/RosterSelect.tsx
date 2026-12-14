import React from 'react';
import { View, ScrollView, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { RosterFighter } from '../../data/roster';
import { getArchetype, buildStartingStats } from '../../data/archetypes';
import { COLORS, FONTS, GAME, RADIUS, SPACING } from '../../constants/theme';
import { formatFanCount, formatMoney } from '../../utils/statHelpers';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { PowerBars, type Power } from '../game/PowerBars';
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

/** The six numbers a fighter brings, as fighting-game stat bars. */
export function powersOf(f: RosterFighter): Power[] {
  const s = buildStartingStats(getArchetype(f.archetype));
  return [
    { label: 'Vocals', value: s.vocalSkill, color: f.color },
    { label: 'Pen', value: s.writing, color: f.color },
    { label: 'Charisma', value: s.charisma, color: f.color },
    { label: 'Realness', value: s.authenticity, color: f.color },
    { label: 'Creative', value: s.creativity, color: f.color },
    { label: 'Hustle', value: s.discipline, color: f.color },
  ];
}

/**
 * CHOOSE YOUR ARTIST: a fighting-game character select. The fighter under
 * the cursor stands big at the top in their signature outfit, with their
 * name, their line and their stats; the roster of six sits under the thumb,
 * the picked tile framed in white. SELECT locks them in.
 */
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
      <SelectTopBar title="CHOOSE YOUR ARTIST" onRandom={onRandom} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {banner ? (
          <Text variant="caption" color={COLORS.gold} center style={styles.banner}>
            {banner}
          </Text>
        ) : null}

        {/* The fighter, big. */}
        <View style={[styles.hero, { height: heroH, borderColor: focused.color }]}>
          <FighterArt faceKey={focused.face} look={focused.look} width={heroW - 4} height={heroH - 4} radius={RADIUS.xl - 2} fill={0.3} />
          <LinearGradient
            colors={['rgba(18,14,36,0)', 'rgba(18,14,36,0.35)', 'rgba(18,14,36,0.94)']}
            locations={[0, 0.5, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.heroRound]}
          />
          <View style={styles.heroText}>
            <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.name}>
              {def.label.toUpperCase()}
            </Text>
            <Text variant="caption" color={COLORS.textSecondary} numberOfLines={2} style={styles.flavor}>
              {def.flavor}
            </Text>
          </View>
        </View>

        <PowerBars powers={powersOf(focused)} style={styles.powers} />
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
                <View style={[styles.tile, { width: tileW, height: tileH, borderColor: on ? GAME.focus : 'transparent' }]}>
                  <FighterArt faceKey={f.face} look={f.look} width={tileW - 6} height={tileH - 6} radius={RADIUS.md - 2} fill={0.5} />
                  {!on ? <View style={[StyleSheet.absoluteFill, styles.dim]} /> : null}
                  <View style={styles.tileLabel}>
                    <Text variant="label" color="#FFFFFF" numberOfLines={1} style={styles.tileText}>
                      {f.short.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button label={`Select ${def.label}`} icon="checkmark-circle" variant="brand" size="lg" onPress={onSelect} fullWidth />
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
  powers: { marginTop: SPACING.lg },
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
  dim: { backgroundColor: 'rgba(18,14,36,0.38)' },
  tileLabel: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 3, alignItems: 'center', backgroundColor: 'rgba(18,14,36,0.72)' },
  tileText: { fontSize: 9.5, letterSpacing: 0.4 },
  footer: { paddingHorizontal: PAD, paddingTop: SPACING.sm, paddingBottom: SPACING.sm },
});
