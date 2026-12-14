import { useState } from 'react';
import { useRouter } from 'expo-router';
import type { FeatureCredit } from '../types/audio';
import { usePlayerStore } from '../store/playerStore';
import { useAudioStore } from '../store/audioStore';
import { useLegalStore } from '../store/legalStore';
import { releaseQuickTrack } from '../systems/music/quickRelease';
import { isEnabled } from '../constants/featureFlags';
import { voiceEngineAvailable } from '../audio/vocal/engine';
import { ENERGY_COST } from '../constants/liveConfig';

/** Energy a quick drop costs. */
export const QUICK_ENERGY_COST = ENERGY_COST.quickDrop;

/**
 * The ways into making music, shared by Home, Career and the Studio:
 * record a song (or finish the one in progress), start over, bring a
 * featured artist onto a new song, and quick drop a single.
 */
export function useSongActions() {
  const router = useRouter();
  const energy = usePlayerStore((s) => Math.round(s.player?.stats.energy ?? 0));
  const draft = useAudioStore((s) => s.draft);
  const startDraft = useAudioStore((s) => s.startDraft);
  const inJail = useLegalStore((s) => s.activeCase?.stage === 'jailed');
  const [busy, setBusy] = useState(false);

  // A song in progress is real work, sometimes waiting on energy. Don't lose it.
  const resumable = draft && (draft.recording || draft.beatId) ? draft : null;
  const canQuick = energy >= QUICK_ENERGY_COST && !inJail;

  const startFresh = () => {
    if (inJail) return;
    // Voice first needs the native audio engine. Without it, the old flow still works.
    const voiceFirst = isEnabled('voiceFirst') && voiceEngineAvailable();
    startDraft(voiceFirst);
    router.push(voiceFirst ? '/(create)/booth' : '/(create)/beat');
  };

  const createSong = () => {
    if (inJail) return;
    if (resumable) {
      router.push(`/(create)/${resumable.step}` as never);
      return;
    }
    startFresh();
  };

  /** A new song with this artist already on it (the release step shows them). */
  const collabWith = (feature: FeatureCredit) => {
    if (inJail) return;
    if (!resumable) {
      const voiceFirst = isEnabled('voiceFirst') && voiceEngineAvailable();
      startDraft(voiceFirst);
    }
    const on = useAudioStore.getState().draft?.collaborators.some((c) => c.artistId === feature.artistId);
    if (!on) useAudioStore.getState().toggleCollaborator(feature);
    const step = useAudioStore.getState().draft?.step;
    router.push((step ? `/(create)/${step}` : '/(create)/beat') as never);
  };

  /**
   * Quick drop: no beat, no marketing, no collab, but it still charts on the
   * live world (trend, label backing, reputation) and goes through the same
   * release hooks as everything else. Returns what happened, in a line.
   */
  const quickDrop = (): string | null => {
    if (!canQuick || busy) return null;
    setBusy(true);
    const result = releaseQuickTrack();
    if (result) {
      usePlayerStore.getState().updateStats([{ stat: 'energy', delta: -QUICK_ENERGY_COST }]);
      usePlayerStore.getState().save();
    }
    setBusy(false);
    return result ? result.message : null;
  };

  return { energy, inJail, resumable, canQuick, busy, createSong, startFresh, collabWith, quickDrop };
}
