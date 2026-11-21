import { create } from 'zustand';
import { saveData, loadData } from '../database/gameRepository';
import { AI_CLOUD_ENABLED_DEFAULT } from '../constants/aiConfig';
import { isEnabled } from '../constants/featureFlags';

/**
 * Player-facing settings. The only Phase 4 knob today is the AI cloud
 * toggle: the game is fully playable with it OFF (deterministic local
 * generation), so it defaults off unless app config opted in.
 */
/** The player's answer about anonymous usage data. Not-granted by default. */
export type AnalyticsConsent = 'unknown' | 'granted' | 'denied';

interface SettingsState {
  aiCloudEnabled: boolean;
  /** Social apps and career moments ping the device's real notification shade. */
  phoneNotifications: boolean;
  /** The OS permission prompt has been shown once already. */
  notificationsAsked: boolean;
  /**
   * The apps' everyday internet talks about real news (sports, tech,
   * science...); off = the made-up world only. OFF for launch, and the
   * `realWorldLane` flag can force it off whatever a save says.
   */
  realWorld: boolean;
  /** The one first-run card (mature themes, the policies) has been dismissed. */
  noticeSeen: boolean;
  /**
   * Anonymous usage data. 'unknown' until the player answers the one question
   * on the first-run card; nothing is recorded, buffered or sent unless this
   * is 'granted' (systems/telemetry).
   */
  analyticsConsent: AnalyticsConsent;
  /** Sound on the game's moments and the title music. */
  gameSounds: boolean;
}

interface SettingsActions {
  setAiCloudEnabled: (v: boolean) => void;
  setPhoneNotifications: (v: boolean) => void;
  setNotificationsAsked: (v: boolean) => void;
  setRealWorld: (v: boolean) => void;
  markNoticeSeen: () => void;
  setAnalyticsConsent: (v: AnalyticsConsent) => void;
  setGameSounds: (v: boolean) => void;
  save: () => void;
  load: () => void;
  reset: () => void;
}

type SettingsStore = SettingsState & SettingsActions;

const DEFAULT: SettingsState = {
  aiCloudEnabled: AI_CLOUD_ENABLED_DEFAULT,
  phoneNotifications: true,
  notificationsAsked: false,
  // Off for launch. See constants/featureFlags.ts → realWorldLane and
  // docs/ship-readiness/data-flow-audit.md §1a.
  realWorld: false,
  noticeSeen: false,
  // Never 'granted' by default, and an unanswered question is not a yes.
  analyticsConsent: 'unknown',
  gameSounds: true,
};

/**
 * Count that a setting changed — the KEY only, never the value, so "they
 * turned something off" is countable and "what they chose" is not. Required
 * lazily: telemetry reads this store back.
 */
function noteSettingChanged(key: 'aiCloudEnabled' | 'phoneNotifications' | 'realWorld' | 'analyticsConsent'): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { track } = require('../systems/telemetry') as typeof import('../systems/telemetry');
    track('setting_changed', { key });
  } catch {
    /* telemetry is optional */
  }
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...DEFAULT,

  setAiCloudEnabled(v) {
    set({ aiCloudEnabled: v });
    get().save();
    noteSettingChanged('aiCloudEnabled');
  },

  setPhoneNotifications(v) {
    set({ phoneNotifications: v });
    get().save();
    noteSettingChanged('phoneNotifications');
  },

  setNotificationsAsked(v) {
    set({ notificationsAsked: v });
    get().save();
  },

  setRealWorld(v) {
    // A build without the lane cannot be talked into it from the UI.
    set({ realWorld: v && isEnabled('realWorldLane') });
    get().save();
    noteSettingChanged('realWorld');
  },

  markNoticeSeen() {
    set({ noticeSeen: true });
    get().save();
  },

  /**
   * The answer to the one analytics question. Setting it to anything other
   * than 'granted' deletes the install id and the local dump: turning it off
   * is a deletion, not a pause. The telemetry module is required lazily to
   * keep this store free of a cycle.
   */
  setAnalyticsConsent(v) {
    set({ analyticsConsent: v });
    get().save();
    noteSettingChanged('analyticsConsent');
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const telemetry = require('../systems/telemetry') as typeof import('../systems/telemetry');
      if (v === 'granted') telemetry.applyConsent('granted');
      else if (v === 'denied') telemetry.applyConsent('denied');
      else telemetry.withdrawConsent();
    } catch {
      // Telemetry is optional; the setting still holds.
    }
  },

  setGameSounds(v) {
    set({ gameSounds: v });
    get().save();
  },

  save() {
    const { aiCloudEnabled, phoneNotifications, notificationsAsked, realWorld, noticeSeen, analyticsConsent, gameSounds } = get();
    saveData('settings', {
      aiCloudEnabled,
      phoneNotifications,
      notificationsAsked,
      realWorld,
      noticeSeen,
      analyticsConsent,
      gameSounds,
    });
  },

  load() {
    const saved = loadData<Partial<SettingsState>>('settings');
    if (saved) {
      set({
        aiCloudEnabled: saved.aiCloudEnabled ?? DEFAULT.aiCloudEnabled,
        phoneNotifications: saved.phoneNotifications ?? DEFAULT.phoneNotifications,
        notificationsAsked: saved.notificationsAsked ?? DEFAULT.notificationsAsked,
        // A save from before the lane was turned off can carry realWorld: true;
        // the flag has the last word, so an older save cannot re-enable it.
        realWorld: (saved.realWorld ?? DEFAULT.realWorld) && isEnabled('realWorldLane'),
        noticeSeen: saved.noticeSeen ?? DEFAULT.noticeSeen,
        gameSounds: saved.gameSounds ?? DEFAULT.gameSounds,
        // Only an explicit 'granted' counts; anything else, including a
        // corrupted value, reads as not-granted.
        analyticsConsent: saved.analyticsConsent === 'granted' ? 'granted' : saved.analyticsConsent === 'denied' ? 'denied' : 'unknown',
      });
    }
  },

  reset() {
    set({ ...DEFAULT });
  },
}));

/** Non-React read for the AI router/gateway (outside the component tree). */
export function isAiCloudEnabled(): boolean {
  return useSettingsStore.getState().aiCloudEnabled;
}

/**
 * THE one answer to "may the game talk about the real world?" — the build's
 * flag AND the player's setting. Every real-world path reads this, so there
 * is a single place to be sure about: with it false nothing is fetched and no
 * real story, outlet or trend can reach a feed.
 */
export function isRealWorldOn(): boolean {
  return isEnabled('realWorldLane') && useSettingsStore.getState().realWorld;
}
