import type { MusicGenre, PlayerArchetype } from '../types/player';

/**
 * The character select roster: one fighter per archetype, each with a
 * signature face from the synthetic cast (data/photos/artistPack, never a
 * real person) wearing a signature outfit look. Picking a fighter picks the
 * archetype (its stats and start); the face, outfit, name and the rest can
 * all be changed on the customize screen.
 *
 * Faces were spread across genders and backgrounds on purpose, and kept
 * away from the stereotype an archetype's name might suggest.
 */
export interface RosterFighter {
  archetype: PlayerArchetype;
  /** Short select-screen name, in the roster tile. */
  short: string;
  /** Artist-pack face key. */
  face: string;
  /** Era aesthetic id: the signature outfit. */
  look: string;
  /** Signature color: the frame, the stat bars, the VS screen. */
  color: string;
  icon: string;
}

export const ROSTER: readonly RosterFighter[] = [
  { archetype: 'street-hustler', short: 'Hustler', face: 'adm004', look: 'sport', color: '#FF8A3D', icon: 'flame' },
  { archetype: 'church-singer', short: 'Choir', face: 'adm010', look: 'minimal', color: '#FFCE5C', icon: 'musical-notes' },
  { archetype: 'rich-kid', short: 'Rich Kid', face: 'adm013', look: 'luxe', color: '#3BE8A6', icon: 'diamond' },
  { archetype: 'underground-rapper', short: 'Rapper', face: 'adm011', look: 'grunge', color: '#8B6CFF', icon: 'mic' },
  { archetype: 'internet-troll', short: 'Troll', face: 'adm016', look: 'y2k', color: '#FF4FA3', icon: 'phone-portrait' },
  { archetype: 'indie-dreamer', short: 'Dreamer', face: 'adm005', look: 'retro', color: '#36D6FF', icon: 'moon' },
];

export function fighterFor(archetype: PlayerArchetype | null | undefined): RosterFighter | null {
  return ROSTER.find((f) => f.archetype === archetype) ?? null;
}

/** A glyph per genre, for the sound picker. */
export const GENRE_ICON: Record<MusicGenre, string> = {
  'hip-hop': 'mic',
  pop: 'sparkles',
  'r&b': 'heart',
  rock: 'flash',
  electronic: 'pulse',
  country: 'sunny',
  latin: 'musical-notes',
  gospel: 'flower',
};
