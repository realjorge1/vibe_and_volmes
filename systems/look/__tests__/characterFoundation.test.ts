import '../../__testing__/nativeMocks';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadData, saveData } from '../../../database/gameRepository';
import { ROSTER } from '../../../data/roster';
import { useCareerStore } from '../../../store/careerStore';
import { usePlayerStore } from '../../../store/playerStore';
import type { ArtistAppearanceV2, CharacterArtVariant, CharacterRig, CosmeticItem } from '../../../types/character';
import { weeklyArc } from '../../career/careerArcEngine';
import { emptyBundle } from '../../simulation/influenceGraph';
import { isCosmeticUnlocked } from '../cosmeticUnlocks';
import { illustratedPhoto, illustratedPhotoByKey } from '../illustrated';
import { normalizeAppearance } from '../migrateAppearance';
import { CHARACTER_CATALOG, resolveAppearance, type CharacterCatalog } from '../resolveAppearance';
import { validateCharacterCatalog } from '../validateCharacterCatalog';

test('existing appearance fixtures and career stats round-trip without a save migration', () => {
  for (const fighter of ROSTER) {
    const appearance = { ...fighter.appearance, eyewear: 'silver', pants: 'cargo', shoes: 'boots' } as const;
    const saved = { id: 'legacy-character-test', appearance, money: 177, stats: { fans: 42, energy: 50 } };
    saveData('player', saved);
    const loaded = loadData<typeof saved>('player');
    assert.deepEqual(loaded, saved);
    const normalized = normalizeAppearance(loaded?.appearance);
    assert.equal(normalized.kind, 'legacy');
    assert.deepEqual(normalized.stored, appearance);
    assert.deepEqual(normalizeAppearance(normalized.stored), normalized);
    const oldPhoto = illustratedPhoto(appearance);
    assert.ok(oldPhoto);
    assert.deepEqual(resolveAppearance(normalized.art, { view: 'full-body' }),
      resolveAppearance({ kind: 'legacy-key', key: oldPhoto.key }, { view: 'full-body' }));
    assert.deepEqual(loadData('player'), saved);
  }
});

test('historical illustrated keys keep their suffixes and pre-preset aliases resolve', () => {
  for (const key of ['illustrated-locs-plum', 'illustrated-black-locs-plum~top:hoodie~pants:cargo~silver',
    'illustrated-black-locs-plum~silver~studio']) {
    assert.ok(illustratedPhotoByKey(key));
    const result = resolveAppearance({ kind: 'legacy-key', key }, { view: 'portrait' });
    assert.equal(result.kind, 'legacy');
    if (result.kind === 'legacy') assert.equal(result.photoKey, key);
  }
  assert.equal(resolveAppearance({ kind: 'legacy-key', key: 'real1abc2def3' }, { view: 'portrait' }).kind, 'missing');
});

test('normalization preserves unsupported payloads and rejects malformed known versions', () => {
  const future = { version: 3, extra: { colors: ['gold'] } };
  const normalized = normalizeAppearance(future);
  assert.equal(normalized.kind, 'unsupported');
  assert.strictEqual(normalized.stored, future);
  assert.deepEqual(normalizeAppearance(normalized.stored), normalized);
  assert.equal(normalizeAppearance({ version: 2, rigId: 'male' }).kind, 'invalid');
  assert.equal(normalizeAppearance(null).kind, 'empty');
});

const testAppearance: ArtistAppearanceV2 = {
  version: 2, rigId: 'male', skinToneId: 'warm', equipped: { hair: 'split-hair', headwear: 'hat' },
};
const art = { kind: 'modular', appearance: testAppearance } as const;
const view = 'portrait' as const;
const bounds = { x: 29, y: 10, width: 128, height: 128 };
const variant = (layers: CharacterArtVariant['layers']): CharacterArtVariant => ({
  rigId: 'male', poseId: 'neutral', view, layers,
});
const base = variant([{ id: 'base', assetId: 'body', pass: 'body', bounds }]);
const rig: CharacterRig = {
  ...CHARACTER_CATALOG.rigs[0], skinToneIds: ['warm'],
  base: [{ ...base, skinToneId: 'warm' }, { ...base, view: 'full-body', skinToneId: 'warm' }],
};
const hair: CosmeticItem = {
  id: 'split-hair', slot: 'hair', thumbnailAssetId: 'hair-front', unlock: { kind: 'starter' },
  variants: [variant([
    { id: 'front', assetId: 'hair-front', pass: 'front-hair', bounds },
    { id: 'back', assetId: 'hair-back', pass: 'back-hair', bounds },
  ])],
};
const hat: CosmeticItem = {
  id: 'hat', slot: 'headwear', thumbnailAssetId: 'hat', unlock: { kind: 'level', minimum: 3 },
  occludes: [{ slot: 'hair', passes: ['front-hair'] }],
  variants: [variant([{ id: 'hat', pass: 'headwear', assetId: 'hat', bounds }])],
};
const catalog: CharacterCatalog = {
  rigs: [rig], cosmetics: [hair, hat],
  npcs: [{ id: 'rival-art', characterId: 'npc-1', aliases: ['account-1'], views: { portrait: { neutral: 'rival' } } }],
  assets: {
    ...Object.fromEntries(['body', 'hair-front', 'hair-back', 'hat'].map((id, index) =>
      [id, { source: index + 1, revision: 1, width: 128, height: 128 }])),
    rival: { source: 5, revision: 1, width: 768, height: 768 },
  },
};

