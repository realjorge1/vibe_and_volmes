import { create } from 'zustand';
import type { HomeId, OwnedLuxury } from '../types/status';
import { getLuxuryItem } from '../data/luxury/catalog';
import { saveData, loadData } from '../database/gameRepository';

interface StatusState {
  owned: OwnedLuxury[];
  totalSpent: number;
  /** Where the artist lives. Null until the career's first week sets it. */
  homeId: HomeId | null;
  /** The outfit the artist wears (a fashion item id); null lets the wardrobe pick for the era. */
  wearing: string | null;
}

interface StatusActions {
  addOwned: (o: OwnedLuxury) => void;
  /** Lose an item (stolen, repossessed, sold). */
  removeOwned: (itemId: string) => OwnedLuxury | undefined;
  ownsItem: (itemId: string) => boolean;
  /** Pure status score = sum of owned item status values. */
  statusScore: () => number;
  setHome: (id: HomeId) => void;
  /** Pick what to wear from the wardrobe (null: let it choose). */
  setWearing: (id: string | null) => void;
  save: () => void;
  load: () => void;
  reset: () => void;
}

type StatusStore = StatusState & StatusActions;

export const useStatusStore = create<StatusStore>((set, get) => ({
  owned: [],
  totalSpent: 0,
  homeId: null,
  wearing: null,

  addOwned(o) {
    set((s) => ({
      owned: [o, ...s.owned],
      totalSpent: s.totalSpent + o.boughtAtCost,
    }));
  },

  removeOwned(itemId) {
    const lost = get().owned.find((o) => o.itemId === itemId);
    if (lost) {
      set({
        owned: get().owned.filter((o) => o.itemId !== itemId),
        wearing: get().wearing === itemId ? null : get().wearing,
      });
    }
    return lost;
  },

  ownsItem(itemId) {
    return get().owned.some((o) => o.itemId === itemId);
  },

  statusScore() {
    return get().owned.reduce((sum, o) => {
      const item = getLuxuryItem(o.itemId);
      return sum + (item?.statusValue ?? 0);
    }, 0);
  },

  setHome(id) {
    set({ homeId: id });
  },

  setWearing(id) {
    set({ wearing: id });
  },

  save() {
    const { owned, totalSpent, homeId, wearing } = get();
    saveData('status', { owned, totalSpent, homeId, wearing });
  },

  load() {
    const saved = loadData<Partial<StatusState>>('status');
    if (saved) {
      set({
        owned: saved.owned ?? [],
        totalSpent: saved.totalSpent ?? 0,
        homeId: saved.homeId ?? null,
        wearing: saved.wearing ?? null,
      });
    }
  },

  reset() {
    set({ owned: [], totalSpent: 0, homeId: null, wearing: null });
  },
}));
