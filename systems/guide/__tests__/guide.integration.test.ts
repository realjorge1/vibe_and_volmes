import { resetFakeDb } from '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { usePlayerStore } from '../../../store/playerStore';
import { useGameStore } from '../../../store/gameStore';
import { useGuideStore } from '../../../store/guideStore';
import { useLabelStore } from '../../../store/labelStore';
import { initializeFirstWeek, runWeekTransition } from '../../weekEngine';
import { retireCareer } from '../../legacy/retirement';
import { syncDisclosure } from '../sync';
import { saveData } from '../../../database/gameRepository';

function start(): void {
  resetFakeDb();
  if (usePlayerStore.getState().player) retireCareer();
  usePlayerStore.getState().createPlayer({
    artistName: 'First Timer',
    realName: 'First Timer',
    gender: 'male',
    genre: 'hip-hop',
    city: 'atlanta',
    archetype: 'indie-dreamer',
    startAge: 19,
  });
  useGameStore.getState().startGame();
  initializeFirstWeek();
}

test('a new career grows into Empire: no Mogul in the first five weeks, Business once a label calls', () => {
  start();
  for (let w = 0; w < 5; w++) {
    syncDisclosure();
    runWeekTransition([], []);
  }
  syncDisclosure();
  const revealed = useGuideStore.getState().revealed;
  assert.equal(revealed.mogul, undefined, 'nothing to build a label with yet');

  useLabelStore.getState().addOffer({
    id: 'offer-test',
    labelId: useLabelStore.getState().offers[0]?.labelId ?? 'apex',
    kind: 'recording',
    terms: { advance: 10_000, royaltyPct: 15, durationWeeks: 48, releaseQuota: 3, creativeControl: 50, ownsMasters: false },
    createdWeek: 6,
    expiresWeek: 9,
    rationale: 'We hear something.',
  } as never);
  const fresh = syncDisclosure();
  assert.ok(useGuideStore.getState().revealed.business !== undefined, 'the first label offer opens Business');
  if (revealed.business === undefined) assert.deepEqual(fresh, ['business'], 'and it is announced as new');

  // Declining the offer doesn't hide it again.
  useLabelStore.getState().removeOffer('offer-test');
  syncDisclosure();
  assert.ok(useGuideStore.getState().revealed.business !== undefined, 'reveals stay');
});

test('a save from before the guide existed gets its reveals quietly, not as "new"', () => {
  start();
  for (let w = 0; w < 3; w++) runWeekTransition([], []);
  useLabelStore.getState().addOffer({
    id: 'offer-old',
    labelId: 'apex',
    kind: 'recording',
    terms: { advance: 1, royaltyPct: 15, durationWeeks: 48, releaseQuota: 3, creativeControl: 50, ownsMasters: false },
    createdWeek: 3,
    expiresWeek: 9,
    rationale: '',
  } as never);
  // As if this save predates the guide: nothing stored under its key.
  saveData('guide', null);
  useGuideStore.getState().reset();
  useGuideStore.getState().load();
  const fresh = syncDisclosure();
  assert.deepEqual(fresh, [], 'nothing announced');
  assert.equal(useGuideStore.getState().revealed.business, 0, 'recorded as already there');
});
