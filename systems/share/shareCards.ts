import { careerYear } from '../calendar/calendar';
import type { WrappedCard, AwardRecord } from '../../types/calendar';
import type { CareerDossier } from '../../types/legacy';
import type { Track } from '../../types/music';
import { certLabel, unitsFor } from '../stardom/certifications';
import { formatFanCount, formatMoney, formatStreams } from '../../utils/statHelpers';

/**
 * SHARE CARDS, pure: what goes on the image a player sends from the game.
 * Each builder turns one big moment (a Wrapped, a chart peak, a plaque, a
 * trophy, a finished life) into the same shape; components/share draws it
 * and systems/share/shareImage captures it for the share sheet. The plain
 * text is the fallback when an image can't be made.
 */

export const GAME_NAME = 'Vibe & Volumes';

export type ShareKind = 'wrapped' | 'chart' | 'plaque' | 'award' | 'ending' | 'career';

export interface ShareCardData {
  kind: ShareKind;
  /** Small caps over everything: "YEAR 3 WRAPPED". */
  eyebrow: string;
  artist: string;
  /** The big thing: "#1", "48.2M", "Best New Artist". */
  headline: string;
  /** Under it, e.g. what the number is or the song. */
  subhead?: string;
  /** Up to four figures. */
  stats: { label: string; value: string }[];
  /** One line of story. */
  line?: string;
  /** Small chips, e.g. the titles a life earned. */
  chips?: string[];
  /** The background, top-left to bottom-right. */
  colors: readonly [string, string, ...string[]];
  /** Plaques: gold / platinum / diamond. */
  metal?: string;
  /** Plaques: the engraved line, e.g. "1,200,000 units". */
  plate?: string;
  /** For the share sheet when there's no image. */
  text: string;
  /** File name, without the extension. */
  fileName: string;
}

function slug(s: string): string {
  return s.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').slice(0, 40).toLowerCase() || 'card';
}

function textOf(c: Omit<ShareCardData, 'text' | 'fileName'>): string {
  return [
    `${c.artist} · ${c.eyebrow.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase())}`,
    `${c.headline}${c.subhead ? ` · ${c.subhead}` : ''}`,
    ...c.stats.map((s) => `${s.label}: ${s.value}`),
    c.chips && c.chips.length > 0 ? c.chips.join(' · ') : null,
    c.line ?? null,
    `— ${GAME_NAME}`,
  ]
    .filter((l): l is string => !!l)
    .join('\n');
}

function finish(c: Omit<ShareCardData, 'text' | 'fileName'>, stem: string): ShareCardData {
  return { ...c, text: textOf(c), fileName: slug(`${c.artist}_${stem}`) };
}

/** A year in music. */
export function wrappedCard(w: WrappedCard, artist: string): ShareCardData {
  const stats: ShareCardData['stats'] = [
    { label: 'New fans', value: `${w.fansGained >= 0 ? '+' : '−'}${formatFanCount(Math.abs(w.fansGained))}` },
  ];
  if (w.bestPeak !== null) stats.push({ label: 'Best peak', value: `#${w.bestPeak}` });
  else stats.push({ label: 'Releases', value: `${w.releases}` });
  if (w.awardsWon > 0) stats.push({ label: 'Awards', value: `${w.awardsWon}` });
  else if (w.showsPlayed > 0) stats.push({ label: 'Shows', value: `${w.showsPlayed}` });
  stats.push({ label: 'Earned', value: formatMoney(w.earned) });
  return finish(
    {
      kind: 'wrapped',
      eyebrow: `YEAR ${w.year} WRAPPED`,
      artist,
      headline: formatStreams(w.streams),
      subhead: 'streams this year',
      stats,
      line: w.topSong ? `Song of the year: "${w.topSong.title}"` : w.rankLine,
      colors: ['#8B6CFF', '#FF4FA3', '#36D6FF'],
    },
    `wrapped_${w.year}`
  );
}

