import { CHARACTER_ASSETS } from '../../data/characters/assetRegistry';
import { CHARACTER_COSMETICS } from '../../data/characters/cosmetics';
import { NPC_ILLUSTRATIONS } from '../../data/characters/npcArt';
import { CHARACTER_RIGS } from '../../data/characters/rigs';
import type {
  CharacterArtRef, CharacterArtVariant, CharacterAsset, CharacterExpression, CharacterLayer,
  CharacterPass, CharacterRig, CharacterView, CosmeticItem, NpcIllustration, ResolvedCharacterAppearance,
} from '../../types/character';
import { isCosmeticUnlocked, type CosmeticUnlockContext } from './cosmeticUnlocks';
import { DEFAULT_APPEARANCE, illustratedPhoto, illustratedPhotoByKey } from './illustrated';
import { CHARACTER_SLOTS } from './migrateAppearance';
import { studioPortrait } from './studioPortrait';

export const CHARACTER_PASSES: readonly CharacterPass[] = [
  'back-accessory', 'back-hair', 'body', 'face', 'expression', 'facial-hair',
  'bottom', 'shoes', 'top', 'outerwear', 'front-hair', 'jewellery', 'eyewear', 'headwear',
];

export interface CharacterCatalog {
  rigs: readonly CharacterRig[];
  cosmetics: readonly CosmeticItem[];
  npcs: readonly NpcIllustration[];
  assets: Readonly<Record<string, CharacterAsset>>;
}

export const CHARACTER_CATALOG: CharacterCatalog = {
  rigs: CHARACTER_RIGS, cosmetics: CHARACTER_COSMETICS, npcs: NPC_ILLUSTRATIONS, assets: CHARACTER_ASSETS,
};

export interface CharacterRenderOptions {
  view: CharacterView;
  poseId?: string;
  expression?: CharacterExpression;
  /** Supply when validating a new equip. Saved looks can render without entitlement state. */
  unlocks?: CosmeticUnlockContext;
}

function assetFor(catalog: CharacterCatalog, id: string): CharacterAsset | undefined {
  return Object.hasOwn(catalog.assets, id) ? catalog.assets[id] : undefined;
}

function selectVariant(
  variants: readonly CharacterArtVariant[], rigId: string, view: CharacterView,
  poseId: string, tone: string, expression: CharacterExpression,
): CharacterArtVariant | undefined {
  return variants
    .filter((v) => v.rigId === rigId && v.view === view && v.poseId === poseId &&
      (v.skinToneId === undefined || v.skinToneId === tone) &&
      (v.expression === undefined || v.expression === expression))
    .sort((a, b) => specificity(b) - specificity(a))[0];
}

function specificity(variant: CharacterArtVariant): number {
  return Number(variant.skinToneId !== undefined) * 2 + Number(variant.expression !== undefined);
}

