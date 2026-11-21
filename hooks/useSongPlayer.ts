import { useCallback, useEffect, useRef, useState } from 'react';
import { File } from 'expo-file-system';
import { AppState } from 'react-native';
import { SimplePlayer } from '../audio/playback/audioPlayer';
import { LayeredPlayer } from '../audio/playback/layeredPlayback';
import { getBeat } from '../data/beats/beatCatalog';
import type { ProducedSong } from '../types/audio';

export interface SongPlayer {
  playing: boolean;
  positionSec: number;
  durationSec: number;
  toggle: () => void;
  /** True when this is the finished file, not the beat and vocal side by side. */
  mastered: boolean;
}

function fileExists(uri: string | null | undefined): boolean {
  if (!uri) return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

/**
 * Play a released song. The finished file when there is one; otherwise its beat
 * and vocal side by side, which any build can do. Stops when the app goes to the
 * background and lets everything go when the screen closes.
 */
export function useSongPlayer(song: ProducedSong | null): SongPlayer {
  const [playing, setPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(song?.durationSec ?? 0);
  const master = fileExists(song?.masterUri) ? song?.masterUri ?? null : null;
  const pause = useRef<() => void>(() => {});
  const toggleRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!song) return;
    if (master) {
      const p = new SimplePlayer();
      p.load({ uri: master });
      p.setStatusListener((s) => {
        setPlaying(s.playing);
        setPositionSec(s.positionSec);
        if (s.durationSec > 0) setDurationSec(s.durationSec);
        if (s.didJustFinish) {
          setPlaying(false);
          setPositionSec(0);
          void p.seek(0);
        }
      });
      pause.current = () => p.pause();
      toggleRef.current = () => (p.isPlaying ? p.pause() : p.play());
      return () => p.release();
    }
    const beat = getBeat(song.beatId);
    const vocal = fileExists(song.recordingUri) ? song.recordingUri : null;
    const p = new LayeredPlayer(song.mix);
    p.setStatusListener((s) => {
      setPlaying(s.playing);
      setPositionSec(s.positionSec);
      if (s.durationSec > 0) setDurationSec(s.durationSec);
    });
    p.load((beat?.asset as number | null | undefined) ?? null, vocal);
    pause.current = () => p.pause();
    toggleRef.current = () => (p.isPlaying ? p.pause() : p.play());
    return () => p.release();
  }, [song, master]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pause.current();
    });
    return () => sub.remove();
  }, []);

  const toggle = useCallback(() => toggleRef.current(), []);

  return { playing, positionSec, durationSec, toggle, mastered: !!master };
}
