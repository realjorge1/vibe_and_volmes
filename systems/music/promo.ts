import type { PromoChannelId, VideoTierId } from '../../types/audio';
import type { MomentSpec } from '../../types/drama';
import type { PlayerStats } from '../../types/player';
import type { Track } from '../../types/music';
import {
  MAX_PROMO,
  PROMO_CHANNELS,
  VIDEO_TIERS,
  getPromoChannel,
  getVideoTier,
  type PromoEffect,
  type PromoRisk,
} from '../../data/music/promo';
import { clamp } from '../../utils/random';

/**
 * Promo, as pure math: what a plan costs, what it adds up to, how it can go
 * wrong, and how it reshapes a song's run. Glue (paying, posting, the Deck)
 * lives in promoSettle.ts.
 */

export interface PromoPlan {
  promo: PromoChannelId[];
  video: VideoTierId | null;
}

export const NO_PROMO: PromoPlan = { promo: [], video: null };

function priced(cost: { base: number; perFan: number; cap: number }, fans: number): number {
  return Math.round(Math.min(cost.cap, cost.base + Math.max(0, fans) * cost.perFan) / 100) * 100;
}

export function channelCost(id: PromoChannelId, fans: number): number {
  const c = getPromoChannel(id);
  return c ? priced(c.cost, fans) : 0;
}

export function videoCost(id: VideoTierId, fans: number): number {
  const v = getVideoTier(id);
  return v ? priced(v.cost, fans) : 0;
}

export function planCost(plan: PromoPlan, fans: number): number {
  return plan.promo.reduce((s, id) => s + channelCost(id, fans), 0) + (plan.video ? videoCost(plan.video, fans) : 0);
}

/** Channels and video tiers this fame level can book. */
export function bookable(fameLevel: number): { channels: PromoChannelId[]; videos: VideoTierId[] } {
  return {
    channels: PROMO_CHANNELS.filter((c) => fameLevel >= c.minFame).map((c) => c.id),
    videos: VIDEO_TIERS.filter((v) => fameLevel >= v.minFame).map((v) => v.id),
  };
}

/** Add or remove a channel, keeping at most MAX_PROMO. */
export function togglePromo(current: PromoChannelId[], id: PromoChannelId): PromoChannelId[] {
  if (current.includes(id)) return current.filter((c) => c !== id);
  return current.length >= MAX_PROMO ? current : [...current, id];
}

export interface CombinedPromo {
  streamsMult: number;
  buzz: number;
  playlist: number;
  marketing: number;
  longevity: number;
  breakout: number;
  critics: number;
  stats: Partial<Record<keyof PlayerStats, number>>;
}

/** Everything a plan adds up to (points capped at 100, multipliers multiplied). */
export function combinePromo(plan: PromoPlan): CombinedPromo {
  const effects: PromoEffect[] = [
    ...plan.promo.map((id) => getPromoChannel(id)?.effect).filter((e): e is PromoEffect => !!e),
    ...(plan.video ? [getVideoTier(plan.video)?.effect].filter((e): e is PromoEffect => !!e) : []),
  ];
  const out: CombinedPromo = { streamsMult: 1, buzz: 0, playlist: 0, marketing: 0, longevity: 0, breakout: 0, critics: 0, stats: {} };
  for (const e of effects) {
    out.streamsMult *= e.streamsMult ?? 1;
    out.buzz += e.buzz ?? 0;
    out.playlist += e.playlist ?? 0;
    out.marketing += e.marketing ?? 0;
    out.longevity += e.longevity ?? 0;
    out.breakout += e.breakout ?? 0;
    out.critics += e.critics ?? 0;
    for (const [k, v] of Object.entries(e.stats ?? {})) {
      const key = k as keyof PlayerStats;
      out.stats[key] = (out.stats[key] ?? 0) + (v ?? 0);
    }
  }
  out.buzz = clamp(out.buzz, 0, 100);
  out.playlist = clamp(out.playlist, 0, 100);
  out.marketing = clamp(out.marketing, 0, 100);
  return out;
}

export interface PromoOutcome {
  source: PromoChannelId | VideoTierId;
  kind: 'backfire' | 'triumph';
  moment: MomentSpec;
  stats?: Partial<Record<keyof PlayerStats, number>>;
  /** Deck line (backfires only; triumphs are told by their moment). */
  line?: string;
}

/** The chance a risk hits this artist, before any team help. */
export function riskChance(risk: PromoRisk, stats: PlayerStats): number {
  const weakness = risk.stat ? Math.max(0, (60 - (stats[risk.stat] as number)) / 100) : 0;
  return clamp(risk.chance + weakness, 0, 0.9);
}

/** The team's help per push: below 1 means fewer backfires. */
export type RiskMult = number | ((source: PromoChannelId | VideoTierId) => number);

/**
 * How the run went. Each risky channel rolls once; the big stages that don't
 * go wrong can still go right in public. `riskMult` is the team's help (a
 * publicist for everything, a stylist for the looks-driven pushes).
 */
export function rollPromo(
  plan: PromoPlan,
  stats: PlayerStats,
  rng: () => number = Math.random,
  riskMult: RiskMult = 1
): PromoOutcome[] {
  const mult = (source: PromoChannelId | VideoTierId) => (typeof riskMult === 'number' ? riskMult : riskMult(source));
  const out: PromoOutcome[] = [];
  const rolls: { source: PromoChannelId | VideoTierId; risk?: PromoRisk; triumph?: MomentSpec }[] = [
    ...plan.promo.map((id) => {
      const c = getPromoChannel(id);
      return { source: id, risk: c?.risk, triumph: c?.triumph };
    }),
    ...(plan.video
      ? [{ source: plan.video, risk: getVideoTier(plan.video)?.risk, triumph: getVideoTier(plan.video)?.premiere }]
      : []),
  ];
  for (const r of rolls) {
    if (r.risk && rng() < riskChance(r.risk, stats) * mult(r.source)) {
      out.push({ source: r.source, kind: 'backfire', moment: r.risk.moment, stats: r.risk.stats, line: r.risk.line });
    } else if (r.triumph && rng() < 0.6) {
      out.push({ source: r.source, kind: 'triumph', moment: r.triumph });
    }
  }
  return out;
}

/** The song's run with the plan behind it: it lasts longer, it can catch fire. */
export function promoteTrack(track: Track, combined: CombinedPromo, plan: PromoPlan): Track {
  const m = track.momentum;
  const momentum = m
    ? {
        ...m,
        fade: Math.min(0.85, m.fade + combined.longevity),
        breakoutChance: track.wentViral ? m.breakoutChance : clamp(m.breakoutChance + combined.breakout / Math.max(1, m.buildWeeks), 0, 0.9),
      }
    : m;
  return {
    ...track,
    momentum,
    promo: plan.promo.length > 0 ? plan.promo : undefined,
    video: plan.video ?? undefined,
  };
}

/** A short list for the Deck: "playlists, radio and late-night TV". */
export function describePlan(plan: PromoPlan): string {
  const names = [
    ...plan.promo.map((id) => getPromoChannel(id)?.label.toLowerCase() ?? id),
    ...(plan.video ? [getVideoTier(plan.video)?.label.toLowerCase() ?? plan.video] : []),
  ];
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export { MAX_PROMO };
