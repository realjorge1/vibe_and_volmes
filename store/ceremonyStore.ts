import { create } from 'zustand';
import { saveData, loadData } from '../database/gameRepository';

/**
 * The big reveals waiting to be shown, in order: a new fame tier, a
 * certified record, a streaming club, a number one, a big chart day, a new
 * career level, a new era's look. The ceremony host
 * (components/ceremony/CeremonyHost) shows the head of the queue over
 * whatever the player is looking at, one at a time. Persisted, so a reveal
 * earned right before the app closed still happens.
 */

export type CeremonyKind = 'fame' | 'certification' | 'stream-club' | 'number-one' | 'challenge' | 'look' | 'level' | 'chart';

export interface Ceremony {
  id: string;
  kind: CeremonyKind;
  week: number;
  /** Big line, e.g. "Rising Star" or "Platinum". */
  title: string;
  /** What it's about, e.g. the song title. */
  subtitle: string;
  /** One sentence of story. */
  line: string;
  color: string;
  /** Fame tier-ups: the stars before and after. */
  stars?: { from: number; to: number };
  /** Certifications and clubs: the number being celebrated. */
  count?: number;
  /** How to read `count`, e.g. "units" or "streams". */
  countLabel?: string;
  /** Where the number started: a chart day's position last month (it counts from here to `count`). */
  from?: number;
  /** A new era's look: the face, and the era looks before and after (aesthetic ids). */
  look?: { faceKey: string; from: string | null; to: string };
}

interface CeremonyState {
  queue: Ceremony[];
}

interface CeremonyActions {
  enqueue: (c: Ceremony) => void;
  /** The one on screen is done. */
  dismiss: (id: string) => void;
  save: () => void;
  load: () => void;
  reset: () => void;
}

const KEY = 'ceremonies';
/** Never pile up more than this many; the oldest give way. */
const MAX_QUEUE = 6;

export const useCeremonyStore = create<CeremonyState & CeremonyActions>((set, get) => ({
  queue: [],

  enqueue(c) {
    if (get().queue.some((q) => q.id === c.id)) return;
    set({ queue: [...get().queue, c].slice(-MAX_QUEUE) });
    get().save();
  },

  dismiss(id) {
    set({ queue: get().queue.filter((q) => q.id !== id) });
    get().save();
  },

  save() {
    saveData(KEY, { queue: get().queue });
  },

  load() {
    const saved = loadData<Partial<CeremonyState>>(KEY);
    set({ queue: saved?.queue ?? [] });
  },

  reset() {
    set({ queue: [] });
  },
}));
