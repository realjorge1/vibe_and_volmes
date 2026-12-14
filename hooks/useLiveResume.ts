import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { runLiveResume, runLivePoll } from '../systems/live/liveTick';
import { useLiveStore } from '../store/liveStore';
import { LIVE_CONFIG } from '../constants/liveConfig';
import { ambientTick, resetAmbient } from '../systems/notifications/triggers';

/**
 * Mount once in the game shell. Drives the living-world heartbeat:
 *  - resume sim on mount + every time the app returns to foreground
 *  - a slow in-session poll so the energy bar keeps ticking live
 *  - auto-expiry of stale toasts
 */
export function useLiveResume(): void {
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    runLiveResume();

    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      // `AppState.currentState` is null until the first change event on
      // Android, so this must never assume a previous state. Treating an
      // unknown previous state as "was away" is the safe read: the worst case
      // is one extra resume sim, which is idempotent, and the alternative was
      // a throw in the handler that runs every single time the app resumes.
      const prev = appState.current ?? 'background';
      appState.current = next;
      if (next === 'active' && /inactive|background|unknown/.test(prev)) {
        runLiveResume();
        // Back on the phone: the little pings start again after a beat.
        resetAmbient();
      } else if (/inactive|background/.test(next)) {
        // Snapshot the leave time so "away" is measured correctly.
        useLiveStore.getState().markSeen();
        useLiveStore.getState().save();
      }
    });

    const poll = setInterval(() => {
      runLivePoll();
      // While you play, the apps keep living: a follow, a like, a story.
      ambientTick();
      // Expire toasts past their TTL.
      const { notifications, dismissNotification } = useLiveStore.getState();
      const cutoff = Date.now() - LIVE_CONFIG.NOTIFICATION_TTL_MS;
      for (const n of notifications) {
        if (n.at < cutoff) dismissNotification(n.id);
      }
    }, 15_000);

    return () => {
      sub.remove();
      clearInterval(poll);
    };
  }, []);
}
