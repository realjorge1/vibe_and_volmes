import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Person } from '../../../types/people';
import type { PlayerStats } from '../../../types/player';
import type { TalkScript } from '../../../types/talk';
import { TALK_SCRIPTS } from '../../../data/talk/scripts';
import {
  beatOf,
  leaning,
  progressLabel,
  readyChoices,
  say,
  startTalk,
  talkAvailability,
  talkOutcome,
  toneValue,
} from '../talkEngine';

/**
 * A conversation has to be worth having: what you say has to decide what
 * they say next, and how you said it has to decide how it ends. All of that
 * is pure, so all of it is checked here -- including every written script,
 * because a dead end in a script is a player stuck in a room.
 */

function person(over: Partial<Person> = {}): Person {
  return {
    id: 'p1',
    name: 'Ruth',
    role: 'parent',
    title: 'your mom',
    affinity: 20,
    traits: [],
    sinceWeek: -1,
    lastSeenWeek: 0,
    ...over,
  };
}

const STATS = { talent: 50, charisma: 50, energy: 80 } as unknown as PlayerStats;

const script: TalkScript = {
  id: 'test',
  title: 'Checking in',
  roles: ['parent'],
  place: 'cafe',
  energyCost: 8,
  cooldown: 4,
  open: 'a',
  beats: [
    {
      id: 'a',
      line: 'Are you eating?',
      choices: [
        { id: 'warm', label: 'I am, I promise.', tone: 'warm', affinity: 2, next: 'b' },
        { id: 'sharp', label: 'Don’t start.', tone: 'sharp', affinity: -3, next: 'b' },
        { id: 'gated', label: 'Let me buy the place.', tone: 'warm', minAffinity: 90 },
        {
          id: 'skilled',
          label: 'Sing them the new one.',
          tone: 'honest',
          needs: { stat: 'talent', min: 80, why: 'Not in front of them, not yet' },
        },
      ],
    },
    {
      id: 'b',
      line: 'Come Sunday.',
      choices: [{ id: 'yes', label: 'Sunday.', tone: 'warm', affinity: 4 }],
    },
  ],
};

test('what you say decides what they say next', () => {
  const p = person();
  let state = startTalk(script, p);
  assert.equal(state.beatId, 'a');
  assert.equal(state.done, false);

  state = say(script, state, 'warm');
  assert.equal(state.beatId, 'b');
  assert.equal(state.affinity, 2);
  assert.equal(state.turns.length, 1);
  assert.equal(state.done, false);

  state = say(script, state, 'yes');
  assert.equal(state.beatId, null);
  assert.equal(state.affinity, 6);
  assert.equal(state.done, true, 'a choice with nowhere to go ends it');
});

test('saying something never mutates what was on screen', () => {
  const state = startTalk(script, person());
  const next = say(script, state, 'warm');
  assert.notEqual(state, next);
  assert.equal(state.beatId, 'a');
  assert.equal(state.turns.length, 0);
});

test('a choice that is not on the beat does nothing', () => {
  const state = startTalk(script, person());
  assert.equal(say(script, state, 'nonsense'), state);
});

test('a choice pointing at a beat that does not exist ends the conversation', () => {
  const broken: TalkScript = {
    ...script,
    beats: [{ id: 'a', line: 'x', choices: [{ id: 'go', label: 'y', tone: 'cool', next: 'missing' }] }],
  };
  const after = say(broken, startTalk(broken, person()), 'go');
  assert.equal(after.done, true, 'rather than leaving the player in an empty room');
  assert.equal(beatOf(broken, after.beatId), null);
});

test('locked lines are shown, with the reason, not hidden', () => {
  const ready = readyChoices(script.beats[0].choices, person({ affinity: 20 }), STATS);
  assert.equal(ready.length, 4, 'every line is on offer');
  assert.equal(ready[0].locked, null);
  assert.match(ready[2].locked!, /not that close/i);
  assert.equal(ready[3].locked, 'Not in front of them, not yet');

  const loved = readyChoices(script.beats[0].choices, person({ affinity: 95 }), STATS);
  assert.equal(loved[2].locked, null, 'close enough now');
});

