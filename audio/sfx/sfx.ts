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
  | 'award'
  // The reaction ladder and the sounds for particular kinds of news.
  | 'tick'
  | 'combo1'
  | 'combo2'
  | 'combo3'
  | 'combo4'
  | 'coin'
  | 'drain'
  | 'riser'
  | 'heart'
  | 'shatter'
  | 'unlock';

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
  tick: require('../../assets/sfx/tick.wav'),
  combo1: require('../../assets/sfx/combo1.wav'),
  combo2: require('../../assets/sfx/combo2.wav'),
  combo3: require('../../assets/sfx/combo3.wav'),
  combo4: require('../../assets/sfx/combo4.wav'),
  coin: require('../../assets/sfx/coin.wav'),
  drain: require('../../assets/sfx/drain.wav'),
  riser: require('../../assets/sfx/riser.wav'),
  heart: require('../../assets/sfx/heart.wav'),
  shatter: require('../../assets/sfx/shatter.wav'),
  unlock: require('../../assets/sfx/unlock.wav'),
});

const VOLUME: Partial<Record<SfxId, number>> = {
  neutral: 0.5,
  locked: 0.6,
  advance: 0.7,
  tick: 0.45,
  riser: 0.55,
  coin: 0.8,
  drain: 0.7,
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

// ─── The reaction ladder ──────────────────────────────────────────────────────

const COMBO: SfxId[] = ['combo1', 'combo2', 'combo3', 'combo4'];

/**
 * A run of good calls, climbing. Each good result in a row plays the next
 * note up — root, third, fifth, octave — and anything that goes badly drops
 * the run back to the bottom. The rung is held here rather than in a store
 * because nothing but the sound depends on it; `streakLength` is exported for
 * the one place that shows it.
 */
let streak = 0;

export function streakLength(): number {
  return streak;
}

export function resetStreak(): void {
  streak = 0;
}

/**
 * The sound a result makes, sized to the result.
 *
 * Tier 0 is deliberately silent: if a one-point nudge chimes, the chime stops
 * meaning anything. A big moment gets a short riser first, so the payoff is
 * arrived at instead of just appearing.
 */
export function playReaction(tone: EffectTone, tier: 0 | 1 | 2 | 3): void {
  if (tier === 0 || tone === 'none') {
    if (tone === 'none') streak = 0;
    return;
  }
  if (tier === 1) {
    playSfx(tone === 'bad' ? 'drain' : 'tick');
    if (tone === 'bad') streak = 0;
    return;
  }
  if (tone === 'bad') {
    streak = 0;
    playSfx(tier === 3 ? 'shatter' : 'bad');
    return;
  }
  // A good result continues the run.
  streak = Math.min(COMBO.length, streak + 1);
  if (tier === 3) {
    playSfx('riser');
    setTimeout(() => playSfx(tone === 'great' ? 'great' : 'good'), 380);
    return;
  }
  playSfx(COMBO[streak - 1]);
}

/** Money landing or leaving, where that is the whole story. */
export function playMoney(delta: number): void {
  if (!delta) return;
  playSfx(delta > 0 ? 'coin' : 'drain');
}
