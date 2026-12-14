import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MusicGenre } from '../../../../types/player';
import type { VibeifyArtist, VibeifyPlaylist, VibeifySong } from '../../../../systems/vibeify/catalog';
import type { VibeifyEpisode, VibeifyShow } from '../../../../systems/vibeify/shows';
import { artistById, fansAlsoLike } from '../../../../systems/vibeify/catalog';
import { type ArtistStats, type SongStat, songStats, topCities } from '../../../../systems/vibeify/stats';
import { notesOf } from '../../../../systems/vibeify/notes';
import { useMusicStore } from '../../../../store/musicStore';
import { usePlayerStore } from '../../../../store/playerStore';
import { useGameStore } from '../../../../store/gameStore';
import { openLink } from '../../../../systems/realworld/openLink';
import { genreLabel, shortDate } from '../../../../utils/formatters';
import { hashOf } from '../../kit';
import { T } from '../../T';
import { ExitButton } from '../../PhoneApp';
import { PageHeader } from '../../Page';
import { ArtistPortrait } from '../../../look/ArtistPortrait';
import { Photo } from '../../../visuals/Photo';
import { rivalPhoto } from '../../../../systems/visuals/people';
import {
  Bars,
  BigStat,
  Chip,
  Cover,
  Delta,
  Empty,
  Head,
  PlayFab,
  SongRow,
  StatLine,
  Tile,
  V,
  plays,
  playsShort,
} from './parts';

/**
 * Vibeify's pages: Search, Your Library, an artist, a playlist, a podcast,
 * and the one that matters most — Vibeify for Artists, where the artist
 * watches their own numbers rise and fall month by month.
 */

export interface Acts {
  play: (song: VibeifySong, queue?: readonly VibeifySong[]) => void;
  /** The song playing right now, so a row can light up. */
  currentId: string | null;
  playing: boolean;
  liked: ReadonlySet<string>;
  like: (id: string) => void;
  followed: ReadonlySet<string>;
  follow: (id: string) => void;
  openArtist: (id: string) => void;
  openPlaylist: (id: string) => void;
  openShow: (id: string) => void;
  openEpisode: (showId: string, episode: VibeifyEpisode) => void;
  openStats: () => void;
  /** Shuffle a list and start it. */
  shufflePlay: (songs: readonly VibeifySong[]) => void;
}

/** Room at the foot of every page for the mini-player docked over the tabs. */
const SUB = { paddingBottom: 96 } as const;

// ── Search ─────────────────────────────────────────────────────────────────

const BROWSE: readonly { title: string; colors: readonly [string, string]; genre?: MusicGenre }[] = [
  { title: 'Hip-Hop', colors: ['#FF5F6D', '#5C1020'], genre: 'hip-hop' },
  { title: 'Pop', colors: ['#FF5FA2', '#4A1030'], genre: 'pop' },
  { title: 'R&B', colors: ['#8B6CFF', '#241347'], genre: 'r&b' },
  { title: 'Rock', colors: ['#FFC53D', '#4A3400'], genre: 'rock' },
  { title: 'Charts', colors: ['#36D6FF', '#10364A'] },
  { title: 'New Releases', colors: ['#3DDC84', '#0E3B23'] },
  { title: 'Made For You', colors: ['#C7B2FF', '#2C1E55'] },
  { title: 'Podcasts', colors: ['#FF7A59', '#4D1F15'] },
];

