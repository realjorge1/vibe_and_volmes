import { create } from 'zustand';
import type {
  SongDraft,
  ProducedSong,
  MixSettings,
  Lyrics,
  VocalRecording,
  CreationStep,
  FeatureCredit,
  ReleaseRollout,
  PromoChannelId,
  VideoTierId,
} from '../types/audio';
import { togglePromo } from '../systems/music/promo';
import { DEFAULT_MIX, MAX_TAKES, withMixDefaults } from '../constants/audioConfig';
import { saveData, loadData } from '../database/gameRepository';
import {
  cleanupOrphanRecordings,
  deleteRecording,
} from '../audio/recording/recorder';
import { deleteExport } from '../audio/export/exporter';

interface AudioStoreState {
  draft: SongDraft | null;
  producedSongs: ProducedSong[];
}

interface AudioStoreActions {
  /** Start a song. `voiceFirst` starts it in the booth rather than on a beat. */
  startDraft: (voiceFirst?: boolean) => void;
  /** Keep a new take and use it. Past the limit, the oldest unused take goes. */
  addTake: (take: VocalRecording) => void;
  /** Switch which take the song uses. */
  chooseTake: (id: string) => void;
  /** Delete a take and its file. */
  removeTake: (id: string) => void;
  discardDraft: () => void;
  patchDraft: (p: Partial<SongDraft>) => void;
  setStep: (step: CreationStep) => void;
  setBeat: (beatId: string) => void;
  setLyrics: (lyrics: Lyrics | null) => void;
  setRecording: (rec: VocalRecording | null) => void;
  setMix: (mix: MixSettings) => void;
  setTitle: (title: string) => void;
  setCover: (coverArtId: string) => void;
  setRollout: (rollout: ReleaseRollout) => void;
  setMarketingBudget: (amount: number) => void;
  /** Book or drop a promo channel (up to MAX_PROMO). */
  togglePromoChannel: (id: PromoChannelId) => void;
  setVideo: (video: VideoTierId | null) => void;
  toggleCollaborator: (feature: FeatureCredit) => void;
  commitSong: (song: ProducedSong) => void;
  /** The finished file for a released song. */
  setMaster: (songId: string, uri: string) => void;
  markExported: (songId: string, path: string) => void;
  getSong: (songId: string) => ProducedSong | null;
  latestSong: () => ProducedSong | null;
  save: () => void;
  load: () => void;
  reset: () => void;
}

type AudioStore = AudioStoreState & AudioStoreActions;

function newDraft(voiceFirst: boolean): SongDraft {
  const now = Date.now();
  return {
    id: `draft-${now}`,
    step: voiceFirst ? 'booth' : 'beat',
    voiceFirst,
    takes: [],
    beatId: null,
    lyrics: null,
    recording: null,
    mix: { ...DEFAULT_MIX },
    title: '',
    coverArtId: null,
    collaborators: [],
    rollout: 'standard',
    marketingBudget: 0,
    promo: [],
    video: null,
    createdAt: now,
    updatedAt: now,
  };
}

function touch(d: SongDraft, p: Partial<SongDraft>): SongDraft {
  return { ...d, ...p, updatedAt: Date.now() };
}

/** Every take file a draft is holding on to. */
function draftUris(d: SongDraft | null): string[] {
  if (!d) return [];
  return [d.recording?.uri, ...(d.takes ?? []).map((t) => t.uri)].filter(Boolean) as string[];
}

