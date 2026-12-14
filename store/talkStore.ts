import { create } from 'zustand';
import type { TalkTone } from '../types/talk';
import { saveData, loadData } from '../database/gameRepository';

/**
 * EVERY CONVERSATION THE ARTIST HAS HAD.
 *
 * Kept for two reasons. A script has a cooldown, so the game has to know
 * when you last had this particular conversation with this particular
 * person. And because a record of what you said and how you said it is the
 * only way the game can ever say "you've been sharp with them three times
 * running" — the thing that makes people feel remembered.
 *
 * Its own save key, like every other system's store, so nothing else has to
 * migrate for conversations to exist.
 */

export interface TalkRecord {
  personId: string;
  scriptId: string;
  week: number;
  /** How it landed. */
  mood: 'good' | 'mixed' | 'bad';
  affinity: number;
  /** The tone the artist leant on, if they leant on one. */
  leaning: TalkTone | null;
}

interface TalkState {
  history: TalkRecord[];
}

interface TalkActions {
  record: (r: TalkRecord) => void;
  /** The week this script was last played with this person, if ever. */
  lastPlayed: (personId: string, scriptId: string) => number | undefined;
  /** Every conversation with this person, newest first. */
  withPerson: (personId: string) => TalkRecord[];
  /** How the artist has tended to talk to them lately. */
  toneWith: (personId: string, lastN?: number) => TalkTone | null;
  save: () => void;
  load: () => void;
  reset: () => void;
}

const DEFAULT_STATE: TalkState = { history: [] };

const SAVE_KEY = 'talks';

/** Conversations kept. Enough for a career; small enough to write often. */
const CAP = 120;

export const useTalkStore = create<TalkState & TalkActions>((set, get) => ({
  ...DEFAULT_STATE,

  record(r) {
    set({ history: [r, ...get().history].slice(0, CAP) });
  },

  lastPlayed(personId, scriptId) {
    return get().history.find((h) => h.personId === personId && h.scriptId === scriptId)?.week;
  },

  withPerson(personId) {
    return get().history.filter((h) => h.personId === personId);
  },

  toneWith(personId, lastN = 3) {
    const recent = get().history.filter((h) => h.personId === personId).slice(0, lastN);
    if (recent.length === 0) return null;
    const count = new Map<TalkTone, number>();
    for (const r of recent) if (r.leaning) count.set(r.leaning, (count.get(r.leaning) ?? 0) + 1);
    const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
    return top && top[1] > recent.length / 2 ? top[0] : null;
  },

  save() {
    saveData(SAVE_KEY, { history: get().history });
  },

  load() {
    const saved = loadData<Partial<TalkState>>(SAVE_KEY);
    if (saved) set({ ...DEFAULT_STATE, ...saved });
  },

  reset() {
    set({ ...DEFAULT_STATE });
  },
}));
