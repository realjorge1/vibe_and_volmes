import { create } from 'zustand';
import type { ActingCredit, BrandDeal, CrossoverOffer, FilmingRole, HalftimeBooking } from '../types/crossover';
import { saveData, loadData } from '../database/gameRepository';

/** The career outside music (see systems/crossover). */

interface CrossoverState {
  offers: CrossoverOffer[];
  deals: BrandDeal[];
  filming: FilmingRole | null;
  credits: ActingCredit[];
  /** 0..100: how seriously casting directors take the artist as an actor. */
  actingCred: number;
  halftime: HalftimeBooking | null;
}

interface CrossoverActions {
  addOffer: (o: CrossoverOffer) => void;
  removeOffer: (id: string) => void;
  setOffers: (o: CrossoverOffer[]) => void;
  addDeal: (d: BrandDeal) => void;
  patchDeal: (id: string, p: Partial<BrandDeal>) => void;
  setFilming: (f: FilmingRole | null) => void;
  addCredit: (c: ActingCredit) => void;
  addCred: (delta: number) => void;
  setHalftime: (h: HalftimeBooking | null) => void;
  activeDeals: (week: number) => BrandDeal[];
  save: () => void;
  load: () => void;
  reset: () => void;
}

const KEY = 'crossover';
const FRESH: CrossoverState = { offers: [], deals: [], filming: null, credits: [], actingCred: 0, halftime: null };

export const useCrossoverStore = create<CrossoverState & CrossoverActions>((set, get) => ({
  ...FRESH,

  addOffer(o) {
    set({ offers: [...get().offers.filter((x) => x.id !== o.id), o] });
  },
  removeOffer(id) {
    set({ offers: get().offers.filter((o) => o.id !== id) });
  },
  setOffers(offers) {
    set({ offers });
  },
  addDeal(d) {
    set({ deals: [d, ...get().deals].slice(0, 40) });
  },
  patchDeal(id, p) {
    set({ deals: get().deals.map((d) => (d.id === id ? { ...d, ...p } : d)) });
  },
  setFilming(filming) {
    set({ filming });
  },
  addCredit(c) {
    set({ credits: [c, ...get().credits].slice(0, 40) });
  },
  addCred(delta) {
    set({ actingCred: Math.max(0, Math.min(100, get().actingCred + delta)) });
  },
  setHalftime(halftime) {
    set({ halftime });
  },
  activeDeals(week) {
    return get().deals.filter((d) => !d.dropped && d.startWeek <= week && week < d.endWeek);
  },

  save() {
    const { offers, deals, filming, credits, actingCred, halftime } = get();
    saveData(KEY, { offers, deals, filming, credits, actingCred, halftime });
  },
  load() {
    const saved = loadData<Partial<CrossoverState>>(KEY);
    set({ ...FRESH, ...(saved ?? {}) });
  },
  reset() {
    set({ ...FRESH });
  },
}));
