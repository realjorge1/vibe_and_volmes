import { create } from 'zustand';
import { saveData, loadData } from '../database/gameRepository';
import { AI_CLOUD_ENABLED_DEFAULT } from '../constants/aiConfig';
import { isEnabled } from '../constants/featureFlags';

/**
 * Player-facing settings. The only Phase 4 knob today is the AI cloud
 * toggle: the game is fully playable with it OFF (deterministic local
 * generation), so it defaults off unless app config opted in.
 */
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
}

interface SettingsActions {
  setAiCloudEnabled: (v: boolean) => void;
  setPhoneNotifications: (v: boolean) => void;
  setNotificationsAsked: (v: boolean) => void;
  setRealWorld: (v: boolean) => void;
  markNoticeSeen: () => void;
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
};

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...DEFAULT,

  setAiCloudEnabled(v) {
    set({ aiCloudEnabled: v });
    get().save();
  },

  setPhoneNotifications(v) {
    set({ phoneNotifications: v });
    get().save();
  },

  setNotificationsAsked(v) {
    set({ notificationsAsked: v });
    get().save();
  },

  setRealWorld(v) {
    // A build without the lane cannot be talked into it from the UI.
    set({ realWorld: v && isEnabled('realWorldLane') });
    get().save();
  },

  markNoticeSeen() {
    set({ noticeSeen: true });
    get().save();
  },

  save() {
    const { aiCloudEnabled, phoneNotifications, notificationsAsked, realWorld, noticeSeen } = get();
    saveData('settings', { aiCloudEnabled, phoneNotifications, notificationsAsked, realWorld, noticeSeen });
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
