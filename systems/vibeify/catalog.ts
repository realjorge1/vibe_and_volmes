import type { MusicGenre } from '../../types/player';
import type { Track } from '../../types/music';
import type { ChartRow, NpcSong } from '../../types/calendar';
import { useMusicStore } from '../../store/musicStore';
import { usePlayerStore } from '../../store/playerStore';
import { useAudioStore } from '../../store/audioStore';
import { useCalendarStore } from '../../store/calendarStore';
import { useGameStore } from '../../store/gameStore';
import { useRivalryStore } from '../../store/rivalryStore';
import { RIVAL_ARTISTS } from '../../data/artists/rivalArtists';
import { BEAT_CATALOG, getBeat } from '../../data/beats/beatCatalog';
import { genreLabel } from '../../utils/formatters';
import { trackTitleFrom } from '../../utils/nameGenerator';
import { hashOf } from '../visuals/photoIndex';
import { popular } from './stats';

/**
 * VIBEIFY'S CATALOG.
 *
 * What the streaming app has to play: the artist's own released songs, every
 * song on the world's chart, the artists behind them, and the playlists the
 * platform builds out of all of it.
 *
 * Nothing here is invented out of nothing — a Vibeify song is always a real
 * `Track` of the artist's or a real `NpcSong` off the chart board, so a
 * number the app prints is the same number the rest of the game believes.
 *
 * The playlist names are the game's own. Real editorial playlists are brands
 * (see docs/ship-readiness/lookalike-review.md), so Vibeify runs its own.
 */

export interface VibeifySong {
  /** `mine:<trackId>` or `world:<npcSongId>` — stable, so a queue survives a re-render. */
  id: string;
  title: string;
  artist: string;
  /** The artist page this song leads to: 'player', a rival id, or null. */
  artistId: string | null;
  /** The artist's own song: their track id. */
  trackId: string | null;
  plays: number;
  durationSec: number;
  mine: boolean;
  /** Cover art id for the artist's own songs; world songs get a gradient. */
  coverArtId: string | null;
  explicit: boolean;
}

export interface VibeifyArtist {
  id: string;
  name: string;
  genre: MusicGenre;
  /** Monthly listeners, as the artist page prints them. */
  listeners: number;
  mine: boolean;
}

export type PlaylistKind = 'chart' | 'mix' | 'genre' | 'mood' | 'mine' | 'liked';

export interface VibeifyPlaylist {
  id: string;
  title: string;
  /** The line under the title on the playlist page. */
  blurb: string;
  kind: PlaylistKind;
  songs: VibeifySong[];
  /** Cover gradient stops. */
  colors: readonly [string, string];
}

// ── Songs ──────────────────────────────────────────────────────────────────

/** Songs on a world chart row have no file; a bundled instrumental stands in. */
export function standInBeatId(seed: string): string | null {
  const playable = BEAT_CATALOG.filter((b) => b.asset != null);
  const pool = playable.length > 0 ? playable : BEAT_CATALOG;
  return pool.length > 0 ? pool[hashOf(seed) % pool.length].id : null;
}

/** A plausible runtime for a song nobody recorded: 2:10 to 4:05. */
function runtime(seed: string): number {
  return 130 + (hashOf(`${seed}:len`) % 116);
}

export function songOfTrack(track: Track): VibeifySong {
  const produced = useAudioStore.getState().producedSongs.find((s) => s.trackId === track.id) ?? null;
  const beat = produced?.beatId ? getBeat(produced.beatId) : null;
  return {
    id: `mine:${track.id}`,
    title: track.title,
    artist: usePlayerStore.getState().player?.artistName ?? 'You',
    artistId: 'player',
    trackId: track.id,
    plays: Math.max(0, Math.round(track.totalStreams)),
    durationSec: Math.round(produced?.durationSec ?? beat?.durationSec ?? runtime(track.id)),
    mine: true,
    coverArtId: produced?.coverArtId ?? null,
    explicit: !!produced?.controversial,
  };
}

/** Which named artist a world song belongs to, when it is one of theirs. */
function rivalIdOfName(name: string): string | null {
  const hit = RIVAL_ARTISTS.find((a) => a.name === name);
  return hit?.id ?? null;
}

export function songOfRow(row: ChartRow): VibeifySong {
  const id = row.npcSongId ?? `${row.artist}-${row.title}`;
  return {
    id: `world:${id}`,
    title: row.title,
    artist: row.artist,
    artistId: rivalIdOfName(row.artist),
    trackId: null,
    // A chart row carries no play count for other people's songs; its
    // position is the only honest signal, so the app shows that instead.
    plays: row.streams ?? 0,
    durationSec: runtime(id),
    mine: false,
    coverArtId: null,
    explicit: hashOf(`${id}:ex`) % 5 === 0,
  };
}

