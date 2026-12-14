import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PhoneNotification } from '../../../../types/notifications';
import type { VibeifySong } from '../../../../systems/vibeify/catalog';
import type { VibeifyEpisode } from '../../../../systems/vibeify/shows';
import {
  artistCatalog,
  chartSongs,
  likedPlaylist,
  myCatalog,
  playlistsFor,
  worldArtists,
} from '../../../../systems/vibeify/catalog';
import { artistStats } from '../../../../systems/vibeify/stats';
import { latestEpisodes, showsFrom } from '../../../../systems/vibeify/shows';
import { useMusicStore } from '../../../../store/musicStore';
import { usePlayerStore } from '../../../../store/playerStore';
import { useGameStore } from '../../../../store/gameStore';
import { useCalendarStore } from '../../../../store/calendarStore';
import { findPost } from '../../../../systems/social/postLookup';
import { T } from '../../T';
import { ExitButton, PhoneApp } from '../../PhoneApp';
import { AppNav, type NavTab } from '../../AppNav';
import { PageLayer } from '../../Page';
import { useNotificationTarget, usePages, usePlatformFeed, useToggleSet, type AppProps } from '../../hooks';
import {
  ArtistPage,
  EpisodePage,
  ForArtists,
  Library,
  PlaylistPage,
  Search,
  ShowPage,
  type Acts,
} from './screens';
import {
  Cover,
  Delta,
  Empty,
  PlayFab,
  QuickTile,
  Shelf,
  Tile,
  V,
  clock,
  playsShort,
} from './parts';
import { useVibeifyPlayer } from './player';

/**
 * VIBEIFY.
 *
 * The music app on the artist's phone: Home, Search and Your Library, every
 * song the world is playing, and — the reason it exists — the artist's own
 * page, where their monthly listeners and every song's plays go up and down
 * with the simulation, month after month.
 *
 * It replaced the news app on this platform slot. The news itself did not go
 * anywhere: a streaming app keeps talk in shows, so every write-up the game
 * publishes here is an episode (systems/vibeify/shows.ts).
 */

type Tab = 'home' | 'search' | 'library';

type Page =
  | { kind: 'artist'; id: string }
  | { kind: 'playlist'; id: string }
  | { kind: 'show'; id: string }
  | { kind: 'episode'; showId: string; episode: VibeifyEpisode }
  | { kind: 'stats' };