test('consequences are collected, not applied, as you go', () => {
  const withMoney: TalkScript = {
    ...script,
    beats: [
      {
        id: 'a',
        line: 'x',
        choices: [
          { id: 'pay', label: 'Here.', tone: 'warm', consequences: { moneyDelta: -500, flavorText: 'You covered it.' } },
        ],
      },
    ],
  };
  const after = say(withMoney, startTalk(withMoney, person()), 'pay');
  assert.deepEqual(after.consequences, [{ moneyDelta: -500, flavorText: 'You covered it.' }]);
});

// ─── Tone ─────────────────────────────────────────────────────────────────────

test('a tone has to carry most of the conversation to be a leaning', () => {
  assert.equal(leaning([]), null);
  assert.equal(leaning([{ tone: 'warm' }, { tone: 'warm' }, { tone: 'sharp' }]), 'warm');
  assert.equal(leaning([{ tone: 'warm' }, { tone: 'sharp' }]), null, 'half is not a leaning');
  assert.equal(leaning([{ tone: 'cool' }]), 'cool');
});

test('the same tone is not worth the same to everyone', () => {
  assert.ok(toneValue('warm', 60) > toneValue('warm', -40), 'warmth lands on someone who loves you');
  assert.ok(toneValue('sharp', 60) < toneValue('sharp', -40), 'sharpness costs most with someone close');
  assert.equal(toneValue('honest', 60), toneValue('honest', -40), 'honesty holds up either way');
  assert.ok(toneValue('cool', 60) < 0, 'being measured with someone close reads as distance');
});

test('how it ends is how you talked, not a dice roll', () => {
  const p = person({ affinity: 60 });
  let warm = startTalk(script, p);
  warm = say(script, warm, 'warm');
  warm = say(script, warm, 'yes');
  const good = talkOutcome(warm, p, 'Nova');
  assert.equal(good.mood, 'good');
  assert.equal(good.leaning, 'warm');
  assert.ok(good.affinity > 6);
  assert.ok(!good.line.includes('{'), 'every token is filled in');

  let sharp = startTalk(script, p);
  sharp = say(script, sharp, 'sharp');
  const bad = talkOutcome(sharp, p, 'Nova');
  assert.equal(bad.mood, 'bad');
  assert.ok(bad.affinity < 0);

  // Same conversation, same choices, same result. Twice.
  let again = startTalk(script, p);
  again = say(script, again, 'sharp');
  assert.deepEqual(talkOutcome(again, p, 'Nova'), bad);
});

test('walking in and straight back out is not a judgement on you', () => {
  const p = person();
  const out = talkOutcome(startTalk(script, p), p, 'Nova');
  assert.equal(out.affinity, 0);
  assert.equal(out.leaning, null);
});

// ─── Availability ─────────────────────────────────────────────────────────────

test('a conversation has to be one this person could have', () => {
  const ctx = { week: 20, energy: 80, stats: STATS };
  assert.equal(talkAvailability(script, person(), ctx).ok, true);

  const wrongRole = talkAvailability(script, person({ role: 'producer' }), ctx);
  assert.equal(wrongRole.ok, false);

  // Estrangement is a trait somebody earned, not a low number.
  const estranged = talkAvailability(script, person({ traits: ['estranged'] }), ctx);
  assert.equal(estranged.ok, false);
  assert.match(estranged.ok ? '' : estranged.reason, /cut them off/i);

  const tired = talkAvailability(script, person(), { ...ctx, energy: 2 });
  assert.equal(tired.ok, false);
  assert.match(tired.ok ? '' : tired.reason, /tired/i);

  const justHad = talkAvailability(script, person(), { ...ctx, lastPlayedWeek: 18 });
  assert.equal(justHad.ok, false, 'the cooldown holds');
  assert.equal(talkAvailability(script, person(), { ...ctx, lastPlayedWeek: 10 }).ok, true);
});

