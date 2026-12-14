import type { ArtistAppearance } from '../../types/appearance';
import type { ArtistAppearanceV2, CharacterArtRef, CharacterSlot } from '../../types/character';

export const CHARACTER_SLOTS: readonly CharacterSlot[] = [
  'face', 'hair', 'facial-hair', 'bottom', 'shoes', 'top', 'outerwear',
  'eyewear', 'earrings', 'neckwear', 'wristwear', 'headwear',
];

export const isCharacterId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const LEGACY_OPTIONS = {
  preset: ['black', 'east-asian', 'south-asian', 'latino', 'black-woman', 'middle-eastern', 'white', 'latino-man'],
  tone: ['original', 'alternate'],
  eyewear: [null, 'shades', 'silver'],
  outfit: ['plum', 'ivory', 'crystal', 'long-coat', 'sleeveless', 'hoodie', 'varsity', 'tux', 'moto', 'puffer', 'poncho', 'trench', 'jersey'],
  pants: ['original', 'tailored', 'track', 'cargo', 'flare', 'shorts', 'kilt', 'wide', 'joggers'],
  shoes: ['original', 'high-tops', 'boots', 'loafers', 'heels', 'runners', 'platforms', 'cowboy'],
} as const satisfies Record<Exclude<keyof ArtistAppearance, 'hair'>, readonly unknown[]>;

function isLegacyAppearance(value: unknown): value is ArtistAppearance {
  if (!isRecord(value) || 'version' in value) return false;
  return (value.hair === 'fade' || value.hair === 'locs') &&
    value.outfit !== undefined &&
    Object.entries(LEGACY_OPTIONS).every(([key, options]) =>
      value[key] === undefined || options.some((option) => option === value[key]));
}

function isModularAppearance(value: Record<string, unknown>): value is Record<string, unknown> & ArtistAppearanceV2 {
  return value.version === 2 && isCharacterId(value.rigId) && isCharacterId(value.skinToneId) &&
    isRecord(value.equipped) &&
    Object.entries(value.equipped).every(([slot, id]) =>
      CHARACTER_SLOTS.some((known) => known === slot) && isCharacterId(id)) &&
    (value.legacyFallback === undefined || isLegacyAppearance(value.legacyFallback));
}

export type NormalizedAppearance =
  | { kind: 'legacy' | 'modular'; stored: ArtistAppearance | ArtistAppearanceV2; art: CharacterArtRef }
  | { kind: 'empty' | 'invalid' | 'unsupported'; stored: unknown; art: null };

/** Read-time adapter. Keep the input payload intact, including future versions. */
export function normalizeAppearance(stored: unknown): NormalizedAppearance {
  if (stored === null || stored === undefined) return { kind: 'empty', stored, art: null };
  if (isRecord(stored) && 'version' in stored && stored.version !== 2) {
    return { kind: 'unsupported', stored, art: null };
  }
  if (isRecord(stored) && isModularAppearance(stored)) {
    return { kind: 'modular', stored, art: { kind: 'modular', appearance: stored } };
  }
  if (isLegacyAppearance(stored)) {
    return { kind: 'legacy', stored, art: { kind: 'legacy', appearance: stored } };
  }
  return { kind: 'invalid', stored, art: null };
}
