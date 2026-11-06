import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { usePlayerStore } from '../../store/playerStore';
import { useIdentityStore } from '../../store/identityStore';
import { useStatusStore } from '../../store/statusStore';
import { usePeopleStore } from '../../store/peopleStore';
import { useProgressionStore } from '../../store/progressionStore';
import { getAesthetic } from '../../data/eras/eraStyles';
import { teamEffects } from '../../systems/team/teamEngine';
import { faceKeyOf } from '../../systems/look/portrait';
import { hasLook } from '../../systems/look/faces';
import { WARDROBE, pieceFor, styleScore, wearable, type Outfit } from '../../systems/look/style';
import { wearOutfit } from '../../systems/look/lookState';
import { clearSelfie } from '../../systems/look/selfie';
import { purchaseLuxury } from '../../systems/status/statusEngine';
import { formatMoney } from '../../utils/formatters';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { Grid } from '../ui/Grid';
import { Metric } from '../ui/Metric';
import { RuleLabel } from '../ui/RuleLabel';
import { PressableScale } from '../ui/PressableScale';
import { Tile3D } from '../fx/Tile3D';
import { ArtistPortrait } from './ArtistPortrait';
import { SelfieSheet } from './SelfieSheet';

/** What each era look's clothes are colored like in the wardrobe. */
const VIBE_COLOR: Record<string, string> = {
  luxe: COLORS.gold,
  y2k: '#36D6FF',
  grunge: '#9DB36B',
  noir: '#B9B5D6',
  futurist: '#8B6CFF',
  western: '#FF8A3D',
  retro: '#FF7EBD',
  minimal: '#E8E6F5',
  gothic: '#B07CFF',
  sport: '#4DA8FF',
};

function outfitColor(o: Outfit): string {
  if (o.wardrobe.stylist) return COLORS.positive;
  return VIBE_COLOR[o.wardrobe.vibes[0] ?? ''] ?? COLORS.secondary;
}

/**
 * You · Your look: the face in this era's look (or the player's own photo),
 * the style score, and the wardrobe: wear what you own, buy more. Clothes are
 * cosmetic and story only.
 */
