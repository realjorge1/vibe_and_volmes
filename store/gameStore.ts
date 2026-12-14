import { create } from 'zustand';
import type { GameEvent, EventHistoryEntry, EventCategory } from '../types/events';
import type { EndingId } from '../types/life';
import { saveData, loadData, logEvent } from '../database/gameRepository';

/** A career that has ended and is waiting on the end screen. */
export interface PendingEnding {
  id: EndingId;
  week: number;
  age: number;
}

/** Sentinel eventId for notes the week transition writes (phase 3, world). */
export const SIM_EVENT_ID = 'phase3-sim';
/** eventId prefix for story lines from player actions outside the slate. */
export const STORY_PREFIX = 'story:';
/** eventId prefix for the month's small unasked-for things. */
export const FLASH_PREFIX = 'flash:';

/**
 * True for Deck lines that are not the resolution of a slated event. The
 * Deck pairs the other entries with `activeEvents` by position.
 */
export function isNoteEntry(entry: EventHistoryEntry): boolean {
  return (
    entry.eventId === SIM_EVENT_ID ||
    entry.eventId.startsWith(STORY_PREFIX) ||
    entry.eventId.startsWith(FLASH_PREFIX)
  );
}

interface GameStoreState {
  week: number;
  phase: 'onboarding' | 'playing';
  playerTags: string[];
  activeEvents: GameEvent[];       // events pending player decision this week
  eventHistory: string[];          // IDs of events that have fired
  eventCooldowns: Record<string, number>; // eventId → week it last fired
  /**
   * eventId → which of its tellings this career has already been shown.
   * `systems/events/personalize` prefers one it hasn't used yet, so an event
   * that comes back works through all its variants before any text repeats.
   */
  toldTellings: Record<string, number[]>;
  historyLog: EventHistoryEntry[]; // full readable history (last 100)
  pendingEventIndex: number;       // which active event the player is deciding on
  lastWeekSummary: EventHistoryEntry[];
  /** flash event id -> the month it last happened, so it doesn't come round again too soon. */
  flashHistory: Record<string, number>;
  /** Set when the career has ended; the end screen takes over. */
  ending: PendingEnding | null;
}

interface GameStoreActions {
  startGame: () => void;
  setWeek: (week: number) => void;
  advanceWeek: () => void;
  addTag: (tag: string) => void;
  removeTag: (tag: string) => void;
  hasTag: (tag: string) => boolean;
  setActiveEvents: (events: GameEvent[]) => void;
  resolveCurrentEvent: (choiceId: string, entry: EventHistoryEntry) => void;
  nextPendingEvent: () => GameEvent | null;
  addWeekSummaryNotes: (notes: string[], category?: EventCategory) => void;
  /**
   * A line in the Deck for something the player did outside the week's
   * event slate (an activity, a person interaction…). `source` names the
   * system, for filtering history later.
   */
  addStoryLine: (text: string, category: EventCategory, source: string) => void;
  /**
   * One of the month's small unasked-for things: it has already happened, so
   * it arrives with what it did attached and waits in the recap to be read.
   */
  addLifeMoment: (moment: { text: string; effects: string[]; tone: 'good' | 'bad' | 'odd'; kind: string; id: string }) => void;
  /** Remember which flash events fired, so they stay away for a while. */
  rememberFlashes: (ids: string[], week: number) => void;
  setEnding: (ending: PendingEnding | null) => void;
  saveGameState: () => void;
  loadGameState: () => void;
  reset: () => void;
}

type GameStore = GameStoreState & GameStoreActions;

const DEFAULT_STATE: GameStoreState = {
  week: 1,
  phase: 'onboarding',
  playerTags: [],
  activeEvents: [],
  eventHistory: [],
  eventCooldowns: {},
  toldTellings: {},
  historyLog: [],
  pendingEventIndex: 0,
  lastWeekSummary: [],
  flashHistory: {},
  ending: null,
};