export const useAudioStore = create<AudioStore>((set, get) => ({
  draft: null,
  producedSongs: [],

  startDraft(voiceFirst = false) {
    // Abandoning a half-finished take shouldn't leak its file.
    for (const uri of draftUris(get().draft)) deleteRecording(uri);
    set({ draft: newDraft(voiceFirst) });
  },

  discardDraft() {
    for (const uri of draftUris(get().draft)) deleteRecording(uri);
    set({ draft: null });
  },

  addTake(take) {
    set((s) => {
      if (!s.draft) return s;
      const current = s.draft.recording;
      let takes = [...(s.draft.takes ?? []), take];
      while (takes.length > MAX_TAKES) {
        const drop = takes.find((t) => t.id !== take.id && t.id !== current?.id) ?? takes[0];
        deleteRecording(drop.uri);
        takes = takes.filter((t) => t.id !== drop.id);
      }
      return { draft: touch(s.draft, { takes, recording: take }) };
    });
    // A take is real work. It survives the app closing while energy refills.
    get().save();
  },

  chooseTake(id) {
    set((s) => {
      const take = s.draft?.takes?.find((t) => t.id === id);
      return s.draft && take ? { draft: touch(s.draft, { recording: take }) } : s;
    });
  },

  removeTake(id) {
    set((s) => {
      const takes = s.draft?.takes ?? [];
      const take = takes.find((t) => t.id === id);
      if (!s.draft || !take) return s;
      deleteRecording(take.uri);
      const left = takes.filter((t) => t.id !== id);
      const recording = s.draft.recording?.id === id ? left[left.length - 1] ?? null : s.draft.recording;
      return { draft: touch(s.draft, { takes: left, recording }) };
    });
  },

  patchDraft(p) {
    set((s) => (s.draft ? { draft: touch(s.draft, p) } : s));
  },

  setStep(step) {
    set((s) => (s.draft ? { draft: touch(s.draft, { step }) } : s));
    get().save();
  },

  setBeat(beatId) {
    set((s) => (s.draft ? { draft: touch(s.draft, { beatId }) } : s));
  },

  setLyrics(lyrics) {
    set((s) => (s.draft ? { draft: touch(s.draft, { lyrics }) } : s));
  },

  setRecording(rec) {
    set((s) => {
      if (!s.draft) return s;
      // Replacing a take deletes the old file immediately.
      const old = s.draft.recording;
      const kept = (s.draft.takes ?? []).some((t) => t.uri === old?.uri);
      if (old && old.uri !== rec?.uri && !kept) deleteRecording(old.uri);
      return { draft: touch(s.draft, { recording: rec }) };
    });
  },

  setMix(mix) {
    set((s) => (s.draft ? { draft: touch(s.draft, { mix }) } : s));
  },

  setTitle(title) {
    set((s) => (s.draft ? { draft: touch(s.draft, { title }) } : s));
  },

  setCover(coverArtId) {
    set((s) => (s.draft ? { draft: touch(s.draft, { coverArtId }) } : s));
  },

  setRollout(rollout) {
    set((s) => (s.draft ? { draft: touch(s.draft, { rollout }) } : s));
  },

  togglePromoChannel(id) {
    set((s) => (s.draft ? { draft: touch(s.draft, { promo: togglePromo(s.draft.promo ?? [], id) }) } : s));
  },

  setVideo(video) {
    set((s) => (s.draft ? { draft: touch(s.draft, { video }) } : s));
  },

  setMarketingBudget(amount) {
    set((s) =>
      s.draft
        ? { draft: touch(s.draft, { marketingBudget: Math.max(0, Math.round(amount)) }) }
        : s
    );
  },

  toggleCollaborator(feature) {
    set((s) => {
      if (!s.draft) return s;
      const has = s.draft.collaborators.some(
        (c) => c.artistId === feature.artistId
      );
      const collaborators = has
        ? s.draft.collaborators.filter((c) => c.artistId !== feature.artistId)
        : [...s.draft.collaborators, feature];
      return { draft: touch(s.draft, { collaborators }) };
    });
  },

  commitSong(song) {
    // The song owns the take it used. The ones that didn't make it go now.
    for (const uri of draftUris(get().draft)) {
      if (uri !== song.recordingUri) deleteRecording(uri);
    }
    set((s) => ({
      producedSongs: [song, ...s.producedSongs],
      draft: null, // released — draft consumed, file now owned by the song
    }));
    get().save();
  },

  setMaster(songId, uri) {
    set((s) => ({
      producedSongs: s.producedSongs.map((x) => (x.id === songId ? { ...x, masterUri: uri } : x)),
    }));
    get().save();
  },

  markExported(songId, path) {
    set((s) => ({
      producedSongs: s.producedSongs.map((x) =>
        x.id === songId ? { ...x, exported: true, exportPath: path } : x
      ),
    }));
    get().save();
  },

  getSong(songId) {
    return get().producedSongs.find((x) => x.id === songId) ?? null;
  },

  latestSong() {
    return get().producedSongs[0] ?? null;
  },

  save() {
    const { producedSongs, draft } = get();
    saveData('audio', { producedSongs, draft });
  },

  load() {
    const saved = loadData<AudioStoreState>('audio');
    const producedSongs = saved?.producedSongs ?? [];
    // Backfill Phase 3 release-plan fields for drafts saved before they existed.
    const draft = saved?.draft
      ? {
          ...saved.draft,
          collaborators: saved.draft.collaborators ?? [],
          rollout: saved.draft.rollout ?? 'standard',
          marketingBudget: saved.draft.marketingBudget ?? 0,
          // Backfill DJ-FX mix fields for drafts saved before they existed.
          mix: withMixDefaults(saved.draft.mix),
        }
      : null;
    set({ producedSongs, draft });

    // Drop any orphaned take files left by abandoned sessions / crashes.
    const keep = [
      ...producedSongs.map((s) => s.recordingUri).filter(Boolean),
      ...draftUris(draft),
    ].filter(Boolean) as string[];
    cleanupOrphanRecordings(keep);
  },

  reset() {
    const { producedSongs, draft } = get();
    for (const s of producedSongs) {
      deleteRecording(s.recordingUri);
      deleteRecording(s.masterUri);
      deleteExport(s);
    }
    for (const uri of draftUris(draft)) deleteRecording(uri);
    cleanupOrphanRecordings([]);
    set({ draft: null, producedSongs: [] });
  },
}));