const CHART_LINE = (pos: number) =>
  pos === 1 ? 'Number one. Nobody bigger this month.' : pos <= 10 ? 'Top ten.' : pos <= 40 ? 'On the Hot 100, climbing.' : 'On the Hot 100.';

/** A song's place on the chart (its peak, or this week's position). */
export function chartCard(artist: string, title: string, position: number, week: number, streams: number): ShareCardData {
  return finish(
    {
      kind: 'chart',
      eyebrow: position === 1 ? 'NUMBER ONE' : 'THE HOT 100',
      artist,
      headline: `#${position}`,
      subhead: `"${title}"`,
      stats: [
        { label: 'Streams', value: formatStreams(streams) },
        { label: 'Year', value: `${careerYear(week)}` },
      ],
      line: CHART_LINE(position),
      colors: position === 1 ? ['#FFAE3B', '#FF5470', '#8B6CFF'] : position <= 10 ? ['#36D6FF', '#6A45F5'] : ['#6A45F5', '#1B1636'],
    },
    `chart_${slug(title)}`
  );
}

/** A certified song: the plaque on the wall. */
export function plaqueCard(artist: string, track: Track): ShareCardData | null {
  if (!track.cert) return null;
  const label = certLabel(track.cert);
  const colors: ShareCardData['colors'] =
    track.cert.level === 'diamond' ? ['#7FD8F5', '#5B3FD1'] : track.cert.level === 'platinum' ? ['#A9B4CF', '#454B6B'] : ['#E0A63A', '#7A4210'];
  return finish(
    {
      kind: 'plaque',
      eyebrow: 'THE RECORD BOARD',
      artist,
      headline: label,
      subhead: `"${track.title}"`,
      stats: [
        { label: 'Streams', value: formatStreams(track.totalStreams) },
        ...(track.peakChartPosition ? [{ label: 'Peak', value: `#${track.peakChartPosition}` }] : []),
      ],
      colors,
      metal: track.cert.level,
      plate: `${unitsFor(track.totalStreams).toLocaleString('en-US')} units`,
    },
    `plaque_${slug(track.title)}`
  );
}

/** A trophy from the Meridians. */
export function awardCard(artist: string, a: AwardRecord): ShareCardData {
  return finish(
    {
      kind: 'award',
      eyebrow: `THE MERIDIANS · YEAR ${a.year}`,
      artist,
      headline: a.label,
      subhead: a.work ? `for "${a.work}"` : undefined,
      stats: [],
      line: 'Winner.',
      colors: ['#F5B544', '#B8682A', '#6A45F5'],
    },
    `meridian_${a.year}_${slug(a.label)}`
  );
}

function careerStats(d: CareerDossier): ShareCardData['stats'] {
  return [
    { label: 'Peak fans', value: formatFanCount(d.peakFans) },
    { label: 'Earned', value: formatMoney(d.lifetimeEarnings) },
    { label: 'Years', value: `${Math.max(1, Math.round(d.weeksActive / 12))}` },
    { label: 'Legacy', value: `${d.legacy.total}` },
  ];
}

/** A whole career, still going. */
export function careerCard(d: CareerDossier): ShareCardData {
  return finish(
    {
      kind: 'career',
      eyebrow: 'THE STORY SO FAR',
      artist: d.artistName,
      headline: d.identity.title,
      stats: careerStats(d),
      line: d.identity.blurb,
      colors: ['#8B6CFF', '#1B1636'],
    },
    'career'
  );
}

/** A life, over: how it ended, the numbers, and the titles it earned. */
export function endingCard(d: CareerDossier, ending: { label: string; age: number; finalLine: string }, titles: string[]): ShareCardData {
  return finish(
    {
      kind: 'ending',
      eyebrow: `${ending.label.toUpperCase()} · AGE ${ending.age}`,
      artist: d.artistName,
      headline: d.identity.title,
      stats: careerStats(d),
      chips: titles.slice(0, 6),
      line: ending.finalLine,
      colors: ['#F5B544', '#8B6CFF', '#1B1636'],
    },
    'legacy'
  );
}
