import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { AwardsState } from '../../types/calendar';
import type { Npc } from '../../types/world';
import { useWorldStore } from '../../store/worldStore';
import { arrivals } from '../../systems/calendar/arrivals';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { formatFanCount } from '../../utils/statHelpers';
import { Page } from '../kit/Page';
import { Surface } from '../kit/Surface';
import { SectionHeader } from '../kit/SectionHeader';
import { GlossIcon, Icon } from '../kit/Icon';
import { Photo } from '../visuals/Photo';
import { Avatar } from '../phone/Avatar';
import { ArtistPortrait } from '../look/ArtistPortrait';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { COLORS, FONTS, GAME, GRADIENTS, RADIUS, SPACING, withAlpha } from '../../constants/theme';

/**
 * THE NIGHT OPENS.
 *
 * Before the artist's own carpet: the show itself — what it is, how many
 * categories it hands out, how many of them have the artist's name in them —
 * and then everyone walking in. The arrivals are sorted so the people you are
 * actually up against come first, each one tagged with what for. A guest
 * list becomes a field of opponents, which is what an award night is.
 */
export function Arrivals({
  awards,
  playerName,
  onContinue,
  onLeave,
}: {
  awards: AwardsState;
  playerName: string;
  onContinue: () => void;
  onLeave: () => void;
}) {
  const world = useWorldStore((s) => s.world);
  const summary = useMemo(() => {
    const npcs = world?.npcs ?? {};
    const byName = new Map<string, number>();
    for (const n of Object.values(npcs) as Npc[]) byName.set(n.name, n.social.followers);
    return arrivals(awards.nominations, (id, name) => (id && npcs[id] ? npcs[id].social.followers : (byName.get(name) ?? 0)));
  }, [awards.nominations, world]);
  const photo = useMemo(() => pickPhoto(['paparazzi', 'fashion', 'night'], `arrivals:${awards.year}`, { orientation: 'landscape' }), [awards.year]);

  return (
    <Page
      title={awards.show}
      back={onLeave}
      footer={<Button label="Walk the carpet" icon="camera" variant="gold" size="lg" fullWidth onPress={onContinue} />}
    >
      <Surface tone="raised" tint={COLORS.gold} radius={RADIUS.xl} style={styles.hero}>
        <View style={styles.heroPhoto}>
          <Photo photo={photo} style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(18,14,36,0.2)', 'rgba(18,14,36,0.92)']}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient colors={GRADIENTS.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.trophy}>
            <GlossIcon name="trophy" size={30} color="#2A1E05" pad={0.08} />
          </LinearGradient>
          <View style={styles.live}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE TONIGHT</Text>
          </View>
        </View>
        <View style={styles.heroBody}>
          <Text style={styles.show}>{awards.show}</Text>
          <Text style={styles.year}>{`Year ${awards.year}`}</Text>
          <View style={styles.facts}>
            <Fact icon="trophy" text={`${summary.categories} categories`} />
            <Fact icon="people" text={`${summary.arrivals.length + 1} nominees on the carpet`} />
            <Fact
              icon="ribbon"
              color={summary.yours.length > 0 ? COLORS.gold : COLORS.textMuted}
              text={
                summary.yours.length > 0
                  ? `You’re up for ${summary.yours.length}: ${summary.yours.join(', ')}`
                  : 'You’re here as a guest this year'
              }
            />
          </View>
        </View>
      </Surface>

      <SectionHeader title="Arrivals" meta="The stars walking in tonight" />

      <Surface tone="flat" tint={COLORS.gold} tintStrength={0.12} radius={RADIUS.lg} style={styles.you}>
        <ArtistPortrait size={52} />
        <View style={styles.flex}>
          <Text numberOfLines={1} style={styles.youName}>
            {playerName}
          </Text>
          <Text numberOfLines={1} style={styles.youSub}>
            {summary.yours.length > 0
              ? `${summary.yours.length} nomination${summary.yours.length === 1 ? '' : 's'} · every camera on you`
              : 'In the room. Next year, on the list.'}
          </Text>
        </View>
        <Icon name="star" size={18} color={COLORS.gold} />
      </Surface>

      <View style={styles.grid}>
        {summary.arrivals.map((a) => {
          const rival = a.against.length > 0;
          return (
            <View key={a.name} style={styles.cellWrap}>
              <Surface
                tone="flat"
                focus={rival ? withAlpha(COLORS.secondary, 0.7) : undefined}
                radius={RADIUS.lg}
                style={styles.cell}
              >
                <Avatar id={`artist-${a.npcId ?? a.name}`} name={a.name} size={58} />
                <Text numberOfLines={1} style={styles.name}>
                  {a.name}
                </Text>
                <Text style={styles.fans}>{`${formatFanCount(a.fans)} fans`}</Text>
                <Text numberOfLines={2} style={[styles.for, rival && styles.against]}>
                  {rival ? `Against you · ${a.against.join(', ')}` : a.categories.join(', ')}
                </Text>
              </Surface>
            </View>
          );
        })}
      </View>
    </Page>
  );
}

function Fact({ icon, text, color = COLORS.textSecondary }: { icon: string; text: string; color?: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={14} color={color} />
      <Text style={[styles.factText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },

  hero: { marginBottom: SPACING.sm },
  heroPhoto: { height: 150, alignItems: 'center', justifyContent: 'center' },
  trophy: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  live: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(16,12,32,0.7)',
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.negative },
  liveText: { color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 9.5, lineHeight: 13, letterSpacing: 0.9 },
  heroBody: { padding: SPACING.base, alignItems: 'center' },
  show: { color: COLORS.gold, fontFamily: FONTS.families.display['900'], fontSize: 28, lineHeight: 34, letterSpacing: -0.8, textAlign: 'center', ...GAME.textShadow },
  year: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['600'], fontSize: 12.5, lineHeight: 17 },
  facts: { alignSelf: 'stretch', gap: SPACING.sm, marginTop: SPACING.base },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  factText: { flex: 1, fontFamily: FONTS.families.body['500'], fontSize: 13.5, lineHeight: 19 },

  you: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, marginBottom: SPACING.sm },
  youName: { color: COLORS.gold, fontFamily: FONTS.families.body['800'], fontSize: 16, lineHeight: 21 },
  youSub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12.5, lineHeight: 17 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -SPACING.xs },
  cellWrap: { width: '50%', padding: SPACING.xs },
  cell: { alignItems: 'center', paddingVertical: SPACING.base, paddingHorizontal: SPACING.sm, minHeight: 168 },
  name: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 14.5, lineHeight: 19, marginTop: SPACING.sm, textAlign: 'center' },
  fans: { color: COLORS.secondary, fontFamily: FONTS.families.body['700'], fontSize: 12.5, lineHeight: 17, fontVariant: ['tabular-nums'] },
  for: { color: COLORS.textMuted, fontFamily: FONTS.families.body['500'], fontSize: 11, lineHeight: 15, textAlign: 'center', marginTop: 4 },
  against: { color: COLORS.secondary, fontFamily: FONTS.families.body['700'] },
});
