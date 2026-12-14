import type { CrossoverOffer } from '../../types/crossover';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useCareerStore } from '../../store/careerStore';
import { usePressStore } from '../../store/pressStore';
import { useCrossoverStore } from '../../store/crossoverStore';
import { BRANDS, HALFTIME, ROLE_TIERS } from '../../data/crossover/crossover';
import { getFameLevelNumber } from '../../utils/statHelpers';
import { yearWeek } from '../calendar/calendar';
import { spawnMoment } from '../drama/publish';
import { pushNotification } from '../live/notify';
import { liveTeamEffects } from '../team/teamActions';
import { credGain, offerChance, pickOffer, reviewOf, reviewScore } from './crossoverEngine';
import { uid } from '../../utils/id';
import { dampFanGain } from '../music/fanGrowth';

/**
 * The career outside music, week by week: offers come in (more with an
 * agent), brand deals pay (and drop the artist if a scandal gets hot enough),
 * a role films and then gets reviewed, and once a Superstar's year comes
 * round, the halftime show calls.
 */

export const FILMING_TAG = 'filming';
export const BRAND_DEAL_TAG = 'brand-deal';
export const HALFTIME_BOOKED_TAG = 'halftime-booked';
export const HALFTIME_PLAYED_TAG = 'halftime-played';

function line(text: string, category: 'career' | 'drama' | 'opportunity' = 'career'): void {
  useGameStore.getState().addStoryLine(text, category, 'crossover');
}

function brandName(id?: string): string {
  return BRANDS.find((b) => b.id === id)?.name ?? 'A brand';
}

/** What the artist actually takes home once the agent has had their ten percent. */
function afterAgent(amount: number): number {
  return Math.round(amount * (1 - liveTeamEffects().commission));
}

export function runCrossoverWeek(week: number, rng: () => number = Math.random): void {
  const player = usePlayerStore.getState().player;
  if (!player) return;
  const store = useCrossoverStore.getState();
  const game = useGameStore.getState();
  const fame = getFameLevelNumber(player.stats.fans);
  const fx = liveTeamEffects();

  // Offers nobody answered go elsewhere.
  store.setOffers(store.offers.filter((o) => o.expiresWeek >= week));

  // Brand deals: payday, the end of the run, and the morality clause.
  const hot = usePressStore.getState().activeControversies().some((c) => c.heat >= 50);
  for (const d of useCrossoverStore.getState().activeDeals(week)) {
    if (hot && rng() < (fx.publicistCut > 0 ? 0.18 : 0.35)) {
      store.patchDeal(d.id, { dropped: true, endWeek: week });
      usePlayerStore.getState().updateStats([{ stat: 'reputation', delta: -1 }]);
      spawnMoment({
        kind: 'scandal',
        headline: `${brandName(d.brandId)} drops {playerName}, citing the morality clause`,
        topic: `${brandName(d.brandId)} dropping them`,
        heat: 45,
        valence: -40,
        hashtag: `${brandName(d.brandId).replace(/[^A-Za-z0-9]/g, '')}Drops{playerName}`,
        tags: ['brand'],
      });
      line(`${brandName(d.brandId)} invoked the morality clause and dropped you. The rest of the money went with them.`, 'drama');
      continue;
    }
    const paid = afterAgent(d.weeklyFee);
    usePlayerStore.getState().addMoney(paid);
    useCareerStore.getState().recordLedger({ week, amount: paid, kind: 'sponsorship', note: `${brandName(d.brandId)} deal` });
    if (week + 1 >= d.endWeek) line(`The ${brandName(d.brandId)} deal ran its course. They were happy. So was your accountant.`);
  }
  const anyDeal = useCrossoverStore.getState().activeDeals(week + 1).length > 0;
  if (anyDeal) game.addTag(BRAND_DEAL_TAG);
  else game.removeTag(BRAND_DEAL_TAG);

  // Filming: it costs the week's energy, then the reviews come in.
  const filming = useCrossoverStore.getState().filming;
  if (filming) {
    const tier = ROLE_TIERS.find((t) => t.tier === filming.tier);
    if (tier) usePlayerStore.getState().updateStats([{ stat: 'energy', delta: -tier.energy }]);
    if (week >= filming.wrapWeek) wrapRole(week, rng);
  }

  // The halftime show: once a Superstar's year comes round.
  const ht = useCrossoverStore.getState().halftime;
  if (game.playerTags.includes(HALFTIME_PLAYED_TAG) && ht && !ht.played) store.setHalftime({ ...ht, played: true });
  const pending = useCrossoverStore.getState().offers;
  if (
    fame >= HALFTIME.minFame &&
    yearWeek(week) === HALFTIME.offerYearWeek &&
    !useCrossoverStore.getState().halftime &&
    !pending.some((o) => o.kind === 'halftime')
  ) {
    store.addOffer({ id: `halftime-${week}`, kind: 'halftime', week, expiresWeek: week, fee: 0, weeks: 1 });
    pushNotification({ kind: 'achievement', title: 'The halftime show is calling', body: 'The biggest stage there is wants you. Answer this month.', color: '#FFCE5C' });
    line(`The call came: ${HALFTIME.name} wants you. Answer this month.`, 'opportunity');
  }

  // New offers.
  if (rng() < offerChance(fame) * fx.offerMult) {
    const burned = useCrossoverStore.getState().deals.filter((d) => d.dropped).map((d) => d.brandId);
    const offer = pickOffer(
      {
        week,
        fans: player.stats.fans,
        fameLevel: fame,
        reputation: player.stats.reputation,
        actingCred: useCrossoverStore.getState().actingCred,
        activeBrandIds: useCrossoverStore.getState().activeDeals(week).map((d) => d.brandId),
        burnedBrandIds: burned,
        filming: !!useCrossoverStore.getState().filming,
        pendingKinds: useCrossoverStore.getState().offers.map((o) => o.kind),
        feeMult: fx.feeMult,
      },
      rng
    );
    if (offer) {
      store.addOffer(offer);
      line(offerLine(offer), 'opportunity');
    }
  }
  useCrossoverStore.getState().save();
}

