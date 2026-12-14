import type { AwardCategoryId, AwardsState } from '../../types/calendar';
import {
  CATEGORY_ORDER,
  categoryLabel,
  fameScore,
  npcScore,
  peakScore,
  playerScore,
  songScore,
  type AwardContext,
  type NpcCandidate,
} from '../calendar/awardsEngine';
import { formatFanCount } from '../../utils/statHelpers';

/**
 * CHASING AN AWARD.
 *
 * Nominations used to be a verdict that arrived out of nowhere on week seven:
 * your name was on the list or it was not, and nothing said why. This turns
 * the same rule into a goal you can work toward.
 *
 * The rule (systems/calendar/awardsEngine.nominate): the artist is nominated
 * when their appeal in a category beats the fifth-best world artist's. Each
 * category's appeal is a weighted sum of a few things — critics, chart peak,
 * fame, respect, a show — plus the odd flat bonus. So:
 *
 *   appeal = bonus + Σ wᵢ·fᵢ
 *
 * and if every factor fᵢ is at least (bar − bonus) / Σwᵢ, then appeal is at
 * least the bar. That is the target printed beside each requirement. It is a
 * SUFFICIENT condition, not a necessary one — a monster chart peak can carry
 * a weak critics score — which is exactly how the card should read: hit every
 * line and you are in; miss one and the others have to make up for it.
 *
 * The bar is the world as it stands now, without the voters' noise, so the
 * card never flickers. Pure: the context and the field come in from
 * `calendarTick.awardContext` / `npcCandidates`, the same builders nomination
 * day uses, so the card and the envelope cannot disagree about the rules.
 */

export type RequirementKind = 'gate' | 'lever';

/** Which part of the game moves a requirement. The screen maps it to a place. */
export type Lever = 'release' | 'critics' | 'chart' | 'fame' | 'respect' | 'reputation' | 'vocals' | 'show' | 'charisma' | 'song' | 'year';

export interface ChaseRequirement {
  id: string;
  kind: RequirementKind;
  lever: Lever;
  label: string;
  /** What it is now, as the card prints it. */
  now: string;
  /** What it needs to be, as the card prints it. */
  need: string;
  /** 0..1, how far along. */
  progress: number;
  met: boolean;
  /** Its share of the appeal (levers only). */
  weight?: number;
}

export type ChaseStatus =
  /** Not eligible this year: a gate is shut. */
  | 'ineligible'
  /** Eligible, below the line. */
  | 'short'
  /** Eligible and over the line: nominations would include you today. */
  | 'contender'
  /** Nominations are out and you are on them. */
  | 'nominated'
  /** Nominations are out and you are not. */
  | 'missed';

export interface AwardChase {
  category: AwardCategoryId;
  label: string;
  /** Appeal now, 0..100ish; null when a gate is shut. */
  appeal: number | null;
  /** The line: the fifth-best world artist's appeal. */
  bar: number;
  requirements: ChaseRequirement[];
  met: number;
  total: number;
  status: ChaseStatus;
  /** One sentence: where this stands. */
  summary: string;
}

// ─── The line ─────────────────────────────────────────────────────────────────

/** The world's field for a category, the same filter `nominate` uses. */
function field(id: AwardCategoryId, npcs: readonly NpcCandidate[], playerGenre: string): NpcCandidate[] {
  return npcs.filter((n) => {
    if (id === 'best-new-artist') return n.stage === 'rising' || n.stage === 'undiscovered' || n.stage === 'established';
    if (id === 'best-genre') return n.genre === playerGenre;
    return n.stage !== 'undiscovered';
  });
}

/** The noise term in `npcScore` is (rng·2 − 1)·6, so 0.5 is no noise. */
const NO_NOISE = () => 0.5;

/**
 * The score the artist has to beat: the fifth-best world artist in the
 * category, without the voters' mood swings. With fewer than five in the
 * field every eligible artist gets in, so the line is zero.
 *
 * ROUNDED, because `nominate` stores each nominee's score rounded and then
 * compares the artist's raw appeal against the fifth one. A fifth-best of
 * 71.7 is a line of 72 on nomination day. Leaving it unrounded made the card
 * call an artist a contender at 71.8 who then missed the list — the exact
 * disagreement this file exists to rule out (see the sufficiency test).
 */
export function nominationBar(id: AwardCategoryId, npcs: readonly NpcCandidate[], playerGenre: string): number {
  const scores = field(id, npcs, playerGenre)
    .map((n) => Math.round(npcScore(id, n, NO_NOISE)))
    .sort((a, b) => b - a);
  return scores.length >= 5 ? scores[4] : 0;
}

// ─── The requirements ─────────────────────────────────────────────────────────

interface Factor {
  lever: Lever;
  label: string;
  weight: number;
  value: number;
  /** How the value reads on the card. */
  show: (v: number) => string;
  /**
   * How a TARGET reads. Separate from `show` because a target has to round
   * up to something that actually meets it: "55 on chart peak" is a Top 40,
   * not "Charted", and 61.2 respect is 62, not 61.
   */
  need: (v: number) => string;
}

