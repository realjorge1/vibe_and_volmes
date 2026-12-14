import type { CharacterAsset } from '../../types/character';

/** Register approved assets with literal require() calls for Metro. */
export const CHARACTER_ASSETS: Readonly<Record<string, CharacterAsset>> = {};
