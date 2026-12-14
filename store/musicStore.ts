import { create } from 'zustand';
import type { Track, ChartEntry, ReleaseResult, StreamWeek } from '../types/music';
import { STREAM_LOG_WEEKS } from '../systems/vibeify/stats';
import { saveData, loadData } from '../database/gameRepository';

interface MusicStoreState {
  discography: Track[];
  chartHistory: ChartEntry[];
  currentWeekStreams: number;
  totalStreams: number;
  lastRelease: ReleaseResult | null;
  /** The last few years of monthly streaming, oldest first. Vibeify's graphs. */
  streamWeeks: StreamWeek[];
}

interface MusicStoreActions {
  addTrack: (track: Track) => void;
  updateTrack: (trackId: string, updates: Partial<Track>) => void;
  addChartEntry: (entry: ChartEntry) => void;
  setCurrentWeekStreams: (n: number) => void;
  /** Write (or overwrite) one month in the streaming log. */
  logStreamWeek: (entry: StreamWeek) => void;
  setLastRelease: (result: ReleaseResult | null) => void;
  getLatestTrack: () => Track | null;
  getActiveReleases: () => Track[];
  hasReleasedTrack: () => boolean;
  save: () => void;
  load: () => void;
  /** Bank plays against the artist's lifetime total, charting or not. */
  addStreams: (n: number) => void;
  reset: () => void;
}

type MusicStore = MusicStoreState & MusicStoreActions;

export const useMusicStore = create<MusicStore>((set, get) => ({
  discography: [],
  chartHistory: [],
  currentWeekStreams: 0,
  totalStreams: 0,
  lastRelease: null,
  streamWeeks: [],

  addTrack(track) {
    set((s) => ({ discography: [track, ...s.discography] }));
  },

  updateTrack(trackId, updates) {
    set((s) => ({
      discography: s.discography.map((t) =>
        t.id === trackId ? { ...t, ...updates } : t
      ),
    }));
  },

  addChartEntry(entry) {
    // Charting is not what makes a play count — `addStreams` owns the
    // lifetime total, so a song that never charts still has its listeners.
    set((s) => ({
      chartHistory: [entry, ...s.chartHistory].slice(0, 500),
      currentWeekStreams: entry.streams,
    }));
  },

  addStreams(n) {
    if (n <= 0) return;
    set((s) => ({ totalStreams: s.totalStreams + n }));
  },

  setCurrentWeekStreams(n) {
    set({ currentWeekStreams: n });
  },

  logStreamWeek(entry) {
    set((s) => {
      const rest = s.streamWeeks.filter((w) => w.week !== entry.week);
      const next = [...rest, entry].sort((a, b) => a.week - b.week);
      return { streamWeeks: next.slice(-STREAM_LOG_WEEKS) };
    });
  },

  setLastRelease(result) {
    set({ lastRelease: result });
  },

  getLatestTrack() {
    return get().discography[0] ?? null;
  },

  getActiveReleases() {
    return get().discography.filter(
      (t) => t.status === 'charting' || t.status === 'fading'
    );
  },

  hasReleasedTrack() {
    return get().discography.length > 0;
  },

  save() {
    const { discography, chartHistory, totalStreams, streamWeeks } = get();
    saveData('music', {
      discography,
      chartHistory: chartHistory.slice(0, 100),
      totalStreams,
      streamWeeks: streamWeeks.slice(-STREAM_LOG_WEEKS),
    });
  },

  load() {
    const saved = loadData<{
      discography: Track[];
      chartHistory: ChartEntry[];
      totalStreams: number;
      streamWeeks?: StreamWeek[];
    }>('music');
    if (saved) {
      set({
        discography: saved.discography ?? [],
        chartHistory: saved.chartHistory ?? [],
        totalStreams: saved.totalStreams ?? 0,
        streamWeeks: saved.streamWeeks ?? [],
      });
    }
  },

  reset() {
    set({ discography: [], chartHistory: [], currentWeekStreams: 0, totalStreams: 0, lastRelease: null, streamWeeks: [] });
  },
}));
