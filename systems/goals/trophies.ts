import type { AwardRecord, FestivalRecord } from '../../types/calendar';
import type { Track } from '../../types/music';
import type { ChartRun } from '../../types/billboard';
import { careerYear } from '../calendar/calendar';

/**
 * THE TROPHY ROOM.
 *
 * Everything the career has to show for itself, on one wall: awards won,
 * nominations, festival slots, number ones and top tens, and the gold,
 * platinum and diamond plaques. All of it was already recorded — in the
 * award history, the festival history, the chart log and the discography —
 * and none of it was anywhere you could look at it together.
 *
 * Pure. Every item carries the true story of how it was earned, built from
 * the records, so the detail card never has to fall back on "this
 * achievement represents your hard work".
 */

export type TrophyKind = 'award' | 'nomination' | 'festival' | 'number-one' | 'top-ten' | 'cert';

/** How a trophy is drawn: the shelf it sits on and the metal it is made of. */
export type TrophyTier = 'gold' | 'silver' | 'bronze' | 'diamond' | 'platinum';

export interface Trophy {
  id: string;
  kind: TrophyKind;
  tier: TrophyTier;
  title: string;
  /** The work or the place it was for. */
  sub: string;
  /** Career year it belongs to. */
  year: number;
  /** The story, as the detail card tells it. */
  story: string;
}

export interface TrophyShelf {
  /** Awards actually won. */
  wins: number;
  nominations: number;
  /** Different award years the artist was nominated in. */
  shows: number;
  numberOnes: number;
  plaques: number;
  /** Every trophy, best first within each year, newest year first. */
  trophies: Trophy[];
}

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

const KIND_RANK: Record<TrophyKind, number> = {
  award: 0,
  'number-one': 1,
  cert: 2,
  festival: 3,
  'top-ten': 4,
  nomination: 5,
};

/** The story of an award, from every nomination in the same category. */
function awardStory(a: AwardRecord, all: readonly AwardRecord[], show: string): string {
  const same = all
    .filter((x) => x.category === a.category && x.year <= a.year)
    .sort((x, y) => x.year - y.year);
  const nth = same.length;
  const priorWins = same.filter((x) => x.won && x.year < a.year).length;
  const work = a.work ? ` for “${a.work}”` : '';
  if (a.won) {
    if (nth === 1) return `${a.label} at ${show}, year ${a.year}${work}. First nomination, first win.`;
    if (priorWins === 0) return `${a.label} at ${show}, year ${a.year}${work}. ${ordinal(nth)} nomination. First win.`;
    return `${a.label} at ${show}, year ${a.year}${work}. Win number ${priorWins + 1} in this category.`;
  }
  return `Nominated for ${a.label} at ${show}, year ${a.year}${work}. ${nth === 1 ? 'Your first time in the room.' : `${ordinal(nth)} time on the list.`}`;
}

const SLOT_LABEL: Record<FestivalRecord['slot'], string> = {
  headliner: 'Headliner',
  'sub-headliner': 'Sub-headliner',
  mid: 'Mid-card',
  undercard: 'Undercard',
};

const SLOT_TIER: Record<FestivalRecord['slot'], TrophyTier> = {
  headliner: 'gold',
  'sub-headliner': 'silver',
  mid: 'bronze',
  undercard: 'bronze',
};

const CERT_TIER: Record<NonNullable<Track['cert']>['level'], TrophyTier> = {
  diamond: 'diamond',
  platinum: 'platinum',
  gold: 'gold',
};

export interface ShelfInput {
  awards: readonly AwardRecord[];
  festivals: readonly FestivalRecord[];
  runs: readonly ChartRun[];
  discography: readonly Track[];
  /** The award show's name, for the stories. */
  show: string;
}

/** Everything on the wall, and the numbers across the top of it. */
export function buildShelf(input: ShelfInput): TrophyShelf {
  const trophies: Trophy[] = [];

  for (const a of input.awards) {
    trophies.push({
      id: `award:${a.year}:${a.category}`,
      kind: a.won ? 'award' : 'nomination',
      tier: a.won ? 'gold' : 'bronze',
      title: a.label,
      sub: a.work ?? input.show,
      year: a.year,
      story: awardStory(a, input.awards, input.show),
    });
  }

  for (const f of input.festivals) {
    trophies.push({
      id: `festival:${f.year}:${f.name}`,
      kind: 'festival',
      tier: SLOT_TIER[f.slot],
      title: `${SLOT_LABEL[f.slot]}, ${f.name}`,
      sub: `Scored ${f.score}/100`,
      year: f.year,
      story: `${SLOT_LABEL[f.slot]} at ${f.name}, year ${f.year}. The set scored ${f.score} out of 100.`,
    });
  }

  for (const run of input.runs) {
    if (run.peak > 10) continue;
    const top = run.positions.filter((p) => p === 1).length;
    const year = careerYear(run.debutWeek);
    if (run.peak === 1) {
      trophies.push({
        id: `no1:${run.trackId}`,
        kind: 'number-one',
        tier: 'gold',
        title: 'Number one',
        sub: run.title,
        year,
        story: `“${run.title}” went to number one and held it for ${top} week${top === 1 ? '' : 's'}. It came in at ${run.debutPosition} and spent ${run.weeksOn} weeks on the chart.`,
      });
    } else {
      trophies.push({
        id: `top10:${run.trackId}`,
        kind: 'top-ten',
        tier: 'silver',
        title: `Top ten · peaked at ${run.peak}`,
        sub: run.title,
        year,
        story: `“${run.title}” peaked at number ${run.peak}, with ${run.weeksTopTen} week${run.weeksTopTen === 1 ? '' : 's'} in the top ten and ${run.weeksOn} on the chart.`,
      });
    }
  }

  for (const t of input.discography) {
    if (!t.cert) continue;
    const name =
      t.cert.level === 'platinum' && t.cert.multiple > 1 ? `${t.cert.multiple}× Platinum` : t.cert.level.charAt(0).toUpperCase() + t.cert.level.slice(1);
    trophies.push({
      id: `cert:${t.id}`,
      kind: 'cert',
      tier: CERT_TIER[t.cert.level],
      title: name,
      sub: t.title,
      year: careerYear(t.cert.week),
      story: `“${t.title}” was certified ${name.toLowerCase()} in year ${careerYear(t.cert.week)}, on ${t.totalStreams.toLocaleString('en-US')} streams and counting.`,
    });
  }

  trophies.sort((a, b) => b.year - a.year || KIND_RANK[a.kind] - KIND_RANK[b.kind] || a.title.localeCompare(b.title));

  return {
    wins: input.awards.filter((a) => a.won).length,
    nominations: input.awards.length,
    shows: new Set(input.awards.map((a) => a.year)).size,
    numberOnes: input.runs.filter((r) => r.peak === 1).length,
    plaques: input.discography.filter((t) => !!t.cert).length,
    trophies,
  };
}

/** Trophies grouped by career year, newest first: one shelf per year. */
export function shelvesByYear(trophies: readonly Trophy[]): { year: number; items: Trophy[] }[] {
  const by = new Map<number, Trophy[]>();
  for (const t of trophies) by.set(t.year, [...(by.get(t.year) ?? []), t]);
  return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([year, items]) => ({ year, items }));
}