export const useGameStore = create<GameStore>((set, get) => ({
  ...DEFAULT_STATE,

  startGame() {
    set({ phase: 'playing' });
  },

  setWeek(week) {
    set({ week });
  },

  advanceWeek() {
    const { week } = get();
    set({ week: week + 1, activeEvents: [], pendingEventIndex: 0, lastWeekSummary: [] });
  },

  addTag(tag) {
    const { playerTags } = get();
    if (!playerTags.includes(tag)) {
      set({ playerTags: [...playerTags, tag] });
    }
  },

  removeTag(tag) {
    set({ playerTags: get().playerTags.filter((t) => t !== tag) });
  },

  hasTag(tag) {
    return get().playerTags.includes(tag);
  },

  setActiveEvents(events) {
    // Remember how each of these was told, so the next time one comes round
    // it can be told a different way (see `toldTellings`).
    const told = { ...get().toldTellings };
    for (const e of events) {
      if (e.telling === undefined) continue;
      const seen = told[e.id] ?? [];
      if (!seen.includes(e.telling)) told[e.id] = [...seen, e.telling];
    }
    set({ activeEvents: events, pendingEventIndex: 0, toldTellings: told });
  },

  resolveCurrentEvent(choiceId, entry) {
    const { activeEvents, pendingEventIndex, eventHistory, eventCooldowns, historyLog, week } = get();
    const current = activeEvents[pendingEventIndex];
    if (!current) return;

    const newHistory = eventHistory.includes(current.id)
      ? eventHistory
      : [...eventHistory, current.id];

    const newCooldowns = { ...eventCooldowns, [current.id]: week };
    const newLog = [entry, ...historyLog].slice(0, 100);

    set({
      eventHistory: newHistory,
      eventCooldowns: newCooldowns,
      historyLog: newLog,
      lastWeekSummary: [...get().lastWeekSummary, entry],
      pendingEventIndex: pendingEventIndex + 1,
    });

    logEvent({
      eventId: current.id,
      choiceId,
      category: current.category,
      flavorText: entry.flavorText,
      week,
    });
  },

  nextPendingEvent() {
    const { activeEvents, pendingEventIndex } = get();
    return activeEvents[pendingEventIndex] ?? null;
  },

  addWeekSummaryNotes(notes, category = 'career') {
    if (notes.length === 0) return;
    const { week, lastWeekSummary, historyLog } = get();
    const entries: EventHistoryEntry[] = notes.map((text) => ({
      eventId: SIM_EVENT_ID,
      choiceId: 'sim',
      week,
      flavorText: text,
      category,
    }));
    set({
      lastWeekSummary: [...lastWeekSummary, ...entries],
      historyLog: [...entries, ...historyLog].slice(0, 100),
    });
  },

  addStoryLine(text, category, source) {
    const { week, lastWeekSummary, historyLog } = get();
    const entry: EventHistoryEntry = {
      eventId: `${STORY_PREFIX}${source}`,
      choiceId: 'story',
      week,
      flavorText: text,
      category,
    };
    set({
      lastWeekSummary: [...lastWeekSummary, entry],
      historyLog: [entry, ...historyLog].slice(0, 100),
    });
  },

  addLifeMoment(moment) {
    const { week, lastWeekSummary, historyLog } = get();
    const entry: EventHistoryEntry = {
      eventId: `${FLASH_PREFIX}${moment.id}`,
      choiceId: 'flash',
      week,
      flavorText: moment.text,
      category: 'personal',
      effects: moment.effects,
      tone: moment.tone,
      kind: moment.kind,
    };
    set({
      lastWeekSummary: [...lastWeekSummary, entry],
      historyLog: [entry, ...historyLog].slice(0, 100),
    });
  },

  rememberFlashes(ids, week) {
    if (ids.length === 0) return;
    const next = { ...get().flashHistory };
    for (const id of ids) next[id] = week;
    set({ flashHistory: next });
  },

  setEnding(ending) {
    set({ ending });
  },

  saveGameState() {
    const s = get();
    saveData('game', {
      week: s.week,
      phase: s.phase,
      playerTags: s.playerTags,
      eventHistory: s.eventHistory,
      eventCooldowns: s.eventCooldowns,
      toldTellings: s.toldTellings,
      historyLog: s.historyLog,
      // The week in progress, so a relaunch resumes mid-week instead of
      // dropping the pending decisions and this week's Deck lines. Events
      // are saved whole: they were personalized (people named) when slated.
      activeEvents: s.activeEvents,
      pendingEventIndex: s.pendingEventIndex,
      lastWeekSummary: s.lastWeekSummary,
      flashHistory: s.flashHistory,
      ending: s.ending,
    });
  },

  loadGameState() {
    const saved = loadData<Partial<GameStoreState>>('game');
    if (saved) {
      const activeEvents = saved.activeEvents ?? [];
      set({
        week: saved.week ?? 1,
        phase: saved.phase ?? 'playing',
        playerTags: saved.playerTags ?? [],
        eventHistory: saved.eventHistory ?? [],
        eventCooldowns: saved.eventCooldowns ?? {},
        toldTellings: saved.toldTellings ?? {},
        historyLog: saved.historyLog ?? [],
        activeEvents,
        pendingEventIndex: Math.min(saved.pendingEventIndex ?? 0, activeEvents.length),
        lastWeekSummary: saved.lastWeekSummary ?? [],
        flashHistory: saved.flashHistory ?? {},
        ending: saved.ending ?? null,
      });
    }
  },

  reset() {
    set({ ...DEFAULT_STATE });
  },
}));