export function songOfNpc(song: NpcSong): VibeifySong {
  return {
    id: `world:${song.id}`,
    title: song.title,
    artist: song.artist,
    artistId: rivalIdOfName(song.artist),
    trackId: null,
    plays: 0,
    durationSec: runtime(song.id),
    mine: false,
    coverArtId: null,
    explicit: hashOf(`${song.id}:ex`) % 5 === 0,
  };
}

/** The artist's own catalog, most played first. */
export function myCatalog(): VibeifySong[] {
  return popular(useMusicStore.getState().discography, 200).map(songOfTrack);
}

/** Everything on the world's chart this month, in chart order. */
export function chartSongs(): VibeifySong[] {
  const board = useCalendarStore.getState().chart;
  if (board) return board.rows.map(songOfRow);
  return useCalendarStore.getState().npcSongs.map(songOfNpc);
}

// ── Playlists ──────────────────────────────────────────────────────────────

const PL_COLORS: Record<PlaylistKind, readonly [string, string]> = {
  chart: ['#8B6CFF', '#3A2A7A'],
  mix: ['#FF5FA2', '#5B2A8C'],
  genre: ['#36D6FF', '#1E4F8C'],
  mood: ['#FFB347', '#8C3A2A'],
  mine: ['#A08BFF', '#2A1F55'],
  liked: ['#C7B2FF', '#5C3FD0'],
};

const MOODS: readonly { id: string; title: string; blurb: string; test: (s: VibeifySong) => boolean }[] = [
  {
    id: 'latenight',
    title: 'Late Night Drive',
    blurb: 'Windows down, nothing to prove.',
    test: (s) => hashOf(`${s.id}:mood`) % 3 === 0,
  },
  {
    id: 'reset',
    title: 'Gym Reset',
    blurb: 'The loudest forty minutes of your day.',
    test: (s) => hashOf(`${s.id}:mood`) % 3 === 1,
  },
  {
    id: 'sadhours',
    title: 'Sad Hours',
    blurb: 'For when it has not stopped raining.',
    test: (s) => hashOf(`${s.id}:mood`) % 3 === 2,
  },
];

