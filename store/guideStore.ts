import { create } from 'zustand';
import type { RevealId } from '../systems/guide/disclosure';
import { saveData, loadData } from '../database/gameRepository';

/**
 * What this career has grown into (systems/guide/disclosure): each part of
 * the game that has been revealed, with the game week it appeared. Week 0
 * means the career already had it when this was first tracked, so it isn't
 * announced as new. Per save; hints that were closed live on the meta
 * profile instead, so they stay closed in every life.
 */

interface GuideState {
  revealed: Partial<Record<RevealId, number>>;
}

interface GuideActions {
  /** Record parts that are due now. Returns the ones revealed just now. */
  sync: (due: RevealId[], week: number) => RevealId[];
  save: () => void;
  load: () => void;
  reset: () => void;
}

const KEY = 'guide';

/** Set by load() when a save had nothing tracked yet: its first sync is silent. */
let untracked = false;

export const useGuideStore = create<GuideState & GuideActions>((set, get) => ({
  revealed: {},

  sync(due, week) {
    const revealed = get().revealed;
    const fresh = due.filter((id) => revealed[id] === undefined);
    const silent = untracked && week > 1;
    untracked = false;
    if (fresh.length === 0) return [];
    const next = { ...revealed };
    for (const id of fresh) next[id] = silent ? 0 : week;
    set({ revealed: next });
    get().save();
    return silent ? [] : fresh;
  },

  save() {
    saveData(KEY, { revealed: get().revealed });
  },

  load() {
    const saved = loadData<Partial<GuideState>>(KEY);
    untracked = !saved;
    set({ revealed: saved?.revealed ?? {} });
  },

  reset() {
    untracked = false;
    set({ revealed: {} });
  },
}));
