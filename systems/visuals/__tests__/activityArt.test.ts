import '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIFE_ACTIVITIES } from '../../../data/life/lifeActions';
import { activityPhoto, studioMicPhoto } from '../activityArt';

test('every life activity has a picture, and no two in a row share one', () => {
  const seen = new Map<string, string>();
  for (const a of LIFE_ACTIVITIES) {
    const photo = activityPhoto(a.id);
    assert.ok(photo, `${a.id} has a picture`);
    const key = `${a.category}:${photo.key}`;
    assert.equal(seen.get(key), undefined, `${a.id} shares ${photo.key} with ${seen.get(key)}`);
    seen.set(key, a.id);
  }
});

test('the Studio shows its hand-picked mic, not whatever the tag lands on', () => {
  const mic = studioMicPhoto();
  assert.equal(mic.key, 'yk7e1j6040');
  assert.ok(mic.tags.includes('mic'));
});

test('the picture is stable', () => {
  const first = LIFE_ACTIVITIES[0];
  assert.equal(activityPhoto(first.id)?.key, activityPhoto(first.id)?.key);
  assert.equal(activityPhoto('no-such-activity'), null);
});
