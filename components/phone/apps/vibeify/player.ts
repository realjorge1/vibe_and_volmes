import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { File } from 'expo-file-system';
import { SimplePlayer } from '../../../../audio/playback/audioPlayer';
import { LayeredPlayer } from '../../../../audio/playback/layeredPlayback';
import { DEFAULT_MIX } from '../../../../constants/audioConfig';
import { getBeat } from '../../../../data/beats/beatCatalog';
import { useAudioStore } from '../../../../store/audioStore';
import type { ProducedSong } from '../../../../types/audio';
import { standInBeatId, type VibeifySong } from '../../../../systems/vibeify/catalog';

/**
 * VIBEIFY'S PLAYER.
 *
 * A queue with one thing playing at a time, which is all a streaming app is
 * underneath.
 *
 * What comes out of the speaker:
 *
 *  - The artist's OWN released song plays for real, through the same path the
 *    Released Songs screen uses: the printed master when the build could make
 *    one, otherwise its beat and the recorded vocal side by side. This is the
 *    artist's own catalog in their own music app, which is where their voice
 *    belongs (see audio/vocal/master.ts).
 *  - Anyone ELSE's song plays a bundled instrumental, picked from its id so it
 *    is always the same one, and runs for the length the catalog gives it.
 *    Nobody recorded those songs, and no take of the artist's is ever put
 *    under someone else's name — the same rule clips follow
 *    (components/visuals/useClipSound.ts).
 */

function fileExists(uri: string | null | undefined): boolean {
  if (!uri) return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export interface VibeifyPlayer {
  /** What is loaded, playing or paused. */
  current: VibeifySong | null;
  playing: boolean;
  positionSec: number;
  durationSec: number;
  /** True while this is the artist's own recording rather than a stand-in. */
  mine: boolean;
  /** Start a song. `queue` replaces what plays after it. */
  play: (song: VibeifySong, queue?: readonly VibeifySong[]) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  stop: () => void;
  shuffle: boolean;
  setShuffle: (on: boolean) => void;
  repeat: boolean;
  setRepeat: (on: boolean) => void;
  /** True when something after this one is queued. */
  hasQueue: boolean;
}

export function useVibeifyPlayer(): VibeifyPlayer {
  const [current, setCurrent] = useState<VibeifySong | null>(null);
  const [queue, setQueue] = useState<VibeifySong[]>([]);
  const [playing, setPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  /** What the engine reported; 0 until it knows, so the catalog's length shows. */
  const [reported, setReported] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);

  const produced = useAudioStore((s) => s.producedSongs);
  const song: ProducedSong | null = useMemo(
    () => (current?.trackId ? produced.find((s) => s.trackId === current.trackId) ?? null : null),
    [current, produced]
  );
  /** Only the artist's own released songs are their own recording. */
  const mine = !!song;
  const durationSec = reported > 0 ? reported : current?.durationSec ?? 0;

  const engine = useRef<{ pause: () => void; toggle: () => void } | null>(null);
  /** What a finished song does next; kept fresh for the engine's callback. */
  const onEnd = useRef<() => void>(() => {});

  useEffect(() => {
    // `stop` silences everything on its way out; nothing to do with no song.
    if (!current) return;
    let live = true;
    const master = song && fileExists(song.masterUri) ? song.masterUri ?? null : null;

    const status = (s: { playing: boolean; positionSec: number; durationSec: number; didJustFinish?: boolean }) => {
      if (!live) return;
      setPlaying(s.playing);
      setPositionSec(s.positionSec);
      if (s.durationSec > 0) setReported(s.durationSec);
      if (s.didJustFinish) onEnd.current();
    };

    if (master) {
      const p = new SimplePlayer();
      p.load({ uri: master });
      p.setStatusListener(status);
      p.play();
      engine.current = { pause: () => p.pause(), toggle: () => (p.isPlaying ? p.pause() : p.play()) };
      return () => {
        live = false;
        engine.current = null;
        p.release();
      };
    }

    const beatId = song ? song.beatId : standInBeatId(current.id);
    const beat = getBeat(beatId);
    const vocal = song && fileExists(song.recordingUri) ? song.recordingUri ?? null : null;
    const p = new LayeredPlayer(song?.mix ?? DEFAULT_MIX);
    // A stand-in is a looping instrumental with no end of its own, so its
    // position comes off the clock and it stops where the catalog says.
    if (vocal) p.setStatusListener(status);
    p.load((beat?.asset as number | null | undefined) ?? null, vocal);
    p.play();

    let running = true;
    let elapsed = 0;
    let tick: ReturnType<typeof setInterval> | null = null;
    const length = Math.max(1, current.durationSec);
    if (!vocal) {
      tick = setInterval(() => {
        if (!live || !running) return;
        elapsed += 0.5;
        if (elapsed >= length) {
          running = false;
          setPositionSec(length);
          onEnd.current();
          return;
        }
        setPositionSec(elapsed);
      }, 500);
    }

    const silence = () => {
      running = false;
      p.pause();
      if (!vocal) setPlaying(false);
    };
    engine.current = {
      pause: silence,
      toggle: () => {
        if (p.isPlaying) {
          silence();
          return;
        }
        running = true;
        p.play();
        if (!vocal) setPlaying(true);
      },
    };
    return () => {
      live = false;
      running = false;
      if (tick) clearInterval(tick);
      engine.current = null;
      p.release();
    };
  }, [current, song]);

  const step = useCallback(
    (by: number) => {
      setCurrent((now) => {
        if (!now || queue.length === 0) return now;
        const at = queue.findIndex((s) => s.id === now.id);
        if (at < 0) return queue[0] ?? now;
        if (shuffle && by > 0) {
          const pool = queue.filter((s) => s.id !== now.id);
          return pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : { ...now };
        }
        return queue[(at + by + queue.length) % queue.length] ?? now;
      });
      setPositionSec(0);
      setReported(0);
      setPlaying(true);
    },
    [queue, shuffle]
  );

  useEffect(() => {
    onEnd.current = () => {
      if (repeat) {
        setPositionSec(0);
        setReported(0);
        setCurrent((s) => (s ? { ...s } : s));
        return;
      }
      if (queue.length > 1) {
        step(1);
        return;
      }
      setPlaying(false);
      setPositionSec(0);
    };
  }, [repeat, queue.length, step]);

  // No background audio session ships, so leaving the app stops the music.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') engine.current?.pause();
    });
    return () => sub.remove();
  }, []);

  const play = useCallback((pick: VibeifySong, list?: readonly VibeifySong[]) => {
    if (list) setQueue(list.length > 0 ? [...list] : [pick]);
    else setQueue((q) => (q.some((s) => s.id === pick.id) ? q : [pick]));
    setPositionSec(0);
    setReported(0);
    setPlaying(true);
    setCurrent((now) => (now && now.id === pick.id ? { ...now } : pick));
  }, []);

  const stop = useCallback(() => {
    engine.current?.pause();
    setPlaying(false);
    setPositionSec(0);
    setReported(0);
    setCurrent(null);
    setQueue([]);
  }, []);

  return {
    current,
    playing,
    positionSec,
    durationSec,
    mine,
    play,
    toggle: useCallback(() => engine.current?.toggle(), []),
    next: useCallback(() => step(1), [step]),
    previous: useCallback(() => step(-1), [step]),
    stop,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    hasQueue: queue.length > 1,
  };
}
