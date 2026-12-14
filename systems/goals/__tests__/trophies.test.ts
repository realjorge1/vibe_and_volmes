import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AwardRecord, FestivalRecord } from '../../../types/calendar';
import type { Track } from '../../../types/music';
import type { ChartRun } from '../../../types/billboard';
import { buildShelf, shelvesByYear } from '../trophies';

/**
 * The trophy room tells the true story of every item on the wall, from the
 * records the game already keeps. No filler, no "your hard work".
 */

const award = (year: number, won: boolean, over: Partial<AwardRecord> = {}): AwardRecord => ({
  year,
  category: 'song-of-the-year',
  label: 'Song of the Year',
  won,
  work: 'Paper Hearts',
  ...over,
});

const run = (over: Partial<ChartRun>): ChartRun => ({
  trackId: 't1',
  title: 'Paper Hearts',
  positions: [12, 4, 1, 1, 3],
  weeks: [13, 14, 15, 16, 17],
  peak: 1,
  weeksOn: 5,
  weeksTopTen: 4,
  debutWeek: 13,
  debutPosition: 12,
  current: 3,
  ...over,
});

const input = (over: Partial<Parameters<typeof buildShelf>[0]> = {}) => ({
  awards: [],
  festivals: [],
  runs: [],
  discography: [],
  show: 'The Meridians',
  ...over,
});

test('the numbers across the top count what was really earned', () => {
  const shelf = buildShelf(
    input({
      awards: [award(1, false), award(2, false), award(3, true), award(3, false, { category: 'live-act', label: 'Best Live Act' })],
      runs: [run({}), run({ trackId: 't2', title: 'Second', peak: 7, positions: [20, 7], weeksTopTen: 1 })],
    })
  );
  assert.equal(shelf.wins, 1);
  assert.equal(shelf.nominations, 4);
  assert.equal(shelf.shows, 3, 'three different years in the room');
  assert.equal(shelf.numberOnes, 1);
});

test('an award tells the story of every nomination before it', () => {
  const shelf = buildShelf(input({ awards: [award(1, false), award(2, false), award(3, true)] }));
  const win = shelf.trophies.find((t) => t.kind === 'award')!;
  assert.match(win.story, /3rd nomination\. First win\./);
  assert.match(win.story, /“Paper Hearts”/);
  assert.match(win.story, /The Meridians/);

  const first = buildShelf(input({ awards: [award(1, true)] })).trophies[0];
  assert.match(first.story, /First nomination, first win/);

  const nom = shelf.trophies.find((t) => t.year === 2)!;
  assert.equal(nom.kind, 'nomination');
  assert.match(nom.story, /2nd time on the list/);
});

test('number ones and top tens come from the real chart runs', () => {
  const shelf = buildShelf(
    input({ runs: [run({}), run({ trackId: 't2', title: 'Second', peak: 7, positions: [20, 7], weeksTopTen: 1 }), run({ trackId: 't3', peak: 40 })] })
  );
  const no1 = shelf.trophies.find((t) => t.kind === 'number-one')!;
  assert.match(no1.story, /held it for 2 weeks/);
  assert.match(no1.story, /came in at 12/);
  const top = shelf.trophies.find((t) => t.kind === 'top-ten')!;
  assert.match(top.title, /peaked at 7/);
  assert.equal(shelf.trophies.filter((t) => t.sub === 'Paper Hearts' && t.kind === 'top-ten').length, 0);
  assert.equal(shelf.trophies.length, 2, 'a peak of 40 is not a trophy');
});

test('plaques read the way the industry says them', () => {
  const track = (level: 'gold' | 'platinum' | 'diamond', multiple: number) =>
    ({ id: `${level}${multiple}`, title: 'Paper Hearts', totalStreams: 9_000_000, cert: { level, multiple, week: 20 } }) as unknown as Track;
  const shelf = buildShelf(input({ discography: [track('platinum', 3), track('gold', 1), track('diamond', 1)] }));
  assert.deepEqual(
    shelf.trophies.map((t) => t.title).sort(),
    ['3× Platinum', 'Diamond', 'Gold']
  );
  assert.equal(shelf.plaques, 3);
});

test('festival slots are trophies too, ranked by the billing', () => {
  const fest = (slot: FestivalRecord['slot']): FestivalRecord => ({ year: 2, name: 'Sundown', slot, score: 81 });
  const shelf = buildShelf(input({ festivals: [fest('headliner'), fest('undercard')] }));
  const head = shelf.trophies.find((t) => t.title.startsWith('Headliner'))!;
  assert.equal(head.tier, 'gold');
  assert.match(head.story, /81 out of 100/);
});

test('one shelf per year, newest first, the biggest things first on each', () => {
  const shelf = buildShelf(
    input({
      awards: [award(1, false), award(3, true)],
      runs: [run({ debutWeek: 30 })],
    })
  );
  const years = shelvesByYear(shelf.trophies);
  assert.deepEqual(years.map((y) => y.year), [3, 1]);
  assert.equal(years[0].items[0].kind, 'award', 'a win leads its year');
});

test('an empty career has an empty wall, not a broken one', () => {
  const shelf = buildShelf(input());
  assert.equal(shelf.trophies.length, 0);
  assert.equal(shelf.wins, 0);
  assert.deepEqual(shelvesByYear([]), []);
});
