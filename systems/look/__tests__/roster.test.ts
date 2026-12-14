import '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER, GENRE_ICON, fighterFor } from '../../../data/roster';
import { ARCHETYPES } from '../../../data/archetypes';
import { GENRES } from '../../../data/genres';
import { illustratedPhoto } from '../illustrated';
import { lookFor } from '../portrait';
import { saveData } from '../../../database/gameRepository';
import { usePlayerStore } from '../../../store/playerStore';

test('the character select has one fighter per archetype', () => {
  assert.equal(ROSTER.length, ARCHETYPES.length);
  for (const a of ARCHETYPES) {
    assert.equal(ROSTER.filter((f) => f.archetype === a.id).length, 1, a.id);
    assert.equal(fighterFor(a.id)?.archetype, a.id);
  }
});

test('every starting story has a distinct illustrated avatar', () => {
  const photos = ROSTER.map((fighter) => illustratedPhoto(fighter.appearance)?.key);
  assert.ok(photos.every((key) => key?.startsWith('illustrated-')));
  assert.equal(new Set(photos).size, ROSTER.length);
});

test('every genre has a glyph on the sound picker', () => {
  for (const g of GENRES) assert.ok(GENRE_ICON[g.id], g.id);
});

test('the selected avatar stays visible through an era change', () => {
  const f = ROSTER[0];
  const player = { id: 'p1', gender: 'female' as const, appearance: f.appearance };
  const before = lookFor(player, null);
  assert.match(before?.photo.key ?? '', /^illustrated-/);
  assert.equal(lookFor(player, f.look)?.photo.key, before?.photo.key);
});

test('loading a career swaps its old portrait for a studio avatar and keeps career progress', () => {
  const fighter = ROSTER[0];
  saveData('player', {
    id: 'legacy', archetype: fighter.archetype, startAge: 19, money: 1234, appearance: null,
    selfie: { key: 'old-selfie', uri: 'file:///me.jpg', w: 900, h: 1200, at: 1 },
  });
  try {
    usePlayerStore.getState().loadPlayer();
    const player = usePlayerStore.getState().player;
    assert.deepEqual(player?.appearance, fighter.appearance);
    assert.equal(player?.selfie, null);
    assert.equal(player?.money, 1234);
  } finally {
    usePlayerStore.getState().reset();
  }
});
