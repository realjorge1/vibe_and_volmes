import type { CharacterRig, CharacterView } from '../../types/character';

export const CHARACTER_CANVASES = {
  portrait: { width: 768, height: 768 },
  'full-body': { width: 1024, height: 1536 },
} as const satisfies Record<CharacterView, { width: number; height: number }>;

const views = {
  portrait: { canvas: CHARACTER_CANVASES.portrait, safeFrame: { x: 0, y: 0, ...CHARACTER_CANVASES.portrait }, anchors: {} },
  'full-body': { canvas: CHARACTER_CANVASES['full-body'], safeFrame: { x: 0, y: 0, ...CHARACTER_CANVASES['full-body'] }, anchors: {} },
} as const;

// Geometry, tones, and art are populated only when the masters are approved.
export const CHARACTER_RIGS: readonly CharacterRig[] = ['male', 'female'].map((id) => ({
  id, revision: 1, defaultPoseId: 'neutral', poseIds: ['neutral'],
  skinToneIds: [], views, base: [], defaults: {},
}));