const pct = (v: number) => `${Math.round(Math.max(0, v))}`;
const pctUp = (v: number) => `${Math.ceil(Math.max(0, v))}`;
const fans = (v: number) => formatFanCount(fansForFame(v));
const fansUp = (v: number) => formatFanCount(Math.ceil(Math.pow(50_000_000, Math.max(0, Math.min(100, v)) / 100) - 1));
const showScore = (v: number) => `${Math.round(v)}/100`;
const showScoreUp = (v: number) => `${Math.ceil(v)}/100`;

/** The fans a fame score stands for (the inverse of `fameScore`). */
export function fansForFame(score: number): number {
  return Math.max(0, Math.round(Math.pow(50_000_000, Math.max(0, Math.min(100, score)) / 100) - 1));
}

/** A chart-peak score as the place it stands for. */
function peakLabel(score: number): string {
  if (score >= 100) return '#1';
  if (score >= 88) return 'Top 10';
  if (score >= 66) return 'Top 40';
  if (score >= 42) return 'Charted';
  return 'Off the chart';
}

/** The lowest chart place whose score meets `target` (peakScore is stepped). */
export function peakNeeded(target: number): string {
  if (target <= 15) return 'Off the chart';
  if (target <= 42) return 'Charted';
  if (target <= 66) return 'Top 40';
  if (target <= 88) return 'Top 10';
  return '#1';
}

function bestSong(ctx: AwardContext) {
  return [...ctx.songs].sort((a, b) => songScore(b, ctx.industryRespect) - songScore(a, ctx.industryRespect))[0] ?? null;
}

/** Each category's formula, unpacked into its factors. Mirrors `playerScore`. */
function unpack(id: AwardCategoryId, ctx: AwardContext): { gates: ChaseRequirement[]; factors: Factor[]; bonus: number } {
  const song = bestSong(ctx);
  const fame = fameScore(ctx.fans);
  const gate = (gid: string, lever: Lever, label: string, ok: boolean, now: string, need: string): ChaseRequirement => ({
    id: gid,
    kind: 'gate',
    lever,
    label,
    now,
    need,
    progress: ok ? 1 : 0,
    met: ok,
  });
  const hasSong = gate('song-out', 'release', 'A release this year', !!song, song ? `“${song.title}”` : 'Nothing out', 'One song');

  switch (id) {
    case 'song-of-the-year':
      return {
        gates: [hasSong],
        bonus: song?.viral ? 8 : 0,
        factors: song
          ? [
              { lever: 'critics', label: 'Critics on your best song', weight: 0.5, value: song.critics, show: pct, need: pctUp },
              { lever: 'chart', label: 'Its chart peak', weight: 0.35, value: peakScore(song.peak), show: peakLabel, need: peakNeeded },
              { lever: 'respect', label: 'Industry respect', weight: 0.12, value: ctx.industryRespect, show: pct, need: pctUp },
            ]
          : [],
      };
    case 'artist-of-the-year':
      return {
        gates: [hasSong],
        bonus: 0,
        factors: [
          { lever: 'fame', label: 'Fans', weight: 0.55, value: fame, show: fans, need: fansUp },
          { lever: 'respect', label: 'Industry respect', weight: 0.3, value: ctx.industryRespect, show: pct, need: pctUp },
          { lever: 'reputation', label: 'Reputation', weight: 0.15, value: ctx.reputation, show: pct, need: pctUp },
        ],
      };
    case 'best-new-artist': {
      const fresh = ctx.careerYear <= 2;
      return {
        gates: [
          gate('first-years', 'year', 'In your first two years', fresh, `Year ${ctx.careerYear}`, 'Year 1 or 2'),
          gate('never-won', 'year', 'Never won it before', !ctx.hadBestNew, ctx.hadBestNew ? 'Already won' : 'Not yet', 'Once in a life'),
          hasSong,
        ],
        bonus: 8,
        factors: song
          ? [
              { lever: 'fame', label: 'Fans', weight: 0.45, value: fame, show: fans, need: fansUp },
              { lever: 'song', label: 'Your best song', weight: 0.4, value: songScore(song, ctx.industryRespect), show: pct, need: pctUp },
              { lever: 'reputation', label: 'Reputation', weight: 0.15, value: ctx.reputation, show: pct, need: pctUp },
            ]
          : [],
      };
    }
    case 'best-genre':
      return {
        gates: [hasSong],
        bonus: 0,
        factors: song
          ? [
              { lever: 'critics', label: 'Critics on your best song', weight: 0.6, value: song.critics, show: pct, need: pctUp },
              { lever: 'vocals', label: 'Vocal skill', weight: 0.2, value: ctx.vocalSkill, show: pct, need: pctUp },
              { lever: 'respect', label: 'Industry respect', weight: 0.2, value: ctx.industryRespect, show: pct, need: pctUp },
            ]
          : [],
      };
    case 'live-act':
      return {
        gates: [
          gate(
            'played',
            'show',
            'A show this year',
            ctx.showsThisYear > 0,
            ctx.showsThisYear > 0 ? `${ctx.showsThisYear} played` : 'None',
            'One show'
          ),
        ],
        bonus: 0,
        factors:
          ctx.showsThisYear > 0
            ? [
                { lever: 'show', label: 'Your best show', weight: 0.7, value: ctx.bestShow, show: showScore, need: showScoreUp },
                { lever: 'charisma', label: 'Charisma', weight: 0.3, value: ctx.charisma, show: pct, need: pctUp },
              ]
            : [],
      };
  }
}

