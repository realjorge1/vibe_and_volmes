import { DEFAULT_MIX, withMixDefaults } from '../../constants/audioConfig';
import type { MixSettings } from '../../types/audio';
import type { VocalSound } from './engineer';

/**
 * What the player's mix knobs do to the song. Everything is measured from the
 * defaults, so leaving every knob alone gives exactly the genre's own sound,
 * and turning one up means more of that sound rather than a different one.
 */

export interface DjFilter {
  type: 'lowpass' | 'highpass';
  hz: number;
  q: number;
}

export interface MixLevels {
  voice: number;
  beat: number;
  reverbSend: number;
  echoSend: number;
  /** Clean beat vs driven beat. */
  driveDry: number;
  driveWet: number;
  drivePre: number;
  drivePost: number;
  filter: DjFilter;
}

const MAX_REVERB_SEND = 0.9;
const MAX_ECHO_SEND = 0.7;
/** The drive knob's default leaves the beat alone: it's already mastered. */
const DRIVE_REST = DEFAULT_MIX.drive;

function logBetween(min: number, max: number, k: number): number {
  return min * Math.pow(max / min, Math.max(0, Math.min(1, k)));
}

/** One knob: below the middle closes a low-pass, above it opens a high-pass. */
export function djFilter(value: number): DjFilter {
  if (value <= 0.5) {
    const k = value / 0.5;
    return { type: 'lowpass', hz: logBetween(180, 18000, k), q: 0.7 + (1 - k) * 2.2 };
  }
  const k = (value - 0.5) / 0.5;
  return { type: 'highpass', hz: logBetween(20, 3000, k), q: 0.7 + k * 2.2 };
}

/** A null mix is the default mix: the sound exactly as designed, with nothing added. */
export function mixLevels(mix: Partial<MixSettings> | null, sound: VocalSound): MixLevels {
  const m = withMixDefaults(mix);
  const wet = Math.max(0, Math.min(1, (m.drive - DRIVE_REST) / (1 - DRIVE_REST)));
  return {
    voice: sound.vocalGain * (m.vocalVolume / DEFAULT_MIX.vocalVolume),
    beat: sound.beatGain * (m.beatVolume / DEFAULT_MIX.beatVolume),
    reverbSend: Math.min(MAX_REVERB_SEND, sound.reverbSend * (m.space / DEFAULT_MIX.space)),
    echoSend: Math.min(MAX_ECHO_SEND, sound.echoSend * (m.echo / DEFAULT_MIX.echo)),
    driveDry: 1 - wet,
    driveWet: wet,
    drivePre: 1 + m.drive * 5,
    drivePost: 1 / (1 + m.drive * 2.2),
    filter: djFilter(m.filter),
  };
}