export function Search({
  songs,
  artists,
  playlists,
  shows,
  acts,
}: {
  songs: readonly VibeifySong[];
  artists: readonly VibeifyArtist[];
  playlists: readonly VibeifyPlaylist[];
  shows: readonly VibeifyShow[];
  acts: Acts;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const tile = (width - 16 * 2 - 12) / 2;

  const hits = useMemo(() => {
    if (term.length === 0) return null;
    const match = (s: string) => s.toLowerCase().includes(term);
    return {
      songs: songs.filter((s) => match(s.title) || match(s.artist)).slice(0, 25),
      artists: artists.filter((a) => match(a.name)).slice(0, 8),
      playlists: playlists.filter((p) => match(p.title)).slice(0, 8),
      shows: shows.filter((s) => match(s.name)).slice(0, 6),
    };
  }, [term, songs, artists, playlists, shows]);

  return (
    <View style={styles.fill}>
      <View style={[styles.searchTop, { paddingTop: insets.top + 8 }]}>
        <View style={styles.searchHead}>
          <ExitButton color={V.text} size={26} />
          <T size={25} weight="800" color={V.text} style={styles.flex}>
            Search
          </T>
        </View>
        <View style={styles.field}>
          <Ionicons name="search" size={20} color={V.bg} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Songs, artists, podcasts"
            placeholderTextColor="rgba(11,10,18,0.6)"
            style={styles.input}
            returnKeyType="search"
          />
          {q.length > 0 ? (
            <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Clear">
              <Ionicons name="close" size={20} color={V.bg} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={SUB} keyboardShouldPersistTaps="handled">
        {hits === null ? (
          <>
            <Head>Browse all</Head>
            <View style={styles.grid}>
              {BROWSE.map((b) => (
                <Pressable
                  key={b.title}
                  onPress={() => setQ(b.genre ? genreLabel(b.genre) : b.title)}
                  style={[styles.browse, { width: tile }]}
                  accessibilityRole="button"
                >
                  <LinearGradient colors={b.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                  <T size={15} weight="800" color="#FFFFFF" numberOfLines={2}>
                    {b.title}
                  </T>
                </Pressable>
              ))}
            </View>
          </>
        ) : hits.songs.length + hits.artists.length + hits.playlists.length + hits.shows.length === 0 ? (
          <Empty title={`No results for "${q.trim()}"`} body="Check the spelling, or try something less specific." />
        ) : (
          <>
            {hits.artists.length > 0 ? <Head>Artists</Head> : null}
            {hits.artists.map((a) => (
              <Pressable key={a.id} onPress={() => acts.openArtist(a.id)} style={styles.plainRow} accessibilityRole="button">
                <Cover title={a.name} seed={a.id} size={48} round />
                <View style={styles.flex}>
                  <T size={15.5} weight="500" color={V.text} numberOfLines={1}>
                    {a.name}
                  </T>
                  <T size={13} color={V.muted}>
                    {`Artist · ${playsShort(a.listeners)} monthly listeners`}
                  </T>
                </View>
              </Pressable>
            ))}
            {hits.songs.length > 0 ? <Head>Songs</Head> : null}
            {hits.songs.map((s) => (
              <SongRow
                key={s.id}
                song={s}
                active={acts.currentId === s.id}
                liked={acts.liked.has(s.id)}
                onPress={() => acts.play(s, hits.songs)}
                onLike={() => acts.like(s.id)}
              />
            ))}
            {hits.playlists.length > 0 ? <Head>Playlists</Head> : null}
            {hits.playlists.map((p) => (
              <Pressable key={p.id} onPress={() => acts.openPlaylist(p.id)} style={styles.plainRow} accessibilityRole="button">
                <Cover title={p.title} seed={p.id} colors={p.colors} size={48} />
                <View style={styles.flex}>
                  <T size={15.5} weight="500" color={V.text} numberOfLines={1}>
                    {p.title}
                  </T>
                  <T size={13} color={V.muted}>{`Playlist · ${p.songs.length} songs`}</T>
                </View>
              </Pressable>
            ))}
            {hits.shows.length > 0 ? <Head>Podcasts</Head> : null}
            {hits.shows.map((s) => (
              <Pressable key={s.id} onPress={() => acts.openShow(s.id)} style={styles.plainRow} accessibilityRole="button">
                <Cover title={s.name} seed={s.id} size={48} />
                <View style={styles.flex}>
                  <T size={15.5} weight="500" color={V.text} numberOfLines={1}>
                    {s.name}
                  </T>
                  <T size={13} color={V.muted}>{`Podcast · ${s.episodes.length} episodes`}</T>
                </View>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

// ── Your Library ───────────────────────────────────────────────────────────

type LibTab = 'playlists' | 'artists' | 'songs' | 'podcasts';

export function Library({
  playlists,
  liked,
  artists,
  shows,
  mine,
  acts,
}: {
  playlists: readonly VibeifyPlaylist[];
  liked: VibeifyPlaylist;
  artists: readonly VibeifyArtist[];
  shows: readonly VibeifyShow[];
  mine: readonly VibeifySong[];
  acts: Acts;
}) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<LibTab>('playlists');
  const name = usePlayerStore((s) => s.player?.artistName ?? 'You');
  const followed = artists.filter((a) => acts.followed.has(a.id));

  return (
    <View style={styles.fill}>
      <View style={[styles.libTop, { paddingTop: insets.top + 8 }]}>
        <View style={[styles.searchHead, styles.libHead]}>
          <ExitButton color={V.text} size={26} />
          <T size={25} weight="800" color={V.text} style={styles.flex}>
            Your Library
          </T>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="Playlists" on={tab === 'playlists'} onPress={() => setTab('playlists')} />
          <Chip label="Artists" on={tab === 'artists'} onPress={() => setTab('artists')} />
          <Chip label="Your songs" on={tab === 'songs'} onPress={() => setTab('songs')} />
          <Chip label="Podcasts" on={tab === 'podcasts'} onPress={() => setTab('podcasts')} />
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={SUB}>
        {tab === 'playlists' ? (
          <>
            <Pressable onPress={() => acts.openPlaylist('pl-liked')} style={styles.plainRow} accessibilityRole="button">
              <LinearGradient colors={liked.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.likedArt}>
                <Ionicons name="heart" size={22} color="#FFFFFF" />
              </LinearGradient>
              <View style={styles.flex}>
                <T size={15.5} weight="600" color={V.text}>
                  Liked Songs
                </T>
                <T size={13} color={V.muted}>{`Playlist · ${liked.songs.length} songs`}</T>
              </View>
            </Pressable>
            {playlists.map((p) => (
              <Pressable key={p.id} onPress={() => acts.openPlaylist(p.id)} style={styles.plainRow} accessibilityRole="button">
                <Cover title={p.title} seed={p.id} colors={p.colors} size={48} />
                <View style={styles.flex}>
                  <T size={15.5} weight="500" color={V.text} numberOfLines={1}>
                    {p.title}
                  </T>
                  <T size={13} color={V.muted}>{`Playlist · ${p.songs.length} songs`}</T>
                </View>
              </Pressable>
            ))}
          </>
        ) : null}

        {tab === 'artists' ? (
          <>
            <Pressable onPress={() => acts.openArtist('player')} style={styles.plainRow} accessibilityRole="button">
              <Cover title={name} seed="player" size={48} round />
              <View style={styles.flex}>
                <T size={15.5} weight="600" color={V.text} numberOfLines={1}>
                  {name}
                </T>
                <T size={13} color={V.accent}>
                  You
                </T>
              </View>
            </Pressable>
            {followed.length === 0 ? (
              <Empty title="You follow nobody yet" body="Open an artist and tap Follow. They turn up here, and so do their new releases." />
            ) : (
              followed.map((a) => (
                <Pressable key={a.id} onPress={() => acts.openArtist(a.id)} style={styles.plainRow} accessibilityRole="button">
                  <Cover title={a.name} seed={a.id} size={48} round />
                  <View style={styles.flex}>
                    <T size={15.5} weight="500" color={V.text} numberOfLines={1}>
                      {a.name}
                    </T>
                    <T size={13} color={V.muted}>{`Artist · ${playsShort(a.listeners)} monthly listeners`}</T>
                  </View>
                </Pressable>
              ))
            )}
          </>
        ) : null}

        {tab === 'songs' ? (
          mine.length === 0 ? (
            <Empty title="Nothing released yet" body="Make a song in the Studio and put it out. It lands here, and the numbers start the same month." />
          ) : (
            <>
              <View style={styles.libPlay}>
                <T size={13} color={V.muted} style={styles.flex}>
                  {`${mine.length} song${mine.length === 1 ? '' : 's'} · your catalog`}
                </T>
                <PlayFab playing={acts.playing && mine.some((s) => s.id === acts.currentId)} onPress={() => acts.play(mine[0], mine)} size={44} />
              </View>
              {mine.map((s) => (
                <SongRow
                  key={s.id}
                  song={s}
                  showPlays
                  active={acts.currentId === s.id}
                  liked={acts.liked.has(s.id)}
                  onPress={() => acts.play(s, mine)}
                  onLike={() => acts.like(s.id)}
                />
              ))}
            </>
          )
        ) : null}

        {tab === 'podcasts' ? (
          shows.length === 0 ? (
            <Empty title="No shows yet" body="Music news turns up here as episodes once the world has something to say about you." />
          ) : (
            shows.map((s) => (
              <Pressable key={s.id} onPress={() => acts.openShow(s.id)} style={styles.plainRow} accessibilityRole="button">
                <Cover title={s.name} seed={s.id} size={48} />
                <View style={styles.flex}>
                  <T size={15.5} weight="500" color={V.text} numberOfLines={1}>
                    {s.name}
                  </T>
                  <T size={13} color={V.muted}>{`Podcast · ${s.episodes.length} episodes`}</T>
                </View>
              </Pressable>
            ))
          )
        ) : null}
      </ScrollView>
    </View>
  );
}

// ── An artist ──────────────────────────────────────────────────────────────

/** The picture behind an artist's name: the artist's own look, or a rival's. */
function ArtistHero({ id, name, height, width }: { id: string; name: string; height: number; width: number }) {
  if (id === 'player') {
    return <ArtistPortrait size={width} height={height} shape="square" />;
  }
  const photo = rivalPhoto(id, 'stage') ?? rivalPhoto(id);
  if (photo) return <Photo photo={photo} style={{ height }} />;
  return (
    <LinearGradient colors={['#3A2A7A', V.bg]} style={{ height }}>
      <View style={styles.heroFallback}>
        <T size={44} weight="900" color="rgba(255,255,255,0.1)">
          {name}
        </T>
      </View>
    </LinearGradient>
  );
}

export function ArtistPage({
  artistId,
  stats,
  songs,
  shows,
  acts,
  onBack,
}: {
  artistId: string;
  /** Only the artist's own page has real numbers behind it. */
  stats: ArtistStats | null;
  songs: readonly VibeifySong[];
  shows: readonly VibeifyShow[];
  acts: Acts;
  onBack: () => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const player = usePlayerStore((s) => s.player);
  const discography = useMusicStore((s) => s.discography);
  const me = artistId === 'player';
  const world = me ? null : artistById(artistId);
  const name = me ? player?.artistName ?? 'You' : world?.name ?? 'Artist';
  const genre = me ? player?.genre ?? 'pop' : world?.genre ?? 'pop';
  const listeners = me ? stats?.listeners ?? 0 : world?.listeners ?? 0;
  const top = songs.slice(0, 5);
  const hero = Math.round(width * 0.78);
  const alsoLike = fansAlsoLike(genre, me ? '' : artistId, 8);

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={SUB}>
        <View style={{ height: hero }}>
          <ArtistHero id={artistId} name={name} height={hero} width={width} />
          <LinearGradient colors={['rgba(11,10,18,0.5)', 'rgba(11,10,18,0)', 'rgba(11,10,18,0.35)', V.bg]} style={StyleSheet.absoluteFill} />
          <Pressable onPress={onBack} hitSlop={14} style={[styles.heroBack, { top: insets.top + 6 }]} accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
          </Pressable>
          <View style={styles.heroName}>
            <T size={38} weight="900" color="#FFFFFF" numberOfLines={2} lh={42}>
              {name}
            </T>
          </View>
        </View>

        <View style={styles.artistBar}>
          <T size={13.5} color={V.sub} style={styles.flex}>
            {listeners > 0 ? `${plays(listeners)} monthly listeners` : 'No listeners yet this month'}
          </T>
        </View>
        <View style={styles.artistActions}>
          <Pressable
            onPress={() => acts.follow(artistId)}
            style={[styles.follow, acts.followed.has(artistId) && styles.following]}
            accessibilityRole="button"
          >
            <T size={13} weight="700" color={V.text}>
              {acts.followed.has(artistId) ? 'Following' : 'Follow'}
            </T>
          </Pressable>
          <Pressable onPress={() => acts.shufflePlay(songs)} hitSlop={8} accessibilityLabel="Shuffle" style={styles.iconBtn}>
            <Ionicons name="shuffle" size={24} color={V.muted} />
          </Pressable>
          <View style={styles.flex} />
          {songs.length > 0 ? (
            <PlayFab playing={acts.playing && songs.some((s) => s.id === acts.currentId)} onPress={() => acts.play(songs[0], songs)} />
          ) : null}
        </View>

        {me && stats ? (
          <Pressable onPress={acts.openStats} style={styles.forArtists} accessibilityRole="button">
            <Ionicons name="stats-chart" size={19} color={V.accent} />
            <View style={styles.flex}>
              <T size={14.5} weight="700" color={V.text}>
                Vibeify for Artists
              </T>
              <T size={12.5} color={V.muted}>
                {stats.streamsChange === null
                  ? 'Your streams, month by month'
                  : stats.streamsChange >= 0
                    ? `Streams up this month. See where they came from.`
                    : `Streams down this month. See which songs are sliding.`}
              </T>
            </View>
            <Ionicons name="chevron-forward" size={18} color={V.muted} />
          </Pressable>
        ) : null}

        {songs.length === 0 ? (
          <Empty
            title={me ? 'Your catalog is empty' : `Nothing from ${name} on Vibeify yet`}
            body={me ? 'Release a song in the Studio. It appears here the same month, with its numbers.' : 'Their releases turn up here as the chart moves.'}
          />
        ) : (
          <>
            <Head>Popular</Head>
            {top.map((s, i) => (
              <SongRow
                key={s.id}
                song={s}
                index={i + 1}
                showPlays
                active={acts.currentId === s.id}
                liked={acts.liked.has(s.id)}
                onPress={() => acts.play(s, songs)}
                onLike={() => acts.like(s.id)}
              />
            ))}
            {songs.length > 5 ? (
              <>
                <Head>Discography</Head>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelfRow}>
                  {songs.slice(0, 20).map((s) => {
                    const track = discography.find((t) => `mine:${t.id}` === s.id);
                    return (
                      <Tile
                        key={s.id}
                        title={s.title}
                        sub={track ? `${shortDate(track.releasedAtWeek)} · ${track.type === 'single' ? 'Single' : track.type.toUpperCase()}` : 'Single'}
                        coverArtId={s.coverArtId}
                        seed={s.id}
                        size={132}
                        onPress={() => acts.play(s, songs)}
                      />
                    );
                  })}
                </ScrollView>
              </>
            ) : null}
          </>
        )}

        {me && stats ? <AboutMe stats={stats} shows={shows} acts={acts} /> : null}

        <Head>Fans also like</Head>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelfRow}>
          {alsoLike.map((a) => (
            <Tile
              key={a.id}
              title={a.name}
              sub={`${playsShort(a.listeners)} listeners`}
              seed={a.id}
              size={118}
              round
              onPress={() => acts.openArtist(a.id)}
            />
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

/** The About block on the artist's own page: where the listeners are. */
function AboutMe({ stats, shows, acts }: { stats: ArtistStats; shows: readonly VibeifyShow[]; acts: Acts }) {
  const player = usePlayerStore((s) => s.player);
  if (!player) return null;
  const cities = topCities(player.city, stats.listeners, hashOf(player.id));
  const mentions = shows
    .flatMap((show) => show.episodes.map((episode) => ({ show, episode })))
    .filter((e) => e.episode.title.includes(player.artistName))
    .slice(0, 3);

  return (
    <>
      <Head>About</Head>
      <View style={styles.about}>
        <T size={14} color={V.sub} lh={21}>
          {`${player.artistName} — ${genreLabel(player.genre)}, out of ${player.city}. ${plays(stats.followers)} follower${stats.followers === 1 ? '' : 's'} on Vibeify, ${plays(stats.totalStreams)} plays all time.`}
        </T>
      </View>
      {cities.length > 0 ? (
        <>
          <T size={12} weight="700" color={V.muted} style={styles.aboutCaps}>
            WHERE PEOPLE LISTEN
          </T>
          {cities.map((c) => (
            <StatLine key={c.city} label={c.city} value={`${playsShort(c.listeners)} listeners`} />
          ))}
        </>
      ) : null}
      {mentions.length > 0 ? (
        <>
          <T size={12} weight="700" color={V.muted} style={styles.aboutCaps}>
            TALKED ABOUT ON
          </T>
          {mentions.map(({ show, episode }) => (
            <Pressable key={episode.id} onPress={() => acts.openEpisode(show.id, episode)} style={styles.plainRow} accessibilityRole="button">
              <Cover title={show.name} seed={show.id} size={44} />
              <View style={styles.flex}>
                <T size={14} weight="500" color={V.text} numberOfLines={2}>
                  {episode.title}
                </T>
                <T size={12} color={V.muted} numberOfLines={1}>
                  {show.name}
                </T>
              </View>
            </Pressable>
          ))}
        </>
      ) : null}
    </>
  );
}

// ── Vibeify for Artists ────────────────────────────────────────────────────

const TREND_WORD: Record<SongStat['trend'], { label: string; color: string }> = {
  new: { label: 'Just out', color: V.accent },
  climbing: { label: 'Climbing', color: V.up },
  peak: { label: 'Holding', color: V.sub },
  sliding: { label: 'Sliding', color: V.down },
  catalog: { label: 'Catalog', color: V.muted },
  quiet: { label: 'Quiet', color: V.muted },
};

/**
 * The growth screen. Every number here is the simulation's own: the monthly
 * log the week engine banks, the fan count, the release curve. The decline is
 * reported as plainly as the growth.
 */
export function ForArtists({ stats, onBack }: { stats: ArtistStats; onBack: () => void }) {
  const discography = useMusicStore((s) => s.discography);
  const log = useMusicStore((s) => s.streamWeeks);
  const week = useGameStore((s) => s.week);
  const player = usePlayerStore((s) => s.player);
  const [tab, setTab] = useState<'listeners' | 'streams'>('listeners');

  const rows = useMemo(() => songStats(discography, log, week), [discography, log, week]);
  const series = stats.series;
  const values = tab === 'listeners' ? stats.listenerSeries : series.map((p) => p.streams);
  const labels = series.map((p, i) => (i === 0 || i === series.length - 1 || i % 3 === 0 ? shortDate(p.week) : ''));
  const headline = tab === 'listeners' ? stats.listeners : stats.streams;
  const delta = tab === 'listeners' ? stats.listenersChange : stats.streamsChange;
  const before = tab === 'listeners' ? stats.listenersBefore : stats.streamsBefore;

  const climbing = rows.filter((r) => r.trend === 'climbing').length;
  const sliding = rows.filter((r) => r.trend === 'sliding').length;
  const pushed = [...rows].sort((a, b) => b.playlistPush - a.playlistPush)[0] ?? null;

  return (
    <View style={styles.fill}>
      <PageHeader title="Vibeify for Artists" onBack={onBack} color={V.text} background={V.bg} chevron />
      <ScrollView contentContainerStyle={SUB}>
        <View style={styles.statTabs}>
          <Chip label="Listeners" on={tab === 'listeners'} onPress={() => setTab('listeners')} />
          <Chip label="Streams" on={tab === 'streams'} onPress={() => setTab('streams')} />
        </View>

        <View style={styles.panel}>
          <BigStat
            label={tab === 'listeners' ? 'Monthly listeners' : 'Streams this month'}
            value={plays(headline)}
            delta={delta}
            hint={
              before === null
                ? 'Your first month on Vibeify — nothing to compare it with yet.'
                : `${plays(before)} last month.`
            }
          />
          {values.length > 1 ? (
            <View style={styles.chart}>
              <Bars values={values} labels={labels} />
            </View>
          ) : (
            <T size={13} color={V.muted} style={styles.chartNote}>
              The graph fills in as the months pass.
            </T>
          )}
        </View>

        <View style={styles.statRow}>
          <View style={styles.flex}>
            <BigStat label="Followers" value={playsShort(stats.followers)} />
          </View>
          <View style={styles.flex}>
            <BigStat label="All-time plays" value={playsShort(stats.totalStreams)} />
          </View>
        </View>

        <Head>This month</Head>
        <View style={styles.about}>
          <T size={14} color={V.sub} lh={21}>
            {rows.length === 0
              ? 'Nothing out yet. Release a song and this fills with real numbers.'
              : delta === null
                ? `${rows.length} song${rows.length === 1 ? '' : 's'} out. Next month you can see which way they moved.`
                : `${climbing} climbing, ${sliding} sliding${pushed && pushed.playlistPush > 45 ? `. Vibeify's playlists are pushing "${pushed.track.title}" hardest.` : '.'}`}
          </T>
        </View>

        {rows.length > 0 ? (
          <>
            <Head>Your songs</Head>
            {rows.map((r) => (
              <View key={r.track.id} style={styles.songStat}>
                <Cover title={r.track.title} size={44} seed={`mine:${r.track.id}`} coverArtId={null} />
                <View style={styles.flex}>
                  <T size={14.5} weight="600" color={V.text} numberOfLines={1}>
                    {r.track.title}
                  </T>
                  <View style={styles.songStatSub}>
                    <T size={12} weight="700" color={TREND_WORD[r.trend].color}>
                      {TREND_WORD[r.trend].label}
                    </T>
                    <T size={12} color={V.muted}>
                      {`· ${playsShort(r.saves)} saves`}
                    </T>
                    {r.track.peakChartPosition ? (
                      <T size={12} color={V.muted}>{`· peak #${r.track.peakChartPosition}`}</T>
                    ) : null}
                  </View>
                </View>
                <View style={styles.songStatRight}>
                  <T size={14} weight="700" color={V.text}>
                    {playsShort(r.streams)}
                  </T>
                  <Delta value={r.change} size={11.5} />
                </View>
              </View>
            ))}
          </>
        ) : null}

        {player && stats.listeners > 0 ? (
          <>
            <Head>Where they listen</Head>
            {topCities(player.city, stats.listeners, hashOf(player.id)).map((c) => (
              <StatLine key={c.city} label={c.city} value={`${playsShort(c.listeners)} listeners`} />
            ))}
          </>
        ) : null}

        <T size={11.5} color={V.muted} style={styles.footnote} lh={16}>
          Numbers cover the month just played. Saves are an estimate from how many people kept each song.
        </T>
      </ScrollView>
    </View>
  );
}

// ── A playlist ─────────────────────────────────────────────────────────────

export function PlaylistPage({ playlist, acts, onBack }: { playlist: VibeifyPlaylist; acts: Acts; onBack: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const art = Math.round(width * 0.46);
  const counted = playlist.kind === 'chart';
  const total = playlist.songs.reduce((s, x) => s + x.durationSec, 0);

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={SUB}>
        <LinearGradient colors={[playlist.colors[1], V.bg]} style={styles.plHead}>
          <Pressable onPress={onBack} hitSlop={14} style={[styles.plBack, { top: insets.top + 6 }]} accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
          </Pressable>
          <View style={{ paddingTop: insets.top + 46, alignItems: 'center' }}>
            <Cover title={playlist.title} seed={playlist.id} colors={playlist.colors} size={art} radius={4} />
          </View>
          <T size={26} weight="900" color={V.text} style={styles.plTitle} numberOfLines={2}>
            {playlist.title}
          </T>
          <T size={13.5} color={V.sub} style={styles.plBlurb} lh={19}>
            {playlist.blurb}
          </T>
          <T size={12} color={V.muted} style={styles.plMeta}>
            {`Vibeify · ${playlist.songs.length} song${playlist.songs.length === 1 ? '' : 's'} · ${Math.round(total / 60)} min`}
          </T>
        </LinearGradient>

        <View style={styles.plActions}>
          <Pressable onPress={() => acts.like(playlist.id)} hitSlop={8} accessibilityLabel="Save playlist" style={styles.iconBtn}>
            <Ionicons name={acts.liked.has(playlist.id) ? 'heart' : 'heart-outline'} size={25} color={acts.liked.has(playlist.id) ? V.accent : V.muted} />
          </Pressable>
          <Ionicons name="arrow-down-circle-outline" size={25} color={V.muted} />
          <View style={styles.flex} />
          {playlist.songs.length > 0 ? (
            <PlayFab
              playing={acts.playing && playlist.songs.some((s) => s.id === acts.currentId)}
              onPress={() => acts.play(playlist.songs[0], playlist.songs)}
            />
          ) : null}
        </View>

        {playlist.songs.length === 0 ? (
          <Empty
            title={playlist.kind === 'liked' ? 'No liked songs yet' : 'Nothing in here yet'}
            body={playlist.kind === 'liked' ? 'Tap the heart next to a song and it lands here.' : 'Come back after the next month.'}
          />
        ) : (
          playlist.songs.map((s, i) => (
            <SongRow
              key={`${s.id}-${i}`}
              song={s}
              index={counted ? i + 1 : undefined}
              active={acts.currentId === s.id}
              liked={acts.liked.has(s.id)}
              onPress={() => acts.play(s, playlist.songs)}
              onLike={() => acts.like(s.id)}
              right={
                s.mine ? (
                  <T size={11} weight="700" color={V.accent}>
                    YOU
                  </T>
                ) : undefined
              }
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

// ── Podcasts ───────────────────────────────────────────────────────────────

export function ShowPage({ show, acts, onBack }: { show: VibeifyShow; acts: Acts; onBack: () => void }) {
  const { width } = useWindowDimensions();
  const week = useGameStore((s) => s.week);
  const art = Math.round(width * 0.4);
  return (
    <View style={styles.fill}>
      <PageHeader title={show.name} onBack={onBack} color={V.text} background={V.bg} chevron />
      <ScrollView contentContainerStyle={SUB}>
        <View style={styles.showHead}>
          <Cover title={show.name} seed={show.id} size={art} radius={6} />
          <View style={styles.flex}>
            <T size={19} weight="800" color={V.text} numberOfLines={3}>
              {show.name}
            </T>
            <T size={13} color={V.muted} lh={18}>
              {show.blurb}
            </T>
            <Pressable onPress={() => acts.follow(show.id)} style={[styles.follow, acts.followed.has(show.id) && styles.following]} accessibilityRole="button">
              <T size={13} weight="700" color={V.text}>
                {acts.followed.has(show.id) ? 'Following' : 'Follow'}
              </T>
            </Pressable>
          </View>
        </View>
        <Head>All episodes</Head>
        {show.episodes.map((e) => (
          <Pressable key={e.id} onPress={() => acts.openEpisode(show.id, e)} style={styles.episode} accessibilityRole="button">
            <T size={15} weight="600" color={V.text} numberOfLines={2} lh={20}>
              {e.title}
            </T>
            <T size={12.5} color={V.muted} numberOfLines={2} lh={17}>
              {notesOf(e.post)[0]}
            </T>
            <T size={11.5} color={V.muted}>
              {`${shortDate(Math.min(e.post.week, week))} · ${e.minutes} min`}
            </T>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

export function EpisodePage({ show, episode, onBack }: { show: VibeifyShow; episode: VibeifyEpisode; onBack: () => void }) {
  const week = useGameStore((s) => s.week);
  const notes = notesOf(episode.post);
  const link = episode.post.world?.url ?? null;
  return (
    <View style={styles.fill}>
      <PageHeader title={show.name} onBack={onBack} color={V.text} background={V.bg} chevron />
      <ScrollView contentContainerStyle={SUB}>
        <View style={styles.epHead}>
          <Cover title={show.name} seed={show.id} size={88} radius={6} />
          <View style={styles.flex}>
            <T size={18} weight="800" color={V.text} lh={24}>
              {episode.title}
            </T>
            <T size={12.5} color={V.muted}>
              {`${show.name} · ${shortDate(Math.min(episode.post.week, week))} · ${episode.minutes} min`}
            </T>
          </View>
        </View>
        <T size={12} weight="700" color={V.muted} style={styles.aboutCaps}>
          EPISODE NOTES
        </T>
        <View style={styles.notes}>
          {notes.map((p, i) => (
            <T key={i} size={15} color={V.sub} lh={23}>
              {p}
            </T>
          ))}
        </View>
        {link ? (
          <Pressable onPress={() => void openLink(link)} style={styles.sourceBtn} accessibilityRole="button">
            <Ionicons name="open-outline" size={17} color={V.accent} />
            <T size={13.5} weight="700" color={V.accent}>
              Read the original story
            </T>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: V.bg },
  flex: { flex: 1 },
  searchTop: { paddingHorizontal: 16, paddingBottom: 12, gap: 12, backgroundColor: V.bg },
  searchHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  libTop: { paddingBottom: 12, gap: 12, backgroundColor: V.bg },
  libHead: { paddingHorizontal: 16 },
  chips: { paddingHorizontal: 16, gap: 9 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, borderRadius: 5, paddingHorizontal: 12, backgroundColor: '#FFFFFF' },
  input: { flex: 1, fontSize: 15.5, color: V.bg, padding: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16 },
  browse: { height: 94, borderRadius: 7, overflow: 'hidden', padding: 11, justifyContent: 'flex-start' },
  plainRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  likedArt: { width: 48, height: 48, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  libPlay: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 12 },
  shelfRow: { paddingHorizontal: 16, gap: 14 },
  heroFallback: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  heroBack: { position: 'absolute', left: 10 },
  heroName: { position: 'absolute', left: 16, right: 16, bottom: 14 },
  artistBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 4 },
  artistActions: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  follow: { paddingHorizontal: 15, height: 31, borderRadius: 16, borderWidth: 1, borderColor: V.sub, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  following: { borderColor: V.accent, backgroundColor: 'rgba(160,139,255,0.16)' },
  iconBtn: { alignItems: 'center', justifyContent: 'center' },
  forArtists: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 13,
    borderRadius: 8,
    backgroundColor: V.raise,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: V.line,
  },
  about: { paddingHorizontal: 16, paddingTop: 2 },
  aboutCaps: { paddingHorizontal: 16, marginTop: 18, marginBottom: 4, letterSpacing: 0.7 },
  statTabs: { flexDirection: 'row', gap: 9, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 10 },
  panel: { marginHorizontal: 16, padding: 14, borderRadius: 10, backgroundColor: V.raise, borderWidth: StyleSheet.hairlineWidth, borderColor: V.line },
  chart: { marginTop: 14 },
  chartNote: { marginTop: 10 },
  statRow: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, paddingTop: 10 },
  songStat: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  songStatSub: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  songStatRight: { alignItems: 'flex-end', gap: 1 },
  footnote: { paddingHorizontal: 16, marginTop: 22 },
  plHead: { paddingBottom: 14 },
  plBack: { position: 'absolute', left: 10, zIndex: 2 },
  plTitle: { paddingHorizontal: 16, marginTop: 18 },
  plBlurb: { paddingHorizontal: 16, marginTop: 6 },
  plMeta: { paddingHorizontal: 16, marginTop: 8 },
  plActions: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 16, paddingVertical: 10 },
  showHead: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, paddingTop: 8 },
  episode: { paddingHorizontal: 16, paddingVertical: 12, gap: 5, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: V.line },
  epHead: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, paddingTop: 10 },
  notes: { paddingHorizontal: 16, gap: 14 },
  sourceBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 22 },
});