// ─── The chase ────────────────────────────────────────────────────────────────

/**
 * One category as a goal: every requirement, how far along each is, and
 * whether the artist would be nominated if the envelopes were opened today.
 *
 * `awards` is the year's awards state, if nominations are already out: then
 * the chase is settled and says so.
 */
export function chaseFor(
  id: AwardCategoryId,
  ctx: AwardContext,
  npcs: readonly NpcCandidate[],
  playerGenre: string,
  awards?: AwardsState | null
): AwardChase {
  const label = categoryLabel(id, ctx.genreLabel);
  const bar = nominationBar(id, npcs, playerGenre);
  const { gates, factors, bonus } = unpack(id, ctx);
  const weightSum = factors.reduce((a, f) => a + f.weight, 0) || 1;
  // The per-factor line that, met everywhere, guarantees the appeal.
  const each = Math.max(0, (bar - bonus) / weightSum);

  const levers: ChaseRequirement[] = factors.map((f) => ({
    id: f.lever,
    kind: 'lever',
    lever: f.lever,
    label: f.label,
    now: f.show(f.value),
    need: each > 100 ? 'Out of reach' : f.need(each),
    progress: each <= 0 ? 1 : Math.max(0, Math.min(1, f.value / each)),
    met: f.value >= each,
    weight: f.weight,
  }));

  const requirements = [...gates, ...levers];
  const met = requirements.filter((r) => r.met).length;
  const scored = playerScore(id, ctx);
  const appeal = scored ? scored.score : null;

  // Nominations are out: the chase is over for the year, one way or another.
  const nomination = awards && !awards.resolved ? awards.nominations.find((n) => n.category === id) : undefined;
  let status: ChaseStatus;
  if (nomination) status = nomination.nominees.some((x) => x.isPlayer) ? 'nominated' : 'missed';
  else if (appeal === null || gates.some((g) => !g.met)) status = 'ineligible';
  else status = appeal >= bar ? 'contender' : 'short';

  return {
    category: id,
    label,
    appeal,
    bar,
    requirements,
    met,
    total: requirements.length,
    status,
    summary: summarize(status, appeal, bar, levers),
  };
}

function summarize(status: ChaseStatus, appeal: number | null, bar: number, levers: ChaseRequirement[]): string {
  switch (status) {
    case 'nominated':
      return 'You’re nominated. Now it’s the voters.';
    case 'missed':
      return 'Not on the list this year. The work carries over.';
    case 'ineligible':
      return 'Not eligible yet. Clear the first line and the race opens.';
    case 'contender':
      return 'If nominations were today, your name would be on them.';
    case 'short': {
      const gap = Math.max(1, Math.round(bar - (appeal ?? 0)));
      // Point at the lever with the most to give: the biggest weighted gap.
      const target = [...levers]
        .filter((l) => !l.met)
        .sort((a, b) => (b.weight ?? 0) * (1 - b.progress) - (a.weight ?? 0) * (1 - a.progress))[0];
      return target
        ? `${gap} point${gap === 1 ? '' : 's'} short. ${target.label} has the most to give.`
        : `${gap} point${gap === 1 ? '' : 's'} short.`;
    }
  }
}

/**
 * The goal the game picks when the artist hasn't picked one: the category
 * they are closest to winning a place in, among those they're eligible for.
 * Falls back to the first one they could become eligible for.
 */
export function closestChase(
  ctx: AwardContext,
  npcs: readonly NpcCandidate[],
  playerGenre: string,
  awards?: AwardsState | null
): AwardChase {
  const all = CATEGORY_ORDER.map((id) => chaseFor(id, ctx, npcs, playerGenre, awards));
  const live = all.filter((c) => c.status !== 'ineligible');
  const ranked = (live.length > 0 ? live : all).sort((a, b) => {
    const ra = a.appeal === null ? -1 : a.appeal / Math.max(1, a.bar);
    const rb = b.appeal === null ? -1 : b.appeal / Math.max(1, b.bar);
    return rb - ra || b.met / b.total - a.met / a.total;
  });
  return ranked[0];
}
