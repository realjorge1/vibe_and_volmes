import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Nomination } from '../../../types/calendar';
import { arrivals } from '../arrivals';

const nom = (label: string, names: string[], withPlayer = false): Nomination => ({
  category: 'song-of-the-year',
  label,
  nominees: [
    ...names.map((name) => ({ name, npcId: `id-${name}`, isPlayer: false, score: 50 })),
    ...(withPlayer ? [{ name: 'Nova Kay', isPlayer: true, score: 60 }] : []),
  ],
});

const FANS: Record<string, number> = { Kairo: 9_000_000, Lux: 40_000_000, Mara: 2_000_000, Dee: 500_000 };
const fansOf = (_id: string | undefined, name: string) => FANS[name] ?? 0;

test('your competition walks in first, then the biggest names', () => {
  const s = arrivals(
    [nom('Song of the Year', ['Kairo', 'Lux'], true), nom('Best Live Act', ['Lux', 'Mara', 'Dee']), nom('Best New Artist', ['Kairo', 'Dee'], true)],
    fansOf
  );
  assert.deepEqual(s.yours, ['Song of the Year', 'Best New Artist']);
  assert.equal(s.categories, 3);
  assert.equal(s.arrivals[0].name, 'Kairo', 'up against you twice');
  assert.deepEqual(s.arrivals[0].against, ['Song of the Year', 'Best New Artist']);
  assert.deepEqual(
    s.arrivals.map((a) => a.name),
    ['Kairo', 'Lux', 'Dee', 'Mara']
  );
  assert.deepEqual(s.arrivals.find((a) => a.name === 'Lux')!.categories, ['Song of the Year', 'Best Live Act']);
});

test('the artist is never on their own guest list, and nobody arrives twice', () => {
  const s = arrivals([nom('A', ['Kairo'], true), nom('B', ['Kairo'], true)], fansOf);
  assert.equal(s.arrivals.length, 1);
  assert.ok(!s.arrivals.some((a) => a.name === 'Nova Kay'));
});

test('a night with no nominations for you still has arrivals, none against you', () => {
  const s = arrivals([nom('A', ['Kairo', 'Lux'])], fansOf);
  assert.deepEqual(s.yours, []);
  assert.ok(s.arrivals.every((a) => a.against.length === 0));
  assert.equal(s.arrivals[0].name, 'Lux', 'then it is simply the biggest name first');
});
