import { create } from 'zustand';
import { saveData, loadData } from '../database/gameRepository';
import type { VibeCounts, VibeTag } from '../systems/vibe/vibeEngine';

/**
 * What the artist has been doing, counted.
 *
 * `month` is this month's signals and is emptied every time the clock moves.
 * `life` keeps the running total for the whole career, which is what the
 * world reads when it needs a word for who this person is.
 */

interface VibeState {
  month: VibeCounts;
  life: VibeCounts;
  /** The tags that described the month just gone, for the recap. */
  lastTags: VibeTag[];
}

interface VibeActions {
  /** Note something the player did. Costs nothing and says nothing. */
  signal: (...tags: VibeTag[]) => void;
  /** Close the month: hand back its counts and start a fresh one. */
  closeMonth: (tags: VibeTag[]) => VibeCounts;
  save: () => void;
  load: () => void;
  reset: () => void;
}

const EMPTY: VibeState = { month: {}, life: {}, lastTags: [] };

export const useVibeStore = create<VibeState & VibeActions>((set, get) => ({
  ...EMPTY,

  signal(...tags) {
    if (tags.length === 0) return;
    const month = { ...get().month };
    const life = { ...get().life };
    for (const tag of tags) {
      month[tag] = (month[tag] ?? 0) + 1;
      life[tag] = (life[tag] ?? 0) + 1;
    }
    set({ month, life });
  },

  closeMonth(tags) {
    const counts = get().month;
    set({ month: {}, lastTags: tags });
    return counts;
  },

  save() {
    const { month, life, lastTags } = get();
    saveData('vibe', { month, life, lastTags });
  },

  load() {
    const saved = loadData<Partial<VibeState>>('vibe');
    if (saved) {
      set({ month: saved.month ?? {}, life: saved.life ?? {}, lastTags: saved.lastTags ?? [] });
    }
  },

  reset() {
    set({ ...EMPTY });
  },
}));

/** Note a signal from anywhere, without wiring a hook through the tree. */
export function vibeSignal(...tags: VibeTag[]): void {
  useVibeStore.getState().signal(...tags);
}
