import { resetAllStores } from '../../__testing__/resetStores';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { usePlayerStore } from '../../../store/playerStore';
import { useGameStore } from '../../../store/gameStore';
import { useLiveStore } from '../../../store/liveStore';
import { usePeopleStore } from '../../../store/peopleStore';
import { useTalkStore } from '../../../store/talkStore';
import { initializeFirstWeek } from '../../weekEngine';
import { getScript } from '../../../data/talk/scripts';
import { say } from '../talkEngine';
import { beginTalk, clearTalkSession, finishTalk, openTalks, talksWith } from '../talkActions';

/**
 * A conversation against the real game: the energy, the relationship, the
 * story line, the record, the cooldown. The engine is covered on its own;
 * this is the wiring.
 */

function start(): void {
  resetAllStores();
  clearTalkSession();
  usePlayerStore.getState().createPlayer({
    artistName: 'Rio Vance',
    realName: 'Rio Vance',
    gender: 'male',
    genre: 'r&b',
    city: 'atlanta',
    archetype: 'church-singer',
    startAge: 22,
  });
  useGameStore.getState().startGame();
  initializeFirstWeek();
  useLiveStore.getState().setEnergyUpdatedAt(Date.now());
  usePlayerStore.getState().setStatDirect('energy', 100);
}

beforeEach(() => start());

function aParent() {
  const p = usePeopleStore.getState().people.find((x) => x.role === 'parent');
  assert.ok(p, 'a new career comes with family');
  return p!;
}

test('a parent has conversations on offer from the first month', () => {
  const parent = aParent();
  assert.ok(talksWith(parent).length > 0);
  assert.ok(openTalks(parent).some((s) => s.id === 'are-you-eating'));
});

test('walking in costs the energy once, however many times the screen opens', () => {
  const parent = aParent();
  const energy = () => usePlayerStore.getState().player!.stats.energy;
  const before = energy();
  const first = beginTalk(parent.id, 'are-you-eating');
  assert.equal(first.ok, true);
  const cost = getScript('are-you-eating')!.energyCost;
  assert.equal(before - energy(), cost);

  // The screen remounts: same conversation, no second charge.
  const again = beginTalk(parent.id, 'are-you-eating');
  assert.equal(again.ok, true);
  assert.equal(before - energy(), cost, 'not charged twice');
});

test('finishing pays out through the real game, and the cooldown holds', () => {
  const parent = aParent();
  const script = getScript('are-you-eating')!;
  const opened = beginTalk(parent.id, script.id);
  assert.ok(opened.ok);
  if (!opened.ok) return;

  // Honest, then accept Sunday: a good conversation.
  let state = say(script, opened.state, 'truth');
  state = say(script, state, 'accept');
  assert.equal(state.done, true);

  const affinityBefore = aParent().affinity;
  const mentalBefore = usePlayerStore.getState().player!.stats.mentalHealth;
  const result = finishTalk(script, state);

  assert.equal(result.outcome.mood, 'good');
  assert.ok(aParent().affinity > affinityBefore, 'they feel closer to you');
  assert.ok(usePlayerStore.getState().player!.stats.mentalHealth >= mentalBefore, 'Sunday at home helped');
  assert.equal(aParent().lastSeenWeek, useGameStore.getState().week, 'you made time for them');
  assert.ok(result.effects.some((e) => e.includes('Sunday')), 'the consequence line is filled in');
  assert.ok(!result.effects.some((e) => e.includes('{')), 'no raw tokens');

  const record = useTalkStore.getState().history[0];
  assert.equal(record.scriptId, script.id);
  assert.equal(record.mood, 'good');

  // The same conversation, same month: it already happened.
  const repeat = beginTalk(parent.id, script.id);
  assert.equal(repeat.ok, false);
  assert.ok(!openTalks(aParent()).some((s) => s.id === script.id));
});

test('a talk that goes badly costs you with them', () => {
  const parent = aParent();
  const script = getScript('are-you-eating')!;
  const opened = beginTalk(parent.id, script.id);
  if (!opened.ok) return assert.fail(opened.reason);
  let state = say(script, opened.state, 'snap');
  state = say(script, state, 'double');
  const before = aParent().affinity;
  const result = finishTalk(script, state);
  assert.equal(result.outcome.mood, 'bad');
  assert.ok(aParent().affinity < before);
});

test('too tired to get into it', () => {
  usePlayerStore.getState().setStatDirect('energy', 1);
  const result = beginTalk(aParent().id, 'are-you-eating');
  assert.equal(result.ok, false);
});
