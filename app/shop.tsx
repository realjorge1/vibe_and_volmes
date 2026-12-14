import { useMemo, useState } from 'react';
import { View, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { LuxuryCategory } from '../types/status';
import type { StockPhoto } from '../data/photos/photoPack';
import { usePlayerStore } from '../store/playerStore';
import { useStatusStore } from '../store/statusStore';
import { useProgressionStore } from '../store/progressionStore';
import { useCareerStore } from '../store/careerStore';
import { usePremiumStore } from '../store/premiumStore';
import { LUXURY_CATALOG } from '../data/luxury/catalog';
import { HOMES } from '../data/life/homes';
import { COSMETIC_CATALOG } from '../data/premium/catalog';
import { purchaseLuxury } from '../systems/status/statusEngine';
import { purchaseCosmetic, equipTheme, equipVanity } from '../systems/premium/premiumEngine';
import { homeAvailability, homeEffectLabel, weeklyUpkeep } from '../systems/life/assetEngine';
import { BEHIND_TAG } from '../systems/life/assetTick';
import { useGameStore } from '../store/gameStore';
import { getHome } from '../data/life/homes';
import { lifestyleBurn } from '../systems/simulation/lifestyle';
import { playerMoveHome } from '../systems/simulation/playerActions';
import { homePhoto, luxuryPhoto } from '../systems/visuals/activityArt';
import { formatMoney } from '../utils/formatters';
import { Page } from '../components/kit/Page';
import { GlossIcon, Icon } from '../components/kit/Icon';
import { SegmentedControl, type Segment } from '../components/ui/SegmentedControl';
import { Button } from '../components/ui/Button';
import { Text } from '../components/ui/Typography';
import { Photo } from '../components/visuals/Photo';
import { COLORS, FONTS, RADIUS, SPACING, shade, withAlpha } from '../constants/theme';
import { isEnabled } from '../constants/featureFlags';

type Tab = 'items' | 'homes' | 'cosmetics';

const SEGMENTS: readonly Segment<Tab>[] = [
  { key: 'items', label: 'Items' },
  { key: 'homes', label: 'Homes' },
  { key: 'cosmetics', label: 'Cosmetics' },
];

const CATEGORY_ORDER: LuxuryCategory[] = ['fashion', 'jewelry', 'watch', 'car', 'property', 'jet', 'party', 'cosmetic', 'security', 'art'];
const CATEGORY_LABEL: Record<LuxuryCategory, string> = {
  fashion: 'Fashion',
  jewelry: 'Jewelry',
  watch: 'Watches',
  car: 'Cars',
  property: 'Property',
  jet: 'Jets',
  party: 'Lifestyle',
  cosmetic: 'Image',
  security: 'Security',
  art: 'Art',
};

type Verdict = NonNullable<ReturnType<typeof purchaseLuxury>['verdict']>;

function verdictText(v: Verdict): string {
  switch (v) {
    case 'made-it':
      return 'The internet says you finally made it.';
    case 'humble':
      return 'Fans say you stayed humble.';
    case 'changed':
      return 'They’re saying money changed you.';
    case 'plant':
      return 'The plant allegations are flying.';
    case 'iconic':
      return 'Iconic. A cultural event.';
  }
}

/** What the footer button says and does for the picked card. */
interface Pick {
  label: string;
  enabled: boolean;
  onBuy: () => void;
}

/**
 * The Shop: what money buys. Items (clothes, jewelry, cars, property, jets),
 * Homes (where the artist lives sets their monthly costs), and Cosmetics
 * (paid in Vibes, earned by playing; they never change a number). Pick a
 * card, then Buy Now.
 */
export default function Shop() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('items');
  const [cat, setCat] = useState<LuxuryCategory | 'all'>('all');
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; warn?: boolean } | null>(null);
  const money = usePlayerStore((s) => s.player?.money ?? 0);
  const owned = useStatusStore((s) => s.owned);
  const homeId = useStatusStore((s) => s.homeId) ?? 'shared-apartment';
  const level = useProgressionStore((s) => s.level);
  const weeklyBurn = useCareerStore((s) => s.economy.weeklyBurn);
  const vibes = usePremiumStore((s) => s.currency);
  const premiumOwned = usePremiumStore((s) => s.owned);
  const activeTheme = usePremiumStore((s) => s.activeTheme);
  const activeVanity = usePremiumStore((s) => s.activeVanity);
  const behind = useGameStore((s) => s.playerTags.includes(BEHIND_TAG));

  const ownedIds = useMemo(() => new Set(owned.map((o) => o.itemId)), [owned]);
  const items = useMemo(() => {
    const used = new Set<string>();
    return LUXURY_CATALOG.filter((i) => cat === 'all' || i.category === cat).map((i) => {
      const photo = luxuryPhoto(i.id, i.category, used);
      used.add(photo.key);
      return { item: i, photo };
    });
  }, [cat]);

  const switchTab = (t: Tab) => {
    setTab(t);
    setPicked(null);
    setNote(null);
  };

  // ── The footer button, for whatever is picked ──────────────────────────────
  let pick: Pick = { label: 'Pick something', enabled: false, onBuy: () => {} };
  if (tab === 'items' && picked) {
    const it = LUXURY_CATALOG.find((i) => i.id === picked);
    if (it) {
      const mine = ownedIds.has(it.id);
      const lock = level < it.levelReq;
      pick = mine
        ? { label: 'You own this', enabled: false, onBuy: () => {} }
        : lock
          ? { label: `Unlocks at level ${it.levelReq}`, enabled: false, onBuy: () => {} }
          : {
              label: money >= it.cost ? `Buy Now · ${formatMoney(it.cost)}` : `Need ${formatMoney(it.cost)}`,
              enabled: money >= it.cost,
              onBuy: () => {
                const r = purchaseLuxury(it.id);
                if (r.ok) {
                  setPicked(null);
                  setNote({ text: `Bought the ${it.name}. ${r.verdict ? verdictText(r.verdict) : ''}`.trim() });
                } else setNote({ text: r.reason === 'funds' ? 'Not enough money for that.' : 'Can’t buy that right now.', warn: true });
              },
            };
    }
  } else if (tab === 'homes' && picked) {
    const h = HOMES.find((x) => x.id === picked);
    if (h) {
      const av = homeAvailability(h, homeId, ownedIds, money, weeklyBurn);
      pick = av.ok
        ? {
            label: av.cost > 0 ? `Move In · ${formatMoney(av.cost)}` : 'Move In',
            enabled: true,
            onBuy: () => {
              const r = playerMoveHome(h.id);
              if (r.ok) {
                setPicked(null);
                setNote({ text: h.moveInLine });
              } else setNote({ text: r.reason, warn: true });
            },
          }
        : { label: av.reason, enabled: false, onBuy: () => {} };
    }
  } else if (tab === 'cosmetics' && picked) {
    const c = COSMETIC_CATALOG.find((x) => x.id === picked);
    if (c) {
      const have = premiumOwned.includes(c.id);
      const equippable = c.category === 'studio-theme' || c.category === 'vanity';
      const equipped = activeTheme === c.id || activeVanity === c.id;
      pick = have
        ? equippable
          ? {
              label: equipped ? 'Take It Off' : 'Equip',
              enabled: true,
              onBuy: () => {
                if (c.category === 'studio-theme') equipTheme(equipped ? null : c.id);
                else equipVanity(equipped ? null : c.id);
              },
            }
          : { label: 'Owned', enabled: false, onBuy: () => {} }
        : {
            label: vibes >= c.price ? `Buy Now · ${c.price.toLocaleString('en-US')} Vibes` : `Need ${c.price.toLocaleString('en-US')} Vibes`,
            enabled: vibes >= c.price,
            onBuy: () => {
              const r = purchaseCosmetic(c.id);
              setNote(r.ok ? { text: `${c.name} is yours.` } : { text: 'Not enough Vibes yet. You earn them by playing.', warn: true });
            },
          };
    }
  }

  const footer = (
    <View>
      {note ? (
        <Text variant="caption" color={note.warn ? COLORS.warning : COLORS.positive} center style={styles.note}>
          {note.text}
        </Text>
      ) : null}
      <Button label={pick.label} icon="cart" variant="brand" size="lg" fullWidth disabled={!pick.enabled} onPress={pick.onBuy} />
    </View>
  );

  return (
    <Page
      title="Shop"
      actions={isEnabled('premiumStore') ? [{ icon: 'diamond-outline', color: COLORS.gold, label: 'Vibes store and season', onPress: () => router.push('/store-modal') }] : []}
      footer={footer}
    >
      <View style={styles.wallet}>
        <View style={styles.walletItem}>
          <Icon name="cash" size={16} color={COLORS.positive} />
          <Text style={styles.walletText}>{formatMoney(money)}</Text>
        </View>
        <View style={styles.walletItem}>
          <Icon name="diamond" size={15} color={COLORS.gold} />
          <Text style={styles.walletText}>{`${vibes.toLocaleString('en-US')} Vibes`}</Text>
        </View>
      </View>

      <SegmentedControl segments={SEGMENTS} value={tab} onChange={switchTab} style={styles.tabs} />

      {tab === 'items' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chips}>
            {(['all', ...CATEGORY_ORDER] as const).map((c) => {
              const on = c === cat;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    setCat(c);
                    setPicked(null);
                  }}
                  style={[styles.chip, on && styles.chipOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{c === 'all' ? 'All' : CATEGORY_LABEL[c]}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.grid}>
            {items.map(({ item, photo }) => {
              const mine = ownedIds.has(item.id);
              const lock = level < item.levelReq && !mine;
              return (
                <ProductCard
                  key={item.id}
                  photo={photo}
                  title={item.name}
                  price={mine ? 'Owned' : lock ? `Level ${item.levelReq}` : formatMoney(item.cost)}
                  dim={lock}
                  owned={mine}
                  selected={picked === item.id}
                  onPress={() => setPicked(picked === item.id ? null : item.id)}
                />
              );
            })}
          </View>
        </>
      ) : null}

      {tab === 'homes' ? (
        <>
          <View style={styles.living}>
            <Icon name="home" size={18} color={COLORS.gold} />
            <View style={styles.livingText}>
              <Text style={styles.livingTitle}>{`You live in: ${getHome(homeId).label}`}</Text>
              <Text style={styles.livingSub}>
                {`${formatMoney(lifestyleBurn(weeklyBurn, getHome(homeId).lifestyleTier) + weeklyUpkeep(owned))} a month with what you own · ${homeEffectLabel(getHome(homeId))}`}
              </Text>
              {behind ? <Text style={styles.behind}>You are behind on upkeep. The repo man knows where you live.</Text> : null}
            </View>
          </View>
        <View style={styles.grid}>
          {HOMES.map((h) => {
            const here = h.id === homeId;
            const av = homeAvailability(h, homeId, ownedIds, money, weeklyBurn);
            return (
              <ProductCard
                key={h.id}
                photo={homePhoto(h.id)}
                title={h.label}
                price={here ? 'You live here' : `${formatMoney(lifestyleBurn(weeklyBurn, h.lifestyleTier))}/mo`}
                sub={homeEffectLabel(h)}
                dim={!here && !av.ok}
                owned={here}
                selected={picked === h.id}
                onPress={() => setPicked(here || picked === h.id ? null : h.id)}
              />
            );
          })}
        </View>
        </>
      ) : null}

      {tab === 'cosmetics' ? (
        <>
          <Text variant="caption" color={COLORS.textSecondary} style={styles.lead}>
            Looks only. Nothing here changes your stats, fans or money, and Vibes are earned just by playing.
          </Text>
          <View style={styles.grid}>
            {COSMETIC_CATALOG.map((c) => {
              const have = premiumOwned.includes(c.id);
              const equipped = activeTheme === c.id || activeVanity === c.id;
              return (
                <ProductCard
                  key={c.id}
                  icon={c.icon}
                  iconColor={c.themeColor ?? (c.category === 'vanity' ? COLORS.gold : COLORS.primaryLight)}
                  title={c.name}
                  price={equipped ? 'Equipped' : have ? 'Owned' : `${c.price.toLocaleString('en-US')} Vibes`}
                  owned={have}
                  selected={picked === c.id}
                  onPress={() => setPicked(picked === c.id ? null : c.id)}
                />
              );
            })}
          </View>
        </>
      ) : null}
    </Page>
  );
}