function offerLine(o: CrossoverOffer): string {
  if (o.kind === 'brand') return `${brandName(o.brandId)} wants you as the face of their ${BRANDS.find((b) => b.id === o.brandId)?.product ?? 'brand'}. $${o.fee.toLocaleString('en-US')} a month. (Career · Brand Deals)`;
  if (o.kind === 'role') {
    const t = ROLE_TIERS.find((x) => x.tier === o.tier);
    return `A ${t?.label.toLowerCase() ?? 'role'} offer: ${o.project}. $${o.fee.toLocaleString('en-US')}. (Career · Brand Deals)`;
  }
  return `${HALFTIME.name} wants you.`;
}

function wrapRole(week: number, rng: () => number): void {
  const store = useCrossoverStore.getState();
  const f = store.filming;
  const player = usePlayerStore.getState().player;
  if (!f || !player) return;
  const score = reviewScore(player.stats, store.actingCred, f.tier, rng);
  const review = reviewOf(score);
  store.addCredit({ tier: f.tier, project: f.project, week, review: score });
  store.addCred(credGain(f.tier, review));
  store.setFilming(null);
  useGameStore.getState().removeTag(FILMING_TAG);
  const fans = player.stats.fans;
  const big = f.tier === 'lead' ? 2 : f.tier === 'supporting' ? 1.3 : 1;
  if (review === 'acclaimed') {
    usePlayerStore.getState().updateStats([
      { stat: 'fans', delta: dampFanGain(fans, Math.round((1_000 + fans * 0.006) * big)) },
      { stat: 'reputation', delta: 3 },
      { stat: 'charisma', delta: 2 },
    ]);
    spawnMoment({
      kind: 'best',
      headline: `Critics can’t stop talking about {playerName} in ${f.project}`,
      topic: 'the acting turn',
      heat: 40 + big * 10,
      valence: 70,
      hashtag: '{playerName}Acts',
      tags: ['acting'],
    });
    line(`The reviews for ${f.project} are in, and they’re raves (${score}/100). You can act. Casting directors noticed.`, 'opportunity');
    if (f.tier === 'lead') {
      useCareerStore.getState().addHistory({
        id: uid('hist'),
        kind: 'triumph',
        week,
        summary: `led ${f.project} to rave reviews`,
        severity: 70,
        tags: ['acting'],
        artistId: null,
        resurfacedCount: 0,
        buried: false,
      });
    }
  } else if (review === 'solid') {
    usePlayerStore.getState().updateStats([{ stat: 'fans', delta: dampFanGain(fans, Math.round((400 + fans * 0.002) * big)) }]);
    line(`${f.project} came out. Reviews were kind (${score}/100). Nobody’s calling you an actor yet, but nobody’s laughing.`);
  } else {
    usePlayerStore.getState().updateStats([{ stat: 'reputation', delta: -2 }]);
    spawnMoment({
      kind: 'meme',
      headline: '{playerName} should probably stick to music, say critics',
      topic: 'the acting turn',
      heat: 45,
      valence: -30,
      hashtag: 'StickToMusic',
      tags: ['acting'],
    });
    line(`${f.project} came out and the critics were brutal (${score}/100). The clips are already memes.`, 'drama');
  }
}

