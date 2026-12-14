import { useState, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import type { LuxuryCategory } from '../../types/status';
import { usePlayerStore } from '../../store/playerStore';
import { useStatusStore } from '../../store/statusStore';
import { useProgressionStore } from '../../store/progressionStore';
import { LUXURY_CATALOG, statusTier } from '../../data/luxury/catalog';
import { purchaseLuxury } from '../../systems/status/statusEngine';
import { luxuryPhoto } from '../../systems/visuals/activityArt';
import { Text } from '../ui/Typography';
import { Metric } from '../ui/Metric';
import { Button } from '../ui/Button';
import { DoorRow } from '../ui/DoorRow';
import { Rail, PhotoCard } from '../game/Rail';
import type { GameToast } from '../game/ResultPanel';
import { formatMoney } from '../../utils/formatters';
import { COLORS, SPACING, RADIUS } from '../../constants/theme';

const CATEGORY_ORDER: LuxuryCategory[] = [
  'fashion', 'jewelry', 'watch', 'car', 'property', 'jet', 'party', 'cosmetic', 'security', 'art',
];
const CATEGORY_LABEL: Record<LuxuryCategory, string> = {
  fashion: 'Fashion', jewelry: 'Jewelry', watch: 'Watches', car: 'Cars',
  property: 'Property', jet: 'Jets & Travel', party: 'Lifestyle',
  cosmetic: 'Image', security: 'Security', art: 'Art',
};

/**
 * Life · Assets · the shop: the status score, then a row of pictures per
 * category. Buying takes two taps: pick the thing, then pay under the row.
 * Everything costs weekly upkeep once owned (systems/life/assetTick.ts).
 */
export function LifestyleSection({ onToast }: { onToast: (t: GameToast | null) => void }) {
  const router = useRouter();
  const money = usePlayerStore((s) => s.player?.money ?? 0);
  const owned = useStatusStore((s) => s.owned);
  const totalSpent = useStatusStore((s) => s.totalSpent);
  const level = useProgressionStore((s) => s.level);
  const [picked, setPicked] = useState<string | null>(null);

  const score = useMemo(
    () => owned.reduce((sum, o) => {
      const it = LUXURY_CATALOG.find((i) => i.id === o.itemId);
      return sum + (it?.statusValue ?? 0);
    }, 0),
    [owned]
  );
  const tier = statusTier(score);
  const ownedIds = useMemo(() => new Set(owned.map((o) => o.itemId)), [owned]);

  const buy = (id: string) => {
    const r = purchaseLuxury(id);
    if (r.ok) {
      setPicked(null);
      onToast({ label: `Bought ${r.item?.name}`, line: `“${r.item?.flexLine}” ${verdictText(r.verdict!)}` });
    } else if (r.reason === 'funds') onToast({ line: 'Not enough money for that. Keep grinding.', warn: true });
    else if (r.reason === 'level') onToast({ line: `Locked. Reach career level ${r.item?.levelReq}.`, warn: true });
    else if (r.reason === 'owned') onToast({ line: 'You already own that.', warn: true });
  };

  return (
    <View>
      <View style={styles.stats}>
        <Metric label="Status" value={`${score}`} sub={tier.label} color={tier.color} align="center" style={styles.flex} />
        <Metric label="Flexed" value={formatMoney(totalSpent)} align="center" style={styles.flex} />
        <Metric label="Items" value={`${owned.length}`} align="center" style={styles.flex} />
      </View>

      {CATEGORY_ORDER.map((cat) => {
        const items = LUXURY_CATALOG.filter((i) => i.category === cat);
        if (items.length === 0) return null;
        // Clothes live in the wardrobe (You · Your look), where they're worn.
        if (cat === 'fashion') {
          const mine = items.filter((i) => ownedIds.has(i.id)).length;
          return (
            <DoorRow
              key={cat}
              icon="shirt"
              color="#FF7EBD"
              title="The wardrobe"
              sub="Clothes decide the red carpet and what the posts say."
              value={`${mine}/${items.length}`}
              onPress={() => router.push('/edit-profile')}
              style={styles.wardrobe}
            />
          );
        }
        const used = new Set<string>();
        const item = items.find((i) => i.id === picked) ?? null;
        const isOwned = item ? ownedIds.has(item.id) : false;
        const locked = item ? level < item.levelReq : false;
        const afford = item ? money >= item.cost : false;
        return (
          <Rail
            key={cat}
            title={CATEGORY_LABEL[cat]}
            footer={
              item ? (
                <View style={styles.panel}>
                  <Text variant="heading">{item.name}</Text>
                  <Text variant="caption" color={COLORS.textSecondary} style={styles.panelSub}>
                    {`+${item.statusValue} status${item.upkeep > 0 ? ` · ${formatMoney(item.upkeep)} a month to keep` : ''}`}
                  </Text>
                  {isOwned ? (
                    <Text variant="caption" color={COLORS.positive} style={styles.panelSub}>
                      You own this.
                    </Text>
                  ) : locked ? (
                    <Text variant="caption" color={COLORS.warning} style={styles.panelSub}>
                      {`Reach career level ${item.levelReq} first.`}
                    </Text>
                  ) : (
                    <Button
                      label={afford ? `Buy · ${formatMoney(item.cost)}` : `Too pricey · ${formatMoney(item.cost)}`}
                      variant="gold"
                      disabled={!afford}
                      fullWidth
                      onPress={() => buy(item.id)}
                      style={styles.panelBtn}
                    />
                  )}
                </View>
              ) : null
            }
          >
            {items.map((i) => {
              const photo = luxuryPhoto(i.id, cat, used);
              used.add(photo.key);
              const mine = ownedIds.has(i.id);
              const lock = level < i.levelReq;
              return (
                <PhotoCard
                  key={i.id}
                  photo={photo}
                  title={i.name}
                  sub={mine ? 'Owned' : lock ? `Level ${i.levelReq}` : formatMoney(i.cost)}
                  locked={lock && !mine}
                  dim={!mine && !lock && money < i.cost}
                  selected={picked === i.id}
                  onPress={() => setPicked(picked === i.id ? null : i.id)}
                />
              );
            })}
          </Rail>
        );
      })}
    </View>
  );
}

function verdictText(v: NonNullable<ReturnType<typeof purchaseLuxury>['verdict']>): string {
  switch (v) {
    case 'made-it': return 'The internet says you finally made it.';
    case 'humble': return 'Fans say you stayed humble.';
    case 'changed': return 'They’re saying money changed you.';
    case 'plant': return 'The plant allegations are flying.';
    case 'iconic': return 'Iconic. A cultural event.';
  }
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stats: { flexDirection: 'row', marginTop: SPACING.xs, marginBottom: SPACING.xl },
  wardrobe: { marginBottom: SPACING.xl },
  panel: { marginTop: SPACING.base, padding: SPACING.base, borderRadius: RADIUS.md, backgroundColor: COLORS.surface },
  panelSub: { marginTop: 2 },
  panelBtn: { marginTop: SPACING.md },
});