test('the progress chip counts up and stops at the end', () => {
  let state = startTalk(script, person());
  assert.equal(progressLabel(script, state), 'Checking in · 1/2');
  state = say(script, state, 'warm');
  assert.equal(progressLabel(script, state), 'Checking in · 2/2');
  state = say(script, state, 'yes');
  assert.equal(progressLabel(script, state), 'Checking in · 2/2', 'never past the end');
});

// ─── Every written script ─────────────────────────────────────────────────────

test('no written conversation can strand the player', () => {
  assert.ok(TALK_SCRIPTS.length >= 6, 'enough conversations to be a feature');
  for (const s of TALK_SCRIPTS) {
    const ids = new Set(s.beats.map((b) => b.id));
    assert.equal(ids.size, s.beats.length, `${s.id}: duplicate beat ids`);
    assert.ok(ids.has(s.open), `${s.id}: opens on a beat it does not have`);
    assert.ok(s.roles.length > 0, `${s.id}: nobody can have it`);
    assert.ok(s.energyCost > 0, `${s.id}: costs nothing to show up`);

    const reached = new Set<string>([s.open]);
    for (const beat of s.beats) {
      assert.ok(beat.line.trim().length > 0, `${s.id}/${beat.id}: they say nothing`);
      const choiceIds = new Set(beat.choices.map((c) => c.id));
      assert.equal(choiceIds.size, beat.choices.length, `${s.id}/${beat.id}: duplicate choice ids`);
      assert.ok(beat.choices.length <= 3, `${s.id}/${beat.id}: more than three replies is a list, not a choice`);
      for (const c of beat.choices) {
        assert.ok(c.label.trim().length > 0, `${s.id}/${beat.id}/${c.id}: an empty line`);
        if (c.next !== undefined) {
          assert.ok(ids.has(c.next), `${s.id}/${beat.id}/${c.id}: leads to "${c.next}", which is not a beat`);
          reached.add(c.next);
        }
      }
      // A beat with no replies has to be the end of a branch, and the engine
      // treats it as one -- but it must still be reachable (checked below).
    }
    for (const beat of s.beats) {
      assert.ok(reached.has(beat.id), `${s.id}/${beat.id}: written but unreachable`);
    }
  }
});

test('every conversation can actually be finished, from its first line', () => {
  for (const s of TALK_SCRIPTS) {
    // Walk every branch to its end, refusing to revisit a beat: a script
    // that loops forever would be a conversation nobody can leave.
    const walk = (beatId: string, seen: Set<string>): void => {
      const beat = s.beats.find((b) => b.id === beatId);
      assert.ok(beat, `${s.id}: ${beatId} is missing`);
      if (beat.choices.length === 0) return; // a clean end
      for (const c of beat.choices) {
        if (c.next === undefined) continue; // also a clean end
        assert.ok(!seen.has(c.next), `${s.id}: ${beatId} -> ${c.next} loops`);
        walk(c.next, new Set([...seen, c.next]));
      }
    };
    walk(s.open, new Set([s.open]));
  }
});

test('every conversation offers at least one line nobody is locked out of', () => {
  const nobody = person({ affinity: -10, role: 'parent' });
  const weak = { talent: 0, charisma: 0, energy: 0 } as unknown as PlayerStats;
  for (const s of TALK_SCRIPTS) {
    for (const beat of s.beats) {
      if (beat.choices.length === 0) continue;
      const open = readyChoices(beat.choices, { ...nobody, role: s.roles[0] }, weak).filter((c) => c.locked === null);
      assert.ok(open.length > 0, `${s.id}/${beat.id}: every reply is locked`);
    }
  }
});
