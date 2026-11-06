import { create } from 'zustand';
import { saveData, loadData } from '../database/gameRepository';

/**
 * Career milestones already celebrated, so each is celebrated once: the
 * highest fame tier reached and the catalog streaming clubs joined.
 * (Certifications live on each song: Track.cert.)
 */

interface MilestoneState {
  /** Highest FAME_LEVELS level celebrated; -1 = not known yet (sync quietly). */
  fameLevel: number;
  /** Catalog stream totals (STREAM_CLUBS `at`) already celebrated. */
  clubs: number[];
  /** Songs that have had their number-one moment. */
  numberOnes: string[];
}

interface MilestoneActions {
  setFameLevel: (level: number) => void;
  joinClub: (at: number) => void;
  markNumberOne: (trackId: string) => void;
  save: () => void;
  load: () => void;
  reset: () => void;
}

const KEY = 'milestones';

/** A fresh career has celebrated nothing, from tier zero. */
const FRESH: MilestoneState = { fameLevel: 0, clubs: [], numberOnes: [] };

export const useMilestoneStore = create<MilestoneState & MilestoneActions>((set, get) => ({
  ...FRESH,

  setFameLevel(level) {
    set({ fameLevel: level });
  },

  joinClub(at) {
    if (!get().clubs.includes(at)) set({ clubs: [...get().clubs, at] });
  },

  markNumberOne(trackId) {
    if (!get().numberOnes.includes(trackId)) set({ numberOnes: [...get().numberOnes, trackId].slice(-60) });
  },

  save() {
    const { fameLevel, clubs, numberOnes } = get();
    saveData(KEY, { fameLevel, clubs, numberOnes });
  },

  load() {
    const saved = loadData<Partial<MilestoneState>>(KEY);
    // A career from before milestones: sync to where it already is, quietly.
    set(saved ? { ...FRESH, ...saved } : { fameLevel: -1, clubs: [], numberOnes: [] });
  },

  reset() {
    set({ ...FRESH });
  },
}));
