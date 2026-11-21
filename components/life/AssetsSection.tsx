import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { usePlayerStore } from '../../store/playerStore';
import { useStatusStore } from '../../store/statusStore';
import { useCareerStore } from '../../store/careerStore';
import { useGameStore } from '../../store/gameStore';
import { HOMES, getHome } from '../../data/life/homes';
import {
  homeAvailability,
  homeEffectLabel,
  ownedItems,
  weeklyUpkeep,
} from '../../systems/life/assetEngine';
import { BEHIND_TAG } from '../../systems/life/assetTick';
import { lifestyleBurn } from '../../systems/simulation/lifestyle';
import { playerMoveHome } from '../../systems/simulation/playerActions';
import { homePhoto } from '../../systems/visuals/activityArt';
import { formatMoney } from '../../utils/formatters';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Photo } from '../visuals/Photo';
import { Rail, PhotoCard } from '../game/Rail';
import type { GameToast } from '../game/ResultPanel';
import { LifestyleSection } from './LifestyleSection';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';

/**
 * Life · Assets: where the artist lives, big, with what it costs a week and
 * what they own; then a row of places to move to, and the shop. Moving takes
 * two taps: pick the place, then confirm under the row.
 */
export function AssetsSection({ onToast }: { onToast: (t: GameToast | null) => void }) {
  const player = usePlayerStore((s) => s.player);
  const owned = useStatusStore((s) => s.owned);
  const homeId = useStatusStore((s) => s.homeId) ?? 'shared-apartment';
  const economy = useCareerStore((s) => s.economy);
  const behind = useGameStore((s) => s.playerTags.includes(BEHIND_TAG));
  const [picked, setPicked] = useState<string | null>(null);

  if (!player) return null;
  const home = getHome(homeId);
  const burn = lifestyleBurn(economy.weeklyBurn, home.lifestyleTier);
  const upkeep = weeklyUpkeep(owned);
  const items = ownedItems(owned);
  const ownedIds = new Set(owned.map((o) => o.itemId));

  const pickedHome = HOMES.find((h) => h.id === picked && h.id !== homeId) ?? null;
  const pickedAv = pickedHome ? homeAvailability(pickedHome, homeId, ownedIds, player.money, economy.weeklyBurn) : null;

  const move = () => {
    if (!pickedHome) return;
    const res = playerMoveHome(pickedHome.id);
    if (res.ok) {
      setPicked(null);
      onToast({ label: 'Moved', line: pickedHome.moveInLine });
    } else onToast({ line: res.reason, warn: true });
  };

  return (
    <View>
      <View style={styles.place}>
        <Photo photo={homePhoto(homeId)} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={['rgba(6,10,20,0)', 'rgba(6,10,20,0.9)']}
          locations={[0.35, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.placeName}>{home.label.toUpperCase()}</Text>
        <Text variant="caption" color={COLORS.textSecondary}>
          {`${formatMoney(burn + upkeep)} a month · ${homeEffectLabel(home)}`}
        </Text>
      </View>
      {behind ? (
        <Text variant="caption" color={COLORS.negative} center style={styles.behind}>
          You are behind on upkeep. The repo man knows where you live.
        </Text>
      ) : null}
      {items.length > 0 ? (
        <View style={styles.owned}>
          {items.map((i) => (
            <Badge key={i.id} label={i.name} color={COLORS.neutral} />
          ))}
        </View>
      ) : null}

      <Rail
        title="Where you could live"
        footer={
          pickedHome && pickedAv ? (
            <View style={styles.panel}>
              <Text variant="heading">{pickedHome.label}</Text>
              <Text variant="caption" color={COLORS.textSecondary} style={styles.panelSub}>
                {`${pickedHome.blurb} ${formatMoney(lifestyleBurn(economy.weeklyBurn, pickedHome.lifestyleTier))} a month. ${homeEffectLabel(pickedHome)}.`}
              </Text>
              {pickedAv.ok ? (
                <Button
                  label={pickedAv.cost > 0 ? `Move · ${formatMoney(pickedAv.cost)}` : 'Move'}
                  variant="primary"
                  fullWidth
                  onPress={move}
                  style={styles.panelBtn}
                />
              ) : (
                <Text variant="caption" color={COLORS.warning} style={styles.panelSub}>
                  {pickedAv.reason}
                </Text>
              )}
            </View>
          ) : null
        }
      >
        {HOMES.map((h) => {
          const here = h.id === homeId;
          const av = homeAvailability(h, homeId, ownedIds, player.money, economy.weeklyBurn);
          return (
            <PhotoCard
              key={h.id}
              photo={homePhoto(h.id)}
              title={h.label}
              sub={here ? 'You live here' : `${formatMoney(lifestyleBurn(economy.weeklyBurn, h.lifestyleTier))}/wk`}
              selected={here || picked === h.id}
              dim={!here && !av.ok}
              width={168}
              height={128}
              onPress={() => setPicked(here || picked === h.id ? null : h.id)}
            />
          );
        })}
      </Rail>

      <LifestyleSection onToast={onToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  place: {
    height: 190,
    justifyContent: 'flex-end',
    padding: SPACING.base,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceSolid,
  },
  placeName: {
    color: '#FFFFFF',
    fontFamily: FONTS.families.display['800'],
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: 0.2,
  },
  behind: { marginTop: SPACING.md },
  owned: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs + 2, marginTop: SPACING.md, justifyContent: 'center' },
  panel: { marginTop: SPACING.base, padding: SPACING.base, borderRadius: RADIUS.md, backgroundColor: COLORS.surface },
  panelSub: { marginTop: 2 },
  panelBtn: { marginTop: SPACING.md },
});