test('catalog validates metadata, bounds, thumbnails and NPC aliases', () => {
  assert.deepEqual(validateCharacterCatalog(), []);
  assert.deepEqual(validateCharacterCatalog(catalog), []);
  const errors = validateCharacterCatalog({ ...catalog, assets: { ...catalog.assets, hat: { ...catalog.assets.hat, width: 120 } },
    npcs: [...catalog.npcs, { ...catalog.npcs[0], id: 'duplicate' }] });
  assert.ok(errors.some((error) => error.includes('invalid asset, pass, or bounds')));
  assert.ok(errors.some((error) => error.includes('ambiguous NPC reference')));
});

test('resolution orders multi-pass art, checks unlocks, and applies view and expression fallbacks', () => {
  const get = (level: number) => resolveAppearance(art, { view, expression: 'smile', unlocks: { level } }, catalog);
  const locked = get(2);
  const allowed = get(3);
  assert.equal(locked.kind, 'layers');
  assert.equal(allowed.kind, 'layers');
  if (locked.kind !== 'layers' || allowed.kind !== 'layers') return;
  assert.deepEqual(locked.layers.map((layer) => layer.pass), ['back-hair', 'body', 'front-hair']);
  assert.deepEqual(allowed.layers.map((layer) => layer.pass), ['back-hair', 'body', 'headwear']);
  assert.equal(allowed.renderKey, get(3).renderKey);
  assert.notEqual(allowed.renderKey, locked.renderKey);
  const fullBody = resolveAppearance(art, { view: 'full-body' }, catalog);
  assert.equal(fullBody.kind, 'layers');
  if (fullBody.kind === 'layers') assert.deepEqual(fullBody.layers.map((layer) => layer.pass), ['body']);
  const npc = resolveAppearance({ kind: 'npc', artId: 'account-1' }, { view, expression: 'focused' }, catalog);
  assert.equal(npc.kind, 'layers');
  assert.equal(resolveAppearance(art, { view }).kind, 'legacy');
  assert.ok(isCosmeticUnlocked({ kind: 'achievement', id: 'first-release' },
    { level: 1, achievement: new Set(['first-release']) }));
});

test('v2 normalization and cosmetic resolution leave the saved career and simulation inputs intact', () => {
  const career = { week: 9, stats: { fans: 4200, energy: 60 }, money: 2000,
    appearance: { ...testAppearance, legacyFallback: ROSTER[0].appearance } };
  const before = JSON.stringify(career);
  const normalized = normalizeAppearance(career.appearance);
  assert.equal(normalized.kind, 'modular');
  assert.deepEqual(normalizeAppearance(normalized.stored), normalized);
  assert.equal(resolveAppearance(normalized.art, { view }, catalog).kind, 'layers');
  assert.equal(resolveAppearance(normalized.art, { view }).kind, 'legacy');
  assert.equal(JSON.stringify(career), before);
});

test('the same fan trajectory yields the same career arc with different equipped cosmetics', () => {
  const playerStore = usePlayerStore.getState();
  const careerStore = useCareerStore.getState();
  const run = (eyewear: 'shades' | 'silver') => {
    careerStore.reset();
    playerStore.createPlayer({
      artistName: 'Arc', realName: 'Arc Tester', gender: 'female', genre: 'pop',
      city: 'lagos', archetype: ROSTER[0].archetype, startAge: 20,
      appearance: { ...ROSTER[0].appearance, eyewear },
    });
    return [500, 18_000, 80_000, 1_050_000].map((fans, index) => {
      playerStore.setStatDirect('fans', fans);
      const bundle = emptyBundle();
      weeklyArc(bundle, index + 2);
      return { arc: useCareerStore.getState().arc, bundle };
    });
  };
  try {
    const shades = run('shades');
    assert.equal(shades.at(-1)?.arc.phase, 'peak');
    assert.deepEqual(run('silver'), shades);
  } finally {
    playerStore.reset();
    careerStore.reset();
  }
});