export function VibeifyApp({ origin, notifId, tab: openTab }: AppProps) {
  const pages = usePages<Page>();
  const [tab, setTab] = useState<Tab>(openTab === 'search' ? 'search' : openTab === 'library' ? 'library' : 'home');
  const [opened, setOpened] = useState<ReadonlySet<Tab>>(() => new Set<Tab>([openTab === 'search' ? 'search' : openTab === 'library' ? 'library' : 'home']));
  const [nowPlaying, setNowPlaying] = useState(false);
  const liked = useToggleSet();
  const followed = useToggleSet();
  const player = useVibeifyPlayer();

  const me = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const discography = useMusicStore((s) => s.discography);
  const log = useMusicStore((s) => s.streamWeeks);
  const chartHistory = useMusicStore((s) => s.chartHistory);
  const chartBoard = useCalendarStore((s) => s.chart);
  const totalStreams = useMusicStore((s) => s.totalStreams);
  const { data: newsPosts } = usePlatformFeed('vibestream');

  // The catalog helpers read the stores themselves; the values in the
  // dependency arrays are the things that make the answer change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mine = useMemo(() => myCatalog(), [discography]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const world = useMemo(() => chartSongs(), [chartBoard, week]);
  const playlists = useMemo(() => playlistsFor(mine, world), [mine, world]);
  const artists = useMemo(() => worldArtists(), []);
  const shows = useMemo(() => showsFrom(newsPosts), [newsPosts]);
  const everySong = useMemo(() => [...mine, ...world], [mine, world]);
  const likedList = useMemo(() => likedPlaylist(liked.set, everySong), [liked.set, everySong]);

  const stats = useMemo(
    () =>
      me
        ? artistStats({
            discography,
            log,
            chartHistory,
            week,
            fans: me.stats.fans,
            fanLoyalty: me.stats.fanLoyalty,
            totalStreams,
          })
        : null,
    [me, discography, log, chartHistory, week, totalStreams]
  );

  const go = useCallback(
    (t: Tab) => {
      setTab(t);
      setOpened((o) => (o.has(t) ? o : new Set(o).add(t)));
      pages.home();
    },
    [pages]
  );

  // A Vibeify ping opens what it was about: an episode, or the artist's own
  // numbers when it was about their music.
  useNotificationTarget('vibestream', notifId, (n: PhoneNotification) => {
    const t = n.target;
    if (t.kind === 'tab') {
      if (t.tab === 'stats') {
        pages.home();
        pages.push({ kind: 'stats' });
        return;
      }
      if (t.tab === 'artist') {
        pages.home();
        pages.push({ kind: 'artist', id: 'player' });
        return;
      }
      go('home');
      return;
    }
    if (t.kind === 'post' || t.kind === 'comments') {
      const post = findPost(t.postId) ?? n.post;
      if (!post) return;
      const show = showsFrom([post, ...newsPosts]).find((s) => s.id === post.account.id);
      const episode = show?.episodes.find((e) => e.id === post.id);
      if (show && episode) {
        pages.home();
        pages.push({ kind: 'episode', showId: show.id, episode });
      }
    }
  });

  const acts: Acts = {
    play: (song, queue) => {
      player.play(song, queue);
      setNowPlaying(true);
    },
    currentId: player.current?.id ?? null,
    playing: player.playing,
    liked: liked.set,
    like: liked.toggle,
    followed: followed.set,
    follow: followed.toggle,
    openArtist: (id) => pages.push({ kind: 'artist', id }),
    openPlaylist: (id) => pages.push({ kind: 'playlist', id }),
    openShow: (id) => pages.push({ kind: 'show', id }),
    openEpisode: (showId, episode) => pages.push({ kind: 'episode', showId, episode }),
    openStats: () => pages.push({ kind: 'stats' }),
    shufflePlay: (songs) => {
      if (songs.length === 0) return;
      player.setShuffle(true);
      player.play(songs[Math.floor(Math.random() * songs.length)], songs);
      setNowPlaying(true);
    },
  };

  const tabs: NavTab<Tab>[] = [
    { key: 'home', icon: 'home', label: 'Home' },
    { key: 'search', icon: 'search', label: 'Search' },
    { key: 'library', icon: 'library', label: 'Your Library' },
  ];

  const back = useCallback(() => {
    if (nowPlaying) {
      setNowPlaying(false);
      return true;
    }
    return pages.back();
  }, [nowPlaying, pages]);

  const playlistById = (id: string) => (id === 'pl-liked' ? likedList : playlists.find((p) => p.id === id) ?? likedList);
  const showOf = (id: string) => shows.find((s) => s.id === id) ?? null;

  return (
    <PhoneApp origin={origin} background={V.bg} statusBar="light" baseColor={V.nav} indicatorColor="#FFFFFF" onBack={back}>
      <View style={styles.fill}>
        {opened.has('home') ? (
          <View style={[styles.fill, tab !== 'home' && styles.hidden]}>
            <Home
              mine={mine}
              world={world}
              playlists={playlists}
              liked={likedList}
              artists={artists}
              shows={shows}
              stats={stats}
              acts={acts}
            />
          </View>
        ) : null}
        {opened.has('search') ? (
          <View style={[styles.fill, tab !== 'search' && styles.hidden]}>
            <Search songs={everySong} artists={artists} playlists={playlists} shows={shows} acts={acts} />
          </View>
        ) : null}
        {opened.has('library') ? (
          <View style={[styles.fill, tab !== 'library' && styles.hidden]}>
            <Library playlists={playlists} liked={likedList} artists={artists} shows={shows} mine={mine} acts={acts} />
          </View>
        ) : null}

        {pages.stack.map((page, i) => (
          <PageLayer key={i} background={V.bg}>
            {page.kind === 'artist' ? (
              <ArtistPage
                artistId={page.id}
                stats={page.id === 'player' ? stats : null}
                songs={page.id === 'player' ? mine : artistCatalog(page.id, world)}
                shows={shows}
                acts={acts}
                onBack={pages.back}
              />
            ) : page.kind === 'playlist' ? (
              <PlaylistPage playlist={playlistById(page.id)} acts={acts} onBack={pages.back} />
            ) : page.kind === 'show' ? (
              showOf(page.id) ? <ShowPage show={showOf(page.id)!} acts={acts} onBack={pages.back} /> : null
            ) : page.kind === 'episode' ? (
              showOf(page.showId) ? (
                <EpisodePage show={showOf(page.showId)!} episode={page.episode} onBack={pages.back} />
              ) : null
            ) : stats ? (
              <ForArtists stats={stats} onBack={pages.back} />
            ) : null}
          </PageLayer>
        ))}

        {player.current && !nowPlaying ? (
          <MiniPlayer player={player} onOpen={() => setNowPlaying(true)} />
        ) : null}
        {player.current && nowPlaying ? (
          <NowPlaying
            player={player}
            liked={liked.set.has(player.current.id)}
            onLike={() => player.current && liked.toggle(player.current.id)}
            onArtist={(id) => {
              setNowPlaying(false);
              pages.push({ kind: 'artist', id });
            }}
            onClose={() => setNowPlaying(false)}
          />
        ) : null}
      </View>
      {/* The full player covers the app, the way it does on a real one. */}
      {nowPlaying ? null : (
        <AppNav
          tabs={tabs}
          value={tab}
          onChange={go}
          background={V.nav}
          active={V.text}
          inactive={V.muted}
          variant="labeled"
          iconSize={23}
        />
      )}
    </PhoneApp>
  );
}

