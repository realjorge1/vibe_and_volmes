import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVE_ORDER, nextMoves, type MoveSnapshot } from '../nextMoves';

/**
 * The Home grid: six tiles that never move, each one saying what is actually
 * going on, and at most one of them marked as the thing this month is about.
 */

const calm: MoveSnapshot = {
  energy: 80,
  mentalHealth: 75,
  money: 12_000,
  debt: 0,
  overdue: null,
  rival: null,
  showTonight: null,
  songInProgress: false,
  inJail: false,
};

const at = (s: MoveSnapshot, id: string) => nextMoves(s).find((m) => m.id === id)!;

test('six tiles, always in the same places', () => {
  for (const s of [calm, { ...calm, energy: 5 }, { ...calm, inJail: true }, { ...calm, showTonight: { key: 'k', name: 'The Roxy' } }]) {
    assert.deepEqual(
      nextMoves(s).map((m) => m.id),
      [...MOVE_ORDER]
    );
  }
});

test('a calm month marks nothing', () => {
  assert.equal(nextMoves(calm).filter((m) => m.now).length, 0, 'no tile is urgent enough to shout');
});

test('only one tile is ever the move', () => {
  const chaos: MoveSnapshot = {
    ...calm,
    energy: 10,
    mentalHealth: 20,
    money: -400,
    overdue: { personId: 'p', name: 'Ruth', title: 'your mom', weeks: 9, scriptId: 's' },
  };
  assert.equal(nextMoves(chaos).filter((m) => m.now).length, 1);
});

test('a show tonight beats everything', () => {
  const s: MoveSnapshot = { ...calm, energy: 10, money: -400, showTonight: { key: 'k', name: 'The Roxy' } };
  const music = at(s, 'music');
  assert.equal(music.now, true);
  assert.equal(music.title, 'Play tonight');
  assert.match(music.status, /The Roxy/);
});

test('running on empty is the move when nothing is booked', () => {
  const self = at({ ...calm, energy: 12 }, 'self');
  assert.equal(self.now, true);
  assert.match(self.status, /12% energy/);
  assert.match(at({ ...calm, energy: 12 }, 'nightlife').status, /fall asleep/);
});

test('neglect is quiet, then it is not', () => {
  const soon = at({ ...calm, overdue: { personId: 'p', name: 'Ruth', title: 'your mom', weeks: 1, scriptId: null } }, 'talk');
  assert.equal(soon.now, false);
  assert.equal(soon.title, 'Talk to your mom');

  const long = at({ ...calm, overdue: { personId: 'p', name: 'Ruth', title: 'your mom', weeks: 7, scriptId: 's' } }, 'talk');
  assert.equal(long.now, true);
  assert.equal(long.status, 'Your mom hasn’t heard from you in 7 months');
});

test('a friend is talked to by name', () => {
  const t = at({ ...calm, overdue: { personId: 'p', name: 'Dre', title: 'Dre', weeks: 1, scriptId: 's' } }, 'talk');
  assert.equal(t.title, 'Talk to Dre');
  assert.match(t.status, /Dre has something to say/);
});

test('money reads the real situation', () => {
  assert.match(at({ ...calm, money: -2_500 }, 'money').status, /−\$2\.5K in the hole/);
  assert.match(at({ ...calm, money: 1_000, debt: 30_000 }, 'money').status, /\$30K owed/);
  assert.match(at(calm, 'money').status, /\$12K in the bank/);
  assert.equal(at({ ...calm, money: -2_500 }, 'money').now, true);
});

test('the rival tile says where they are relative to you', () => {
  const close = at({ ...calm, rival: { name: 'Kairo', theirs: 12, yours: 15 } }, 'rival');
  assert.equal(close.title, 'Go after Kairo');
  assert.match(close.status, /3 places above you\. Within reach/);
  assert.equal(close.now, true, 'a rival three places up is the month');

  assert.match(at({ ...calm, rival: { name: 'Kairo', theirs: 12, yours: 40 } }, 'rival').status, /28 places above/);
  assert.match(at({ ...calm, rival: { name: 'Kairo', theirs: 20, yours: 19 } }, 'rival').status, /1 place ahead/);
  assert.match(at({ ...calm, rival: { name: 'Kairo', theirs: 9, yours: null } }, 'rival').status, /#9/);
  assert.equal(at(calm, 'rival').title, 'See who’s above you');
});

test('inside, the outside tiles are greyed with a reason, and never the move', () => {
  const jail = nextMoves({ ...calm, inJail: true, money: -9_000 });
  for (const id of ['music', 'money', 'rival', 'nightlife']) {
    const m = jail.find((x) => x.id === id)!;
    assert.equal(m.dim, true, `${id} is dimmed`);
    assert.equal(m.now, false);
    assert.ok(m.status.length > 0);
  }
  assert.equal(jail.find((m) => m.id === 'self')!.dim, false, 'you can still look after yourself');
  assert.equal(jail.find((m) => m.id === 'talk')!.dim, false, 'and people can still visit');
});

test('a song left half-made is called out', () => {
  const m = at({ ...calm, songInProgress: true }, 'music');
  assert.equal(m.title, 'Finish the song');
});