export type CrossoverResult = { ok: true } | { ok: false; reason: string };

export function acceptOffer(id: string): CrossoverResult {
  const store = useCrossoverStore.getState();
  const offer = store.offers.find((o) => o.id === id);
  const player = usePlayerStore.getState().player;
  if (!offer || !player) return { ok: false, reason: 'That offer is gone' };
  const week = useGameStore.getState().week;
  const game = useGameStore.getState();

  if (offer.kind === 'brand') {
    const brand = BRANDS.find((b) => b.id === offer.brandId);
    store.addDeal({ id: uid('deal'), brandId: offer.brandId ?? '', startWeek: week, endWeek: week + offer.weeks, weeklyFee: offer.fee });
    game.addTag(BRAND_DEAL_TAG);
    const changes: { stat: 'fans' | 'authenticity' | 'fanLoyalty' | 'reputation'; delta: number }[] = [
      { stat: 'fans', delta: dampFanGain(player.stats.fans, Math.round(player.stats.fans * 0.002)) },
    ];
    if (brand?.sellout) changes.push({ stat: 'authenticity', delta: -2 }, { stat: 'fanLoyalty', delta: -1 });
    if (brand?.prestige) changes.push({ stat: 'reputation', delta: 1 });
    usePlayerStore.getState().updateStats(changes);
    if (brand?.prestige) {
      spawnMoment({
        kind: 'best',
        headline: `{playerName} is the new face of ${brand.name}`,
        topic: `the ${brand.name} campaign`,
        heat: 45,
        valence: 55,
        hashtag: `{playerName}x${brand.name.replace(/[^A-Za-z0-9]/g, '')}`,
        tags: ['brand'],
      });
    }
    line(
      brand?.sellout
        ? `You signed with ${brand.name}. The money is great. The comments under the ad are not.`
        : `You’re the new face of ${brand?.name ?? 'the brand'} for ${offer.weeks} months. $${offer.fee.toLocaleString('en-US')} a month.`
    );
  } else if (offer.kind === 'role') {
    if (store.filming) return { ok: false, reason: 'You’re already filming something' };
    const paid = afterAgent(offer.fee);
    usePlayerStore.getState().addMoney(paid);
    useCareerStore.getState().recordLedger({ week, amount: paid, kind: 'acting', note: offer.project ?? 'A role' });
    store.setFilming({ id: uid('role'), tier: offer.tier ?? 'cameo', project: offer.project ?? 'a project', startWeek: week, wrapWeek: week + offer.weeks, fee: offer.fee });
    game.addTag(FILMING_TAG);
    line(`You took the role: ${offer.project}. Filming takes ${offer.weeks} month${offer.weeks === 1 ? '' : 's'} and a lot of early mornings.`);
  } else {
    store.setHalftime({ week: week + 1, played: false });
    game.addTag(HALFTIME_BOOKED_TAG);
    line(`You said yes. Next month you play ${HALFTIME.name}. A hundred million people. No pressure.`, 'opportunity');
  }
  store.removeOffer(id);
  store.save();
  return { ok: true };
}

export function declineOffer(id: string): void {
  const store = useCrossoverStore.getState();
  const offer = store.offers.find((o) => o.id === id);
  if (!offer) return;
  store.removeOffer(id);
  if (offer.kind === 'halftime') {
    store.setHalftime({ week: useGameStore.getState().week, played: false });
    line(`You turned down ${HALFTIME.name}. People will ask you why for the rest of your life.`, 'drama');
  }
  store.save();
}
