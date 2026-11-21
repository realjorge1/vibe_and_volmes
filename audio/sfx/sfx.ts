import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useSettingsStore } from '../../store/settingsStore';
import type { EffectTone } from '../../systems/events/effects';

/**
 * The game's small sounds: a choice landing, a month turning, a release. Short
 * files rendered by scripts/sfx/make_sfx.py from the same sampled instruments
 * as the beats. Plays only on the moments named here, never on every button,
 * and never where a microphone might be open.
 *
 * Everything is guarded: no audio engine (tests, a bad device) just means silence.
 */

export type SfxId =
  | 'good'
  | 'great'
  | 'bad'
  | 'neutral'
  | 'advance'
  | 'locked'
  | 'level'
  | 'release'
  | 'chart'
  | 'award';

const load = (): Record<SfxId, number> => ({
  good: require('../../assets/sfx/good.wav'),
  great: require('../../assets/sfx/great.wav'),
  bad: require('../../assets/sfx/bad.wav'),
  neutral: require('../../assets/sfx/neutral.wav'),
  advance: require('../../assets/sfx/advance.wav'),
  locked: require('../../assets/sfx/locked.wav'),
  level: require('../../assets/sfx/level.wav'),
  release: require('../../assets/sfx/release.wav'),
  chart: require('../../assets/sfx/chart.wav'),
  award: require('../../assets/sfx/award.wav'),
});

const VOLUME: Partial<Record<SfxId, number>> = {
  neutral: 0.5,
  locked: 0.6,
  advance: 0.7,
};

const players = new Map<SfxId, AudioPlayer>();
let assets: Record<SfxId, number> | null = null;

function playerFor(id: SfxId): AudioPlayer | null {
  const ready = players.get(id);
  if (ready) return ready;
  assets ??= load();
  const p = createAudioPlayer(assets[id]);
  p.volume = VOLUME[id] ?? 0.85;
  players.set(id, p);
  return p;
}

export function playSfx(id: SfxId): void {
  if (!useSettingsStore.getState().gameSounds) return;
  try {
    const p = playerFor(id);
    if (!p) return;
    void p.seekTo(0);
    p.play();
  } catch {
    // Silence is fine.
  }
}

/** The sound of a result. */
export function sfxForTone(tone: EffectTone): SfxId {
  return tone === 'great' ? 'great' : tone === 'good' ? 'good' : tone === 'bad' ? 'bad' : 'neutral';
}

/** Open the small files early so the first choice isn't the one that waits. */
export function preloadSfx(): void {
  if (!useSettingsStore.getState().gameSounds) return;
  try {
    for (const id of ['good', 'bad', 'advance'] as const) playerFor(id);
  } catch {
    // Silence is fine.
  }
}

let music: AudioPlayer | null = null;

/** The title screen's music: one of the game's own beats, quietly. */
export function startTitleMusic(asset: number | null): void {
  if (!asset || music || !useSettingsStore.getState().gameSounds) return;
  try {
    const p = createAudioPlayer(asset);
    p.loop = true;
    p.volume = 0.5;
    p.play();
    music = p;
  } catch {
    music = null;
  }
}

export function stopTitleMusic(): void {
  try {
    music?.remove();
  } catch {
    // Already gone.
  }
  music = null;
}
