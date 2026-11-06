import type { CertLevel, Track, TrackCert } from '../../types/music';

/**
 * RECORD CERTIFICATIONS: the plaques on the wall.
 *
 * The Record Board certifies a song by units, the way the real industry does:
 * 150 streams make a unit; 500K units is Gold, every million is another
 * Platinum, ten million is Diamond. Pure: what a stream count is worth, and
 * which songs just crossed a line.
 */

export const STREAMS_PER_UNIT = 150;
export const GOLD_UNITS = 500_000;
export const PLATINUM_UNITS = 1_000_000;
export const DIAMOND_UNITS = 10_000_000;

/** Who certifies records in this world. */
export const RECORD_BOARD = 'the Record Board';

export interface CertView {
  level: CertLevel;
  multiple: number;
  units: number;
}

export function unitsFor(totalStreams: number): number {
  return Math.floor(Math.max(0, totalStreams) / STREAMS_PER_UNIT);
}

/** The highest certification a stream count has earned, or null. */
export function certFor(totalStreams: number): CertView | null {
  const units = unitsFor(totalStreams);
  if (units >= DIAMOND_UNITS) return { level: 'diamond', multiple: 1, units };
  if (units >= PLATINUM_UNITS) return { level: 'platinum', multiple: Math.floor(units / PLATINUM_UNITS), units };
  if (units >= GOLD_UNITS) return { level: 'gold', multiple: 1, units };
  return null;
}

/** Orders certifications: Gold 1, Platinum 2..10, Diamond 11. */
export function certRank(c: Pick<TrackCert, 'level' | 'multiple'> | null | undefined): number {
  if (!c) return 0;
  if (c.level === 'diamond') return 11;
  if (c.level === 'platinum') return 1 + Math.min(9, c.multiple);
  return 1;
}

/** "Gold", "Platinum", "3× Platinum", "Diamond". */
export function certLabel(c: Pick<TrackCert, 'level' | 'multiple'>): string {
  if (c.level === 'platinum') return c.multiple > 1 ? `${c.multiple}× Platinum` : 'Platinum';
  return c.level === 'diamond' ? 'Diamond' : 'Gold';
}

export interface NewCert {
  track: Track;
  cert: CertView;
}

/** Songs whose streams have earned more than they're certified for. */
export function newCerts(tracks: readonly Track[]): NewCert[] {
  const out: NewCert[] = [];
  for (const track of tracks) {
    const cert = certFor(track.totalStreams);
    if (cert && certRank(cert) > certRank(track.cert)) out.push({ track, cert });
  }
  return out;
}

/** Catalog streaming milestones: the clubs an artist joins. */
export const STREAM_CLUBS: readonly { at: number; name: string }[] = [
  { at: 1_000_000, name: 'The Million Club' },
  { at: 10_000_000, name: 'Ten Million Streams' },
  { at: 100_000_000, name: 'Hundred Million Club' },
  { at: 1_000_000_000, name: 'The Billion Club' },
  { at: 10_000_000_000, name: 'Ten Billion Streams' },
];

/** Clubs a catalog total has reached that aren't in `joined` yet. */
export function newClubs(totalStreams: number, joined: readonly number[]): { at: number; name: string }[] {
  return STREAM_CLUBS.filter((c) => totalStreams >= c.at && !joined.includes(c.at));
}