export function resolveAppearance(
  art: CharacterArtRef | null, options: CharacterRenderOptions, catalog = CHARACTER_CATALOG,
): ResolvedCharacterAppearance {
  const { view, unlocks } = options;
  const expression = options.expression ?? 'neutral';
  const missing = (): ResolvedCharacterAppearance => ({ kind: 'missing', view, renderKey: 'missing:' + view });
  const legacy = (photoKey: string): ResolvedCharacterAppearance => ({
    kind: 'legacy', view, photoKey, renderKey: JSON.stringify(['legacy', view, photoKey]),
  });
  const legacyAppearance = (appearance = DEFAULT_APPEARANCE): ResolvedCharacterAppearance => {
    const photo = illustratedPhoto(appearance) ?? illustratedPhoto(DEFAULT_APPEARANCE);
    return photo ? legacy((view === 'portrait' ? studioPortrait(photo) : photo).key) : missing();
  };

  if (!art) return missing();
  if (art.kind === 'legacy-key') return illustratedPhotoByKey(art.key) ? legacy(art.key) : missing();
  if (art.kind === 'legacy') return legacyAppearance(art.appearance);
  if (art.kind === 'npc') {
    const npc = catalog.npcs.find((entry) =>
      entry.id === art.artId || entry.characterId === art.artId || entry.aliases?.includes(art.artId));
    const variants = npc?.views[view];
    for (const id of [variants?.[expression], variants?.neutral]) {
      const asset = id && assetFor(catalog, id);
      if (!asset || !id) continue;
      const canvas = { width: asset.width, height: asset.height };
      const bounds = { x: 0, y: 0, ...canvas };
      return {
        kind: 'layers', view, canvas,
        layers: [{ id, pass: 'body', assetId: id, source: asset.source, bounds }],
        renderKey: JSON.stringify(['npc', npc?.id, view, id, asset.revision, canvas]),
      };
    }
    return missing();
  }

  const { appearance } = art;
  const rig = catalog.rigs.find((entry) => entry.id === appearance.rigId);
  const fallback = () => legacyAppearance(appearance.legacyFallback);
  if (!rig) return fallback();
  const tone = rig.skinToneIds.includes(appearance.skinToneId) ? appearance.skinToneId : rig.skinToneIds[0];
  if (!tone) return fallback();
  const pose = options.poseId && rig.poseIds.includes(options.poseId) ? options.poseId : rig.defaultPoseId;
  const available = (variant?: CharacterArtVariant): variant is CharacterArtVariant =>
    !!variant?.layers.length && variant.layers.every((layer) => assetFor(catalog, layer.assetId) !== undefined);
  const variantFor = (variants: readonly CharacterArtVariant[], effectiveExpression: CharacterExpression) =>
    selectVariant(variants, rig.id, view, pose, tone, effectiveExpression);

  let base = variantFor(rig.base, expression);
  if (!available(base)) base = variantFor(rig.base, 'neutral');
  if (!available(base)) return fallback();

  const equipped: { item: CosmeticItem; variant: CharacterArtVariant }[] = [];
  const occupied = new Set<string>();
  // Outer items get first claim on slots. Draw order is independent of equip precedence.
  for (const slot of [...CHARACTER_SLOTS].reverse()) {
    if (occupied.has(slot)) continue;
    for (const id of new Set([appearance.equipped[slot], rig.defaults[slot]])) {
      if (!id) continue;
      const item = catalog.cosmetics.find((entry) => entry.id === id && entry.slot === slot);
      if (!item || (unlocks && !isCosmeticUnlocked(item.unlock, unlocks)) ||
        item.occupies?.some((otherSlot) => occupied.has(otherSlot))) continue;
      const variant = variantFor(item.variants, expression);
      const usable = available(variant) ? variant : variantFor(item.variants, 'neutral');
      if (!available(usable)) continue;
      equipped.push({ item, variant: usable });
      for (const used of [slot, ...(item.occupies ?? [])]) occupied.add(used);
      break;
    }
  }

  const ordered: CharacterLayer[] = [
    ...base.layers,
    ...equipped.flatMap(({ item, variant }) => variant.layers.filter((layer) =>
      !equipped.some(({ item: other }) => other !== item &&
        other.occludes?.some((rule) => rule.slot === item.slot && rule.passes.includes(layer.pass))))
      .map((layer) => ({ ...layer, id: item.id + '/' + layer.id }))),
  ].sort((a, b) => CHARACTER_PASSES.indexOf(a.pass) - CHARACTER_PASSES.indexOf(b.pass));

  const layers = ordered.map((layer) => ({ ...layer, source: catalog.assets[layer.assetId].source }));
  const canvas = rig.views[view].canvas;
  const renderKey = JSON.stringify([
    rig.id, rig.revision, view, pose, canvas,
    ordered.map(({ id, pass, assetId, bounds }) => [id, pass, assetId, catalog.assets[assetId].revision,
      bounds.x, bounds.y, bounds.width, bounds.height]),
  ]);
  return { kind: 'layers', view, canvas, layers, renderKey };
}