function take(songs: readonly VibeifySong[], n: number, seed: string): VibeifySong[] {
  return songs
    .slice()
    .map((s, i) => ({ s, k: hashOf(`${seed}:${s.id}:${i}`) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, n)
    .map((x) => x.s);
}

/**
 * The playlists Vibeify puts in front of the artist. Their own songs lead
 * wherever they have earned it: a new release is in Fresh Drop on day one,
 * and the daily mixes are built around what they make.
 */
export function playlistsFor(mine: readonly VibeifySong[], world: readonly VibeifySong[]): VibeifyPlaylist[] {
  const week = useGameStore.getState().week;
  const genre = usePlayerStore.getState().player?.genre ?? 'pop';
  const discography = useMusicStore.getState().discography;
  const fresh = discography.filter((t) => week - t.releasedAtWeek <= 2).map((t) => `mine:${t.id}`);
  const out: VibeifyPlaylist[] = [];

  out.push({
    id: 'pl-top50',
    title: 'Top 50: The World',
    blurb: 'The fifty biggest songs on Vibeify right now, updated every month.',
    kind: 'chart',
    songs: world.slice(0, 50),
    colors: PL_COLORS.chart,
  });

  out.push({
    id: 'pl-fresh',
    title: 'Fresh Drop',
    blurb: 'Everything new worth hearing this month.',
    kind: 'chart',
    songs: [...mine.filter((s) => fresh.includes(s.id)), ...take(world.slice(0, 30), 24, `fresh-${week}`)],
    colors: ['#3DDC84', '#1C6B45'],
  });

  for (let i = 1; i <= 3; i++) {
    const seed = `mix${i}-${week}`;
    out.push({
      id: `pl-mix-${i}`,
      title: `Daily Vibe ${i}`,
      blurb:
        mine.length > 0 && i === 1
          ? `Built around you and the artists your listeners play next.`
          : 'Songs you keep coming back to, and a few you have not met yet.',
      kind: 'mix',
      songs: [...(i === 1 ? mine.slice(0, 4) : []), ...take(world, 22, seed)],
      colors: PL_COLORS.mix,
    });
  }

  out.push({
    id: 'pl-weekly',
    title: 'Your Monthly Find',
    blurb: 'Thirty songs picked for you. New list every month.',
    kind: 'mix',
    songs: take(world, 30, `weekly-${week}`),
    colors: ['#7CF5C8', '#1F7A6B'],
  });

  const genres: MusicGenre[] = [...new Set<MusicGenre>([genre, 'hip-hop', 'pop', 'r&b', 'rock'])].slice(0, 4);
  for (const g of genres) {
    const label = genreLabel(g);
    out.push({
      id: `pl-genre-${g}`,
      title: `${label} Right Now`,
      blurb: `The state of ${label} this month.`,
      kind: 'genre',
      songs: [
        ...mine.filter((s) => discography.find((t) => `mine:${t.id}` === s.id)?.genre === g),
        ...take(world, 26, `genre-${g}-${week}`),
      ],
      colors: PL_COLORS.genre,
    });
  }

  for (const mood of MOODS) {
    out.push({
      id: `pl-mood-${mood.id}`,
      title: mood.title,
      blurb: mood.blurb,
      kind: 'mood',
      songs: [...mine.filter(mood.test), ...world.filter(mood.test).slice(0, 25)],
      colors: PL_COLORS.mood,
    });
  }

  if (mine.length > 0) {
    out.push({
      id: 'pl-mine',
      title: 'This Is You',
      blurb: 'Your catalog, in the order the world plays it.',
      kind: 'mine',
      songs: [...mine],
      colors: PL_COLORS.mine,
    });
  }

  return out;
}

export function likedPlaylist(liked: ReadonlySet<string>, all: readonly VibeifySong[]): VibeifyPlaylist {
  return {
    id: 'pl-liked',
    title: 'Liked Songs',
    blurb: 'Every song you tapped the heart on.',
    kind: 'liked',
    songs: all.filter((s) => liked.has(s.id)),
    colors: PL_COLORS.liked,
  };
}

// ── Artists ────────────────────────────────────────────────────────────────

/**
 * The world's artists as Vibeify lists them, biggest first. Their listener
 * counts follow the careers the rivalry engine is actually running.
 */
export function worldArtists(): VibeifyArtist[] {
  const careers = useRivalryStore.getState().rivals;
  return RIVAL_ARTISTS.map((a) => {
    const fans = careers[a.id]?.fans ?? a.fans;
    return {
      id: a.id,
      name: a.name,
      genre: a.genre,
      // A big artist's monthly listeners run ahead of their fan base.
      listeners: Math.round(fans * 1.4),
      mine: false,
    };
  }).sort((x, y) => y.listeners - x.listeners);
}

export function artistById(id: string): VibeifyArtist | null {
  return worldArtists().find((a) => a.id === id) ?? null;
}

/**
 * A named artist's catalog. Whatever of theirs is on the chart right now comes
 * first, with the chart's own numbers; under it sits their back catalogue,
 * eight songs sized against the fan base the rivalry engine is running for
 * them. Deterministic from their id, so the page looks the same every time it
 * is opened and the same every session.
 *
 * These are the only songs in the app that the simulation did not write, and
 * they exist because an artist page with nothing on it would be a worse lie
 * than a back catalogue: the game already says Nova Starr has four million
 * fans, so she has records.
 */
export function artistCatalog(id: string, onChart: readonly VibeifySong[]): VibeifySong[] {
  const artist = artistById(id);
  if (!artist) return [...onChart];
  const charting = onChart.filter((s) => s.artistId === id);
  const back: VibeifySong[] = [];
  for (let i = 0; i < 8; i++) {
    const seed = hashOf(`${id}:catalog:${i}`);
    const title = trackTitleFrom(artist.genre, seed);
    if (charting.some((s) => s.title === title)) continue;
    // Their biggest record is played about as often as they have listeners
    // over a career; each one down the list is a good deal smaller.
    const plays = Math.round(artist.listeners * (14 * Math.pow(0.62, i)) * (0.8 + (seed % 40) / 100));
    back.push({
      id: `world:${id}-cat-${i}`,
      title,
      artist: artist.name,
      artistId: id,
      trackId: null,
      plays: Math.max(0, plays),
      durationSec: runtime(`${id}-cat-${i}`),
      mine: false,
      coverArtId: null,
      explicit: seed % 5 === 0,
    });
  }
  return [...charting, ...back];
}

/** Artists a listener goes to next: same genre first, then the biggest names. */
export function fansAlsoLike(genre: MusicGenre, exclude = '', n = 8): VibeifyArtist[] {
  const all = worldArtists().filter((a) => a.id !== exclude);
  const same = all.filter((a) => a.genre === genre);
  const rest = all.filter((a) => a.genre !== genre);
  return [...same, ...rest].slice(0, n);
}
