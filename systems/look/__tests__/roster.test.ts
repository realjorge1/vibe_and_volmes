import '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER, GENRE_ICON, fighterFor } from '../../../data/roster';
import { ARCHETYPES } from '../../../data/archetypes';
import { GENRES } from '../../../data/genres';
import { faceByKey, hasLook } from '../faces';
import { lookFor } from '../portrait';

test('the character select has one fighter per archetype', () => {
  assert.equal(ROSTER.length, ARCHETYPES.length);
  for (const a of ARCHETYPES) {
    assert.equal(ROSTER.filter((f) => f.archetype === a.id).length, 1, a.id);
    assert.equal(fighterFor(a.id)?.archetype, a.id);
  }
});

test('every fighter wears a real cast face in a look that was made', () => {
  for (const f of ROSTER) {
    assert.ok(faceByKey(f.face), `${f.archetype}: ${f.face} is in the cast`);
    assert.ok(hasLook(f.face, f.look), `${f.archetype}: ${f.face} has a ${f.look} look`);
  }
  // Both genders are on the roster.
  const genders = new Set(ROSTER.map((f) => faceByKey(f.face)?.gender));
  assert.deepEqual([...genders].sort(), ['man', 'woman']);
});

test('every genre has a glyph on the sound picker', () => {
  for (const g of GENRES) assert.ok(GENRE_ICON[g.id], g.id);
});

test('the look picked at creation shows until an era picks one', () => {
  const f = ROSTER[0];
  const player = { id: 'p1', gender: 'female' as const, portraitId: f.face, selfie: null };
  const before = lookFor(player, f.look);
  assert.ok(before?.eraLook, 'the creation look is an outfit look');
  assert.equal(before?.aesthetic, f.look);
  const plain = lookFor(player, null);
  assert.equal(plain?.eraLook, false, 'no look: the plain portrait');
});
