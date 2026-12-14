import React, { forwardRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { ShareCardData } from '../../systems/share/shareCards';
import { GAME_NAME } from '../../systems/share/shareCards';
import type { ViewHandle } from '../../systems/share/shareImage';
import { RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Plaque } from '../ceremony/Plaque';

/** The card is 4:5, the shape every feed takes without cropping. */
export const CARD_RATIO = 1.25;

const WHITE = '#FFFFFF';
const SOFT = 'rgba(255,255,255,0.78)';

/** A pressed record in the corner: depth without glow. */
function Grooves({ size }: { size: number }) {
  return (
    <View style={[styles.grooves, { width: size, height: size, right: -size * 0.32, top: -size * 0.28 }]}>
      {[1, 0.82, 0.64, 0.46].map((r) => (
        <View
          key={r}
          style={{
            position: 'absolute',
            width: size * r,
            height: size * r,
            borderRadius: (size * r) / 2,
            left: (size * (1 - r)) / 2,
            top: (size * (1 - r)) / 2,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.13)',
          }}
        />
      ))}
      <View
        style={{
          position: 'absolute',
          width: size * 0.18,
          height: size * 0.18,
          borderRadius: size * 0.09,
          left: size * 0.41,
          top: size * 0.41,
          backgroundColor: 'rgba(255,255,255,0.16)',
        }}
      />
    </View>
  );
}

/** The game's mark: a small disc and the name. */
function Wordmark() {
  return (
    <View style={styles.mark}>
      <View style={styles.disc}>
        <View style={styles.discHole} />
      </View>
      <Text variant="label" color={WHITE} style={styles.markText}>
        {GAME_NAME.toUpperCase()}
      </Text>
    </View>
  );
}

/**
 * A share card as an image: the moment's gradient, the big number or the
 * plaque, a few figures, the artist, and the game's name. Plain views and
 * gradients only, so a player's own text (names, song titles) is always
 * drawn in a font that has the glyphs. `collapsable={false}` keeps it one
 * native view the snapshot can find.
 */
export const ShareCardView = forwardRef<ViewHandle, { card: ShareCardData; width: number }>(function ShareCardView({ card, width }, ref) {
  const height = Math.round(width * CARD_RATIO);
  const plaque = card.kind === 'plaque' && card.metal;
  const big = card.headline.length <= 6 ? 64 : card.headline.length <= 14 ? 40 : 30;
  return (
    <View ref={ref} collapsable={false} style={[styles.card, { width, height }]}>
      <LinearGradient colors={card.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={['rgba(8,6,20,0.12)', 'rgba(8,6,20,0.38)', 'rgba(8,6,20,0.78)']}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Grooves size={width * 0.72} />

      <View style={styles.body}>
        <Text variant="label" color={SOFT} center style={styles.eyebrow}>
          {card.eyebrow}
        </Text>

        <View style={styles.hero}>
          {plaque ? (
            <Plaque
              level={card.metal!}
              heading={`CERTIFIED ${card.headline.toUpperCase()}`}
              title={card.subhead?.replace(/^"|"$/g, '') ?? ''}
              plate={card.plate ?? ''}
              width={width * 0.5}
            />
          ) : (
            <>
              <Text variant="display" color={WHITE} center numberOfLines={2} adjustsFontSizeToFit style={[styles.headline, { fontSize: big, lineHeight: big * 1.15 }]}>
                {card.headline}
              </Text>
              {card.subhead ? (
                <Text variant="subheading" color={SOFT} center numberOfLines={2} style={styles.subhead}>
                  {card.subhead}
                </Text>
              ) : null}
            </>
          )}
        </View>

        {card.stats.length > 0 ? (
          <View style={styles.stats}>
            {card.stats.slice(0, 4).map((s) => (
              <View key={s.label} style={styles.stat}>
                <Text variant="heading" color={WHITE} numberOfLines={1} adjustsFontSizeToFit style={styles.statValue}>
                  {s.value}
                </Text>
                <Text variant="label" color={SOFT} numberOfLines={1} style={styles.statLabel}>
                  {s.label.toUpperCase()}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {card.chips && card.chips.length > 0 ? (
          <View style={styles.chips}>
            {card.chips.map((c) => (
              <View key={c} style={styles.chip}>
                <Text variant="label" color={WHITE} style={styles.chipText}>
                  {c}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {card.line ? (
          <Text variant="caption" color={SOFT} center numberOfLines={3} style={styles.line}>
            {card.line}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <Text variant="subheading" color={WHITE} numberOfLines={1} style={styles.artist}>
            {card.artist}
          </Text>
          <Wordmark />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, overflow: 'hidden', backgroundColor: '#1D1838' },
  grooves: { position: 'absolute' },
  body: { flex: 1, paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg, paddingBottom: SPACING.base },
  eyebrow: { letterSpacing: 2.4, fontSize: 11 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
  headline: {
    letterSpacing: -1,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 10,
  },
  subhead: { maxWidth: '92%' },
  stats: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(8,6,20,0.32)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingVertical: SPACING.md,
  },
  stat: { flex: 1, alignItems: 'center', gap: 3, paddingHorizontal: 4 },
  statValue: { fontSize: 17 },
  statLabel: { fontSize: 8.5, letterSpacing: 1.2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5, marginTop: SPACING.md },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  chipText: { fontSize: 9, letterSpacing: 0.8 },
  line: { marginTop: SPACING.md, lineHeight: 17 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.3)',
  },
  artist: { flexShrink: 1 },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  disc: { width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  discHole: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#1D1838' },
  markText: { fontSize: 9, letterSpacing: 1.6 },
});