/** One thing for sale: its picture (or icon) on top, the name and price under it. */
function ProductCard({
  photo,
  icon,
  iconColor = COLORS.primaryLight,
  title,
  price,
  sub,
  dim,
  owned,
  selected,
  onPress,
}: {
  photo?: StockPhoto;
  icon?: string;
  iconColor?: string;
  title: string;
  price: string;
  sub?: string;
  dim?: boolean;
  owned?: boolean;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.cell} accessibilityRole="button" accessibilityLabel={`${title}, ${price}`} accessibilityState={{ selected }}>
      {({ pressed }) => (
        <View style={[styles.card, selected && styles.cardOn, pressed && styles.pressed]}>
          <View style={styles.art}>
            {photo ? (
              <Photo photo={photo} style={StyleSheet.absoluteFill} />
            ) : (
              <LinearGradient colors={[withAlpha(iconColor, 0.35), withAlpha(shade(iconColor, -0.6), 0.5)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.center]}>
                <GlossIcon name={icon ?? 'sparkles'} size={46} color={iconColor} />
              </LinearGradient>
            )}
            {dim ? <View style={[StyleSheet.absoluteFill, styles.dim]} /> : null}
            {dim ? (
              <View style={styles.lock}>
                <Icon name="lock-closed" size={14} color="#FFFFFF" />
              </View>
            ) : null}
            {owned ? (
              <View style={styles.owned}>
                <Icon name="checkmark" size={13} color="#FFFFFF" />
              </View>
            ) : null}
          </View>
          <View style={styles.cardText}>
            <Text numberOfLines={1} style={[styles.cardTitle, dim && styles.dimText]}>
              {title}
            </Text>
            <Text numberOfLines={1} style={styles.cardPrice}>
              {price}
            </Text>
            {sub ? (
              <Text numberOfLines={1} style={styles.cardSub}>
                {sub}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  wallet: { flexDirection: 'row', justifyContent: 'center', gap: SPACING.lg, marginTop: SPACING.xs },
  walletItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  walletText: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 18 },
  tabs: { marginTop: SPACING.md, marginBottom: SPACING.md },
  chipScroll: { marginHorizontal: -SPACING.base, marginBottom: SPACING.md },
  chips: { paddingHorizontal: SPACING.base, gap: SPACING.sm },
  chip: { height: 32, paddingHorizontal: 14, borderRadius: 16, justifyContent: 'center', backgroundColor: COLORS.surface },
  chipOn: { backgroundColor: COLORS.surface3, borderWidth: 1, borderColor: COLORS.primaryLight },
  chipText: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 17 },
  chipTextOn: { color: COLORS.text, fontFamily: FONTS.families.body['600'] },
  lead: { marginBottom: SPACING.md, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cell: { width: '48.4%' },
  card: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  cardOn: { borderColor: COLORS.primaryLight },
  art: { height: 112, backgroundColor: COLORS.surfaceSolid },
  dim: { backgroundColor: 'rgba(18,14,36,0.6)' },
  lock: { position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(18,14,36,0.7)', alignItems: 'center', justifyContent: 'center' },
  owned: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: COLORS.positive, alignItems: 'center', justifyContent: 'center' },
  cardText: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2 },
  cardTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 14, lineHeight: 19, letterSpacing: -0.2 },
  dimText: { color: COLORS.textSecondary },
  cardPrice: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 19, marginTop: 2 },
  cardSub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 11.5, lineHeight: 15, marginTop: 2 },
  note: { marginBottom: SPACING.sm, lineHeight: 17 },
  living: {
    flexDirection: 'row',
    gap: SPACING.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  livingText: { flex: 1 },
  livingTitle: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 19 },
  livingSub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  behind: { color: COLORS.negative, fontFamily: FONTS.families.body['600'], fontSize: 12.5, lineHeight: 17, marginTop: 4 },
});