export function LookSection() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const player = usePlayerStore((s) => s.player);
  const era = useIdentityStore((s) => s.eras.find((e) => e.id === s.currentEraId) ?? null);
  const owned = useStatusStore((s) => s.owned);
  const wearing = useStatusStore((s) => s.wearing);
  const people = usePeopleStore((s) => s.people);
  const level = useProgressionStore((s) => s.level);
  const [selfieOpen, setSelfieOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (!player) return null;

  const ownedIds = owned.map((o) => o.itemId);
  const read = styleScore({ owned: ownedIds, aesthetic: era?.aesthetic ?? null, stylist: teamEffects(people).carpetEdge > 0, wearing });
  const real = !!player.selfie;
  const label = era ? (getAesthetic(era.aesthetic)?.label ?? era.aesthetic) : null;
  const madeLook = era ? hasLook(faceKeyOf(player), era.aesthetic) : false;
  const accent = era?.color ?? COLORS.primary;
  const pw = Math.min(196, width * 0.48);
  const ph = Math.round(pw * 1.25);

  const chip = real ? 'YOUR PHOTO' : era ? `${(label ?? '').toUpperCase()} LOOK · ${era.name.toUpperCase()} ERA` : 'YOUR FACE';
  const caption = real
    ? 'Your own photo, on every profile and post. It stays on this phone, and nobody in the game ever says anything negative about it. Era looks come back with your artist face.'
    : era
      ? madeLook
        ? `Same face, the ${era.name} era's look. A new era brings a new look.`
        : `The ${era.name} era photoshoot hasn't dropped yet. Same face until it does.`
      : 'Every era restyles this face: new hair, new clothes, new setting.';

  const tap = (o: Outfit) => {
    const mine = ownedIds.includes(o.id);
    if (mine) {
      if (!wearable(o)) return setNote('Your styling team works on every look.');
      wearOutfit(wearing === o.id ? null : o.id);
      setNote(wearing === o.id ? 'The wardrobe picks for the era again.' : `Wearing ${pieceFor(o, player.gender)}.`);
      return;
    }
    const res = purchaseLuxury(o.id);
    if (res.ok) setNote(`${o.name} is in the wardrobe. “${o.flexLine}”`);
    else if (res.reason === 'level') setNote(`Reach career level ${o.levelReq} for that one.`);
    else if (res.reason === 'funds') setNote(`That's ${formatMoney(o.cost)}. Not yet.`);
  };

  // Owned first (worn one leading), then the shop, cheapest first.
  const list = [...WARDROBE].sort((a, b) => {
    const ao = ownedIds.includes(a.id) ? 0 : 1;
    const bo = ownedIds.includes(b.id) ? 0 : 1;
    if (ao !== bo) return ao - bo;
    if (read.fit?.id === a.id) return -1;
    if (read.fit?.id === b.id) return 1;
    return a.cost - b.cost;
  });

  return (
    <>
      <RuleLabel color={accent}>YOUR LOOK</RuleLabel>
      <View style={styles.hero}>
        <View style={styles.portrait}>
          <ArtistPortrait size={pw} height={ph} shape="rounded" radius={22} color={accent} />
        </View>
        <View style={[styles.chip, { borderColor: withAlpha(accent, 0.5), backgroundColor: withAlpha(accent, 0.12) }]}>
          <Text variant="label" color={accent} numberOfLines={1} style={styles.chipText}>
            {chip}
          </Text>
        </View>
        <Text variant="caption" muted center style={styles.caption}>
          {caption}
        </Text>
      </View>
      <Grid columns={2} gap={SPACING.sm}>
        {real ? (
          <Button label="My artist face" icon="person" variant="secondary" fullWidth onPress={clearSelfie} />
        ) : (
          <Button label="Use a photo of me" icon="images" variant="secondary" fullWidth onPress={() => setSelfieOpen(true)} />
        )}
        {real ? (
          <Button label="Change photo" icon="swap-horizontal" variant="secondary" fullWidth onPress={() => setSelfieOpen(true)} />
        ) : (
          <Button label={era ? 'New era' : 'First era'} icon="color-palette" variant="secondary" fullWidth onPress={() => router.push('/era-modal')} />
        )}
      </Grid>

      <View style={styles.metrics}>
        <Metric label="Style" value={`${read.score}`} sub={read.label} color={accent} align="center" style={styles.flex} />
        <Metric label="Wearing" value={read.fit ? read.fit.name : 'Nothing yet'} sub={read.onTheme ? 'On theme' : read.fit ? 'Off theme' : 'Buy a first piece'} align="center" style={styles.flex2} />
        <Metric label="Pieces" value={`${read.pieces}`} sub={`of ${WARDROBE.filter(wearable).length}`} align="center" style={styles.flex} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {list.map((o) => {
          const mine = ownedIds.includes(o.id);
          const worn = mine && read.fit?.id === o.id;
          const locked = !mine && level < o.levelReq;
          const pricey = !mine && player.money < o.cost;
          const tint = outfitColor(o);
          return (
            <PressableScale key={o.id} onPress={() => tap(o)} scaleTo={0.96} style={[styles.outfit, worn && { borderColor: withAlpha(tint, 0.8) }]}>
              <Tile3D icon={locked ? 'lock-closed' : o.wardrobe.stylist ? 'cut' : 'shirt'} color={tint} size={40} dim={locked || pricey} />
              <Text variant="caption" weight="semibold" center numberOfLines={2} style={styles.outfitName}>
                {o.name}
              </Text>
              <Text variant="label" center color={worn ? tint : mine ? COLORS.positive : pricey || locked ? COLORS.textMuted : COLORS.gold} style={styles.outfitMeta}>
                {worn ? 'WEARING' : mine ? 'OWNED' : locked ? `LV ${o.levelReq}` : formatMoney(o.cost)}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
      {note ? (
        <Text variant="caption" muted center style={styles.note}>
          {note}
        </Text>
      ) : null}

      <SelfieSheet visible={selfieOpen} onClose={() => setSelfieOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flex2: { flex: 1.6 },
  hero: { alignItems: 'center', marginBottom: SPACING.md },
  portrait: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    boxShadow: '0px 16px 30px rgba(0,0,0,0.5)',
  },
  chip: {
    marginTop: SPACING.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    maxWidth: '92%',
  },
  chipText: { fontSize: 9.5, letterSpacing: 1.1 },
  caption: { marginTop: SPACING.sm, lineHeight: 18, maxWidth: 340 },
  metrics: { flexDirection: 'row', marginTop: SPACING.lg, gap: SPACING.sm },
  rail: { gap: SPACING.sm, paddingTop: SPACING.md, paddingBottom: SPACING.xs },
  outfit: {
    width: 112,
    alignItems: 'center',
    gap: 4,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm + 2,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.lg - 4,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopColor: 'rgba(255,255,255,0.13)',
  },
  outfitName: { marginTop: SPACING.xs, minHeight: 34, lineHeight: 16 },
  outfitMeta: { fontSize: 9, letterSpacing: 0.8 },
  note: { marginTop: SPACING.sm, lineHeight: 18 },
});