// ── Home ───────────────────────────────────────────────────────────────────

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function Home({
  mine,
  world,
  playlists,
  liked,
  artists,
  shows,
  stats,
  acts,
}: {
  mine: readonly VibeifySong[];
  world: readonly VibeifySong[];
  playlists: ReturnType<typeof playlistsFor>;
  liked: ReturnType<typeof likedPlaylist>;
  artists: ReturnType<typeof worldArtists>;
  shows: ReturnType<typeof showsFrom>;
  stats: ReturnType<typeof artistStats> | null;
  acts: Acts;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const name = usePlayerStore((s) => s.player?.artistName ?? 'You');
  const quickWidth = (width - 16 * 2 - 10) / 2;
  const episodes = useMemo(() => latestEpisodes(shows, 8), [shows]);
  const mixes = playlists.filter((p) => p.kind === 'mix');
  const charts = playlists.filter((p) => p.kind === 'chart');
  const genres = playlists.filter((p) => p.kind === 'genre' || p.kind === 'mood');

  const quick = [
    ...(mine.length > 0 ? [{ id: 'pl-mine', title: 'This Is You' }] : []),
    { id: 'pl-liked', title: 'Liked Songs' },
    { id: 'pl-top50', title: 'Top 50: The World' },
    { id: 'pl-fresh', title: 'Fresh Drop' },
    { id: 'pl-mix-1', title: 'Daily Vibe 1' },
    { id: 'pl-weekly', title: 'Your Monthly Find' },
  ].slice(0, 6);

  return (
    <ScrollView contentContainerStyle={styles.homePad}>
      <LinearGradient colors={['rgba(107,76,200,0.5)', V.bg]} style={[styles.homeTop, { paddingTop: insets.top + 10 }]}>
        <View style={styles.homeHead}>
          <ExitButton color={V.text} size={26} />
          <T size={23} weight="800" color={V.text} style={styles.flex} numberOfLines={1}>
            {greeting()}
          </T>
          <Pressable onPress={() => acts.openArtist('player')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Your artist page">
            <Cover title={name} seed="player" size={30} round />
          </Pressable>
        </View>
        <View style={styles.quickGrid}>
          {quick.map((q) => {
            const pl = q.id === 'pl-liked' ? liked : playlists.find((p) => p.id === q.id);
            return (
              <QuickTile
                key={q.id}
                title={q.title}
                seed={q.id}
                colors={pl?.colors}
                width={quickWidth}
                onPress={() => acts.openPlaylist(q.id)}
              />
            );
          })}
        </View>
      </LinearGradient>

      {stats ? (
        <Pressable onPress={acts.openStats} style={styles.pulse} accessibilityRole="button">
          <View style={styles.flex}>
            <T size={12} weight="700" color={V.muted} style={styles.caps}>
              YOUR MONTH ON VIBEIFY
            </T>
            <View style={styles.pulseRow}>
              <T size={24} weight="800" color={V.text}>
                {playsShort(stats.listeners)}
              </T>
              <T size={13} color={V.sub}>
                monthly listeners
              </T>
              <Delta value={stats.listenersChange} />
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={V.muted} />
        </Pressable>
      ) : null}

      {mine.length > 0 ? (
        <Shelf title="Your music" action="See all" onAction={() => acts.openArtist('player')}>
          {mine.slice(0, 10).map((s) => (
            <Tile
              key={s.id}
              title={s.title}
              sub={`${playsShort(s.plays)} plays`}
              coverArtId={s.coverArtId}
              seed={s.id}
              onPress={() => acts.play(s, mine)}
            />
          ))}
        </Shelf>
      ) : (
        <Empty
          title="Nothing of yours on Vibeify yet"
          body="Release a song in the Studio. It lands here the same month, and the numbers start moving."
        />
      )}

      {world.length > 0 ? (
        <Shelf title="Charts" action="Top 50" onAction={() => acts.openPlaylist('pl-top50')}>
          {charts.map((p) => (
            <Tile key={p.id} title={p.title} sub={p.blurb} seed={p.id} colors={p.colors} onPress={() => acts.openPlaylist(p.id)} />
          ))}
        </Shelf>
      ) : null}

      <Shelf title="Made for you">
        {mixes.map((p) => (
          <Tile key={p.id} title={p.title} sub={p.blurb} seed={p.id} colors={p.colors} onPress={() => acts.openPlaylist(p.id)} />
        ))}
      </Shelf>

      {world.length > 0 ? (
        <Shelf title="Playing everywhere" action="Top 50" onAction={() => acts.openPlaylist('pl-top50')}>
          {world.slice(0, 10).map((s) => (
            <Tile key={s.id} title={s.title} sub={s.artist} seed={s.id} onPress={() => acts.play(s, world)} />
          ))}
        </Shelf>
      ) : null}

      <Shelf title="Browse">
        {genres.map((p) => (
          <Tile key={p.id} title={p.title} sub={p.blurb} seed={p.id} colors={p.colors} onPress={() => acts.openPlaylist(p.id)} />
        ))}
      </Shelf>

      {episodes.length > 0 ? (
        <Shelf title="Music news, in your ears">
          {episodes.map(({ show, episode }) => (
            <Tile
              key={episode.id}
              title={episode.title}
              sub={`${show.name} · ${episode.minutes} min`}
              seed={show.id}
              onPress={() => acts.openEpisode(show.id, episode)}
            />
          ))}
        </Shelf>
      ) : null}

      <Shelf title="Artists you should know">
        {artists.slice(0, 10).map((a) => (
          <Tile
            key={a.id}
            title={a.name}
            sub={`${playsShort(a.listeners)} listeners`}
            seed={a.id}
            size={126}
            round
            onPress={() => acts.openArtist(a.id)}
          />
        ))}
      </Shelf>
    </ScrollView>
  );
}

// ── The player ─────────────────────────────────────────────────────────────

function MiniPlayer({ player, onOpen }: { player: ReturnType<typeof useVibeifyPlayer>; onOpen: () => void }) {
  const song = player.current;
  if (!song) return null;
  const progress = player.durationSec > 0 ? Math.min(1, player.positionSec / player.durationSec) : 0;
  return (
    <Pressable onPress={onOpen} style={styles.mini} accessibilityRole="button" accessibilityLabel={`Now playing ${song.title}`}>
      <View style={styles.miniRow}>
        <Cover title={song.title} coverArtId={song.coverArtId} seed={song.id} size={40} />
        <View style={styles.flex}>
          <T size={13.5} weight="600" color={V.text} numberOfLines={1}>
            {song.title}
          </T>
          <T size={11.5} color={V.muted} numberOfLines={1}>
            {song.artist}
          </T>
        </View>
        <Pressable onPress={player.toggle} hitSlop={12} accessibilityLabel={player.playing ? 'Pause' : 'Play'}>
          <Ionicons name={player.playing ? 'pause' : 'play'} size={26} color={V.text} />
        </Pressable>
        <Pressable onPress={player.next} hitSlop={12} accessibilityLabel="Next" disabled={!player.hasQueue}>
          <Ionicons name="play-skip-forward" size={22} color={player.hasQueue ? V.text : V.muted} />
        </Pressable>
      </View>
      <View style={styles.miniTrack}>
        <View style={[styles.miniFill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>
    </Pressable>
  );
}

function NowPlaying({
  player,
  liked,
  onLike,
  onArtist,
  onClose,
}: {
  player: ReturnType<typeof useVibeifyPlayer>;
  liked: boolean;
  onLike: () => void;
  onArtist: (id: string) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const song = player.current;
  if (!song) return null;
  const art = Math.round(Math.min(width - 48, 340));
  const progress = player.durationSec > 0 ? Math.min(1, player.positionSec / player.durationSec) : 0;

  return (
    <View style={[StyleSheet.absoluteFill, styles.now]}>
      <LinearGradient colors={['#2B1F55', V.bg]} style={StyleSheet.absoluteFill} />
      <View style={[styles.nowTop, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={onClose} hitSlop={14} accessibilityLabel="Close player">
          <Ionicons name="chevron-down" size={27} color={V.text} />
        </Pressable>
        <T size={11.5} weight="700" color={V.sub} center style={styles.flex} numberOfLines={1}>
          {song.mine ? 'FROM YOUR CATALOG' : 'PLAYING FROM VIBEIFY'}
        </T>
        <Ionicons name="ellipsis-vertical" size={20} color={V.text} />
      </View>

      <View style={styles.nowArt}>
        <Cover title={song.title} coverArtId={song.coverArtId} seed={song.id} size={art} radius={6} />
      </View>

      <View style={styles.nowMeta}>
        <View style={styles.flex}>
          <T size={23} weight="800" color={V.text} numberOfLines={2} lh={29}>
            {song.title}
          </T>
          <Pressable
            onPress={() => song.artistId && onArtist(song.artistId)}
            disabled={!song.artistId}
            hitSlop={6}
            accessibilityRole="button"
          >
            <T size={15} color={V.sub} numberOfLines={1}>
              {song.artist}
            </T>
          </Pressable>
        </View>
        <Pressable onPress={onLike} hitSlop={12} accessibilityLabel={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={27} color={liked ? V.accent : V.text} />
        </Pressable>
      </View>

      <View style={styles.nowTrack}>
        <View style={[styles.nowFill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>
      <View style={styles.nowTimes}>
        <T size={11} color={V.muted}>
          {clock(player.positionSec)}
        </T>
        <T size={11} color={V.muted}>
          {clock(player.durationSec)}
        </T>
      </View>

      <View style={styles.nowControls}>
        <Pressable onPress={() => player.setShuffle(!player.shuffle)} hitSlop={10} accessibilityLabel="Shuffle">
          <Ionicons name="shuffle" size={23} color={player.shuffle ? V.accent : V.sub} />
        </Pressable>
        <Pressable onPress={player.previous} hitSlop={10} accessibilityLabel="Previous" disabled={!player.hasQueue}>
          <Ionicons name="play-skip-back" size={30} color={player.hasQueue ? V.text : V.muted} />
        </Pressable>
        <PlayFab playing={player.playing} onPress={player.toggle} size={66} />
        <Pressable onPress={player.next} hitSlop={10} accessibilityLabel="Next" disabled={!player.hasQueue}>
          <Ionicons name="play-skip-forward" size={30} color={player.hasQueue ? V.text : V.muted} />
        </Pressable>
        <Pressable onPress={() => player.setRepeat(!player.repeat)} hitSlop={10} accessibilityLabel="Repeat">
          <Ionicons name="repeat" size={23} color={player.repeat ? V.accent : V.sub} />
        </Pressable>
      </View>

      {!song.mine ? (
        <T size={11.5} color={V.muted} center style={styles.nowNote} lh={16}>
          Other artists&apos; songs play an instrumental stand-in — nobody recorded those in this game.
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  hidden: { display: 'none' },
  homePad: { paddingBottom: 110 },
  homeTop: { paddingHorizontal: 16, paddingBottom: 18, gap: 16 },
  homeHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  caps: { letterSpacing: 0.7 },
  pulse: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 18,
    padding: 13,
    borderRadius: 10,
    backgroundColor: V.raise,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: V.line,
  },
  pulseRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 3, flexWrap: 'wrap' },
  mini: { position: 'absolute', left: 8, right: 8, bottom: 8, borderRadius: 7, backgroundColor: V.raise2, overflow: 'hidden' },
  miniRow: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 8 },
  miniTrack: { height: 2.5, backgroundColor: 'rgba(255,255,255,0.14)' },
  miniFill: { height: 2.5, backgroundColor: '#FFFFFF' },
  now: { backgroundColor: V.bg },
  nowTop: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  nowArt: { alignItems: 'center', marginTop: 22 },
  nowMeta: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, paddingHorizontal: 24, marginTop: 30 },
  nowTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginHorizontal: 24, marginTop: 26, overflow: 'hidden' },
  nowFill: { height: 4, backgroundColor: '#FFFFFF' },
  nowTimes: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, marginTop: 6 },
  nowControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 26, marginTop: 20 },
  nowNote: { paddingHorizontal: 34, marginTop: 24 },
});
