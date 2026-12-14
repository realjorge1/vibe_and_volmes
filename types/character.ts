import type { ArtistAppearance } from './appearance';

export type CharacterView = 'portrait' | 'full-body';
export type CharacterExpression = 'neutral' | 'smile' | 'focused';
export type CharacterSlot =
  | 'face' | 'hair' | 'facial-hair' | 'bottom' | 'shoes' | 'top'
  | 'outerwear' | 'eyewear' | 'earrings' | 'neckwear' | 'wristwear' | 'headwear';

export interface ArtistAppearanceV2 {
  version: 2;
  rigId: string;
  skinToneId: string;
  equipped: Partial<Record<CharacterSlot, string>>;
  legacyFallback?: ArtistAppearance;
}

export interface CharacterCanvas { width: number; height: number }
export interface CharacterPoint { x: number; y: number }
export interface CharacterBounds extends CharacterCanvas, CharacterPoint {}
export type AnatomicalAnchor =
  | 'left-eye' | 'right-eye' | 'left-ear' | 'right-ear' | 'neck'
  | 'left-shoulder' | 'right-shoulder' | 'waist' | 'left-wrist' | 'right-wrist'
  | 'left-ankle' | 'right-ankle';

export type CharacterPass =
  | 'back-accessory' | 'back-hair' | 'body' | 'face' | 'expression'
  | 'facial-hair' | 'bottom' | 'shoes' | 'top' | 'outerwear'
  | 'front-hair' | 'jewellery' | 'eyewear' | 'headwear';

export interface CharacterLayer {
  id: string;
  pass: CharacterPass;
  assetId: string;
  bounds: CharacterBounds;
}

/** One authored rendering of an item or rig base. */
export interface CharacterArtVariant {
  rigId: string;
  poseId: string;
  view: CharacterView;
  /** Omit only for art that works with every supported expression or tone. */
  expression?: CharacterExpression;
  skinToneId?: string;
  layers: readonly CharacterLayer[];
}

export interface CharacterRig {
  id: string;
  revision: number;
  defaultPoseId: string;
  poseIds: readonly string[];
  skinToneIds: readonly string[];
  views: Readonly<Record<CharacterView, {
    canvas: CharacterCanvas;
    safeFrame: CharacterBounds;
    anchors: Partial<Record<AnatomicalAnchor, CharacterPoint>>;
  }>>;
  base: readonly CharacterArtVariant[];
  defaults: Partial<Record<CharacterSlot, string>>;
}

export type UnlockRule =
  | { kind: 'starter' }
  | { kind: 'level'; minimum: number }
  | { kind: 'achievement' | 'milestone' | 'career' | 'meta' | 'premium'; id: string };

export interface CosmeticItem {
  id: string;
  slot: CharacterSlot;
  variants: readonly CharacterArtVariant[];
  thumbnailAssetId: string;
  unlock: UnlockRule;
  occupies?: readonly CharacterSlot[];
  /** Hide only the listed passes of another equipped slot. */
  occludes?: readonly { slot: CharacterSlot; passes: readonly CharacterPass[] }[];
}

export type CharacterArtRef =
  | { kind: 'modular'; appearance: ArtistAppearanceV2 }
  | { kind: 'npc'; artId: string }
  | { kind: 'legacy'; appearance: ArtistAppearance }
  | { kind: 'legacy-key'; key: string };

export interface NpcIllustration {
  id: string;
  characterId: string;
  aliases?: readonly string[];
  views: Partial<Record<CharacterView, Partial<Record<CharacterExpression, string>>>>;
}

export interface CharacterAsset extends CharacterCanvas {
  source: number;
  revision: number;
}

export interface ResolvedCharacterLayer extends CharacterLayer {
  source: number;
}

export type ResolvedCharacterAppearance =
  | { kind: 'layers'; view: CharacterView; canvas: CharacterCanvas; layers: readonly ResolvedCharacterLayer[]; renderKey: string }
  | { kind: 'legacy'; view: CharacterView; photoKey: string; renderKey: string }
  | { kind: 'missing'; view: CharacterView; renderKey: string };
