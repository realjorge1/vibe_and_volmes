import { CHARACTER_CANVASES } from '../../data/characters/rigs';
import type { CharacterArtVariant, CharacterBounds, CharacterCanvas, CharacterView } from '../../types/character';
import { CHARACTER_SLOTS, isCharacterId } from './migrateAppearance';
import { CHARACTER_CATALOG, CHARACTER_PASSES, type CharacterCatalog } from './resolveAppearance';

function within(bounds: CharacterBounds, canvas: CharacterCanvas): boolean {
  return [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isInteger) &&
    bounds.x >= 0 && bounds.y >= 0 && bounds.width > 0 && bounds.height > 0 &&
    bounds.x + bounds.width <= canvas.width && bounds.y + bounds.height <= canvas.height;
}

const views: readonly CharacterView[] = ['portrait', 'full-body'];
const expressions = ['neutral', 'smile', 'focused'];
const positiveInteger = (number: number) => Number.isInteger(number) && number > 0;

export function validateCharacterCatalog(catalog: CharacterCatalog = CHARACTER_CATALOG): string[] {
  const errors: string[] = [];
  const rigs = new Map(catalog.rigs.map((rig) => [rig.id, rig]));
  const items = new Map(catalog.cosmetics.map((item) => [item.id, item]));
  const asset = (id: string) => Object.hasOwn(catalog.assets, id) ? catalog.assets[id] : undefined;

  function ids(label: string, values: readonly string[]) {
    const seen = new Set<string>();
    for (const id of values) {
      if (!isCharacterId(id) || seen.has(id)) errors.push(label + ': invalid or duplicate ID ' + id);
      seen.add(id);
    }
  }

  function variants(owner: string, entries: readonly CharacterArtVariant[]) {
    const seen = new Set<string>();
    for (const entry of entries) {
      const { rigId, poseId, view, skinToneId, expression, layers } = entry;
      const rig = rigs.get(rigId);
      const key = JSON.stringify([rigId, poseId, view, skinToneId, expression]);
      const label = owner + ' ' + key;
      if (seen.has(key)) errors.push(label + ': duplicate variant');
      seen.add(key);
      if (!rig || !rig.poseIds.includes(poseId) || !views.includes(view) ||
        (skinToneId !== undefined && !rig.skinToneIds.includes(skinToneId)) ||
        (expression !== undefined && !expressions.includes(expression))) {
        errors.push(label + ': incompatible rig, pose, view, tone, or expression');
        continue;
      }
      if (!layers.length) errors.push(label + ': missing layer');
      ids(label, layers.map((layer) => layer.id));
      for (const { id, pass, assetId, bounds } of layers) {
        const source = asset(assetId);
        if (!source || source.width !== bounds.width || source.height !== bounds.height ||
          !within(bounds, rig.views[view].canvas) || !CHARACTER_PASSES.includes(pass)) {
          errors.push(label + '/' + id + ': invalid asset, pass, or bounds');
        }
      }
    }
  }

  ids('Asset', Object.keys(catalog.assets));
  ids('Rig', catalog.rigs.map((rig) => rig.id));
  ids('Cosmetic', catalog.cosmetics.map((item) => item.id));
  ids('NPC art', catalog.npcs.map((npc) => npc.id));

  for (const [id, entry] of Object.entries(catalog.assets)) {
    if (![entry.source, entry.revision, entry.width, entry.height].every(positiveInteger)) {
      errors.push(id + ': invalid asset metadata');
    }
  }

  for (const rig of catalog.rigs) {
    ids(rig.id + ' pose', rig.poseIds);
    ids(rig.id + ' tone', rig.skinToneIds);
    if (!positiveInteger(rig.revision) || !rig.poseIds.includes(rig.defaultPoseId)) {
      errors.push(rig.id + ': invalid revision or default pose');
    }
    for (const view of views) {
      const { canvas, safeFrame, anchors } = rig.views[view];
      const expected = CHARACTER_CANVASES[view];
      if (canvas.width !== expected.width || canvas.height !== expected.height || !within(safeFrame, canvas) ||
        Object.values(anchors).some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y) ||
          x < 0 || y < 0 || x >= canvas.width || y >= canvas.height)) {
        errors.push(rig.id + '/' + view + ': invalid canvas, frame, or anchors');
      }
      for (const tone of rig.skinToneIds) {
        if (!rig.base.some((entry) => entry.rigId === rig.id && entry.view === view &&
          entry.poseId === rig.defaultPoseId && entry.skinToneId === tone &&
          (entry.expression === undefined || entry.expression === 'neutral'))) {
          errors.push(rig.id + '/' + view + '/' + tone + ': missing neutral base');
        }
      }
    }
    for (const [slot, id] of Object.entries(rig.defaults)) {
      const item = items.get(id);
      if (!item || item.slot !== slot || item.unlock.kind !== 'starter' ||
        !item.variants.some((entry) => entry.rigId === rig.id)) {
        errors.push(rig.id + '/' + slot + ': invalid starter item');
      }
    }
    if (rig.base.some((entry) => entry.rigId !== rig.id)) errors.push(rig.id + ': foreign base rig');
    variants(rig.id, rig.base);
  }

  for (const item of catalog.cosmetics) {
    variants(item.id, item.variants);
    if (!asset(item.thumbnailAssetId) || !item.variants.length || !CHARACTER_SLOTS.includes(item.slot)) {
      errors.push(item.id + ': missing thumbnail or variants, or invalid slot');
    }
    if (item.unlock.kind === 'level' && !positiveInteger(item.unlock.minimum)) {
      errors.push(item.id + ': invalid unlock level');
    } else if ('id' in item.unlock && !item.unlock.id.trim()) {
      errors.push(item.id + ': missing unlock ID');
    }
    for (const slot of item.occupies ?? []) {
      if (slot === item.slot || !CHARACTER_SLOTS.includes(slot)) errors.push(item.id + ': invalid occupied slot');
    }
    for (const rule of item.occludes ?? []) {
      if (rule.slot === item.slot || !CHARACTER_SLOTS.includes(rule.slot) || !rule.passes.length ||
        rule.passes.some((pass) => !CHARACTER_PASSES.includes(pass))) errors.push(item.id + ': invalid occlusion rule');
    }
  }

  const owners = new Map<string, string>();
  for (const npc of catalog.npcs) {
    for (const key of new Set([npc.id, npc.characterId, ...(npc.aliases ?? [])])) {
      if (!key.trim() || owners.has(key)) errors.push(npc.id + ': invalid or ambiguous NPC reference ' + key);
      owners.set(key, npc.id);
    }
    if (!npc.views.portrait?.neutral) errors.push(npc.id + ': missing neutral portrait');
    for (const view of views) {
      const refs = npc.views[view];
      if (!refs) continue;
      if (!refs.neutral) errors.push(npc.id + '/' + view + ': missing neutral art');
      for (const [expression, id] of Object.entries(refs)) {
        const source = asset(id);
        const size = CHARACTER_CANVASES[view];
        if (!expressions.includes(expression) || !source || source.width !== size.width || source.height !== size.height) {
          errors.push(npc.id + '/' + view + '/' + expression + ': invalid fixed illustration');
        }
      }
    }
  }
  return errors;
}
