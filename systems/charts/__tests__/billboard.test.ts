import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ChartBoard, ChartRow } from '../../../types/calendar';
import type { ChartEntry } from '../../../types/music';
import {
  allRuns,
  careerChartLine,
  chartHeadline,
  chartRun,
  gain,
  honors,
  mine,
  placementPoints,
  readArtistChart,
  readChart,
  runSummary,
} from '../billboard';
import { deepScore } from '../chartBoard';
import { CHART_ENTRY_SCORE } from '../chartEngine';

/**
 * The chart as the player reads it: the marks beside a row, the honours a
 * week hands out, the artists table and a record's whole run. All of it is
 * derived, so all of it is covered here rather than inside a screen.
 */

function row(partial: Partial<ChartRow> & { pos: number }): ChartRow {
  return {
    title: `Song ${partial.pos}`,
    artist: `Artist ${partial.pos}`,
    isPlayer: false,
    isRival: false,
    lastPos: partial.pos,
    peak: partial.pos,
    weeksOn: 4,
    ...partial,
  };
}

function board(rows: ChartRow[]): ChartBoard {
  return { week: 20, rows };
}

test('the marks beside a row say why the row is worth looking at', () => {
  const rows = readChart(
    board([
      row({ pos: 1, lastPos: 3, peak: 3, weeksOn: 6, title: 'Crown', artist: 'You', isPlayer: true, trackId: 't1' }),
      // The highest record that was not here last week.
      row({ pos: 4, lastPos: null, weeksOn: 1, title: 'Fresh', npcSongId: 'n4' }),
      // A big climb: 30 places.
      row({ pos: 12, lastPos: 42, peak: 12, weeksOn: 5, npcSongId: 'n12' }),
      // Not on last week, but it has been on before.
      row({ pos: 30, lastPos: null, weeksOn: 9, npcSongId: 'n30' }),
      row({ pos: 40, lastPos: 38, peak: 20, weeksOn: 12, isRival: true, npcSongId: 'n40' }),
    ])
  );

  const at = (rank: number) => rows.find((r) => r.rank === rank)!;
  assert.ok(at(1).bullets.includes('top'));
  assert.ok(at(1).bullets.includes('new-peak'), 'number one from three is a new peak');
  assert.deepEqual(at(4).bullets, ['hot-shot-debut']);
  assert.ok(at(12).bullets.includes('greatest-gainer'));
  assert.ok(at(30).bullets.includes('reentry'), 'back after falling off, not a debut');
  assert.ok(!at(30).bullets.includes('new'));
  assert.ok(at(40).bullets.includes('rival'));
});

test('only one record a week is the highest new entry', () => {
  const rows = readChart(
    board([
      row({ pos: 5, lastPos: null, weeksOn: 1, npcSongId: 'a' }),
      row({ pos: 9, lastPos: null, weeksOn: 1, npcSongId: 'b' }),
      row({ pos: 50, lastPos: null, weeksOn: 1, npcSongId: 'c' }),
    ])
  );
  assert.deepEqual(
    rows.map((r) => r.bullets),
    [['hot-shot-debut'], ['new'], ['new']]
  );
});

test('a debut is not announced as a new peak', () => {
  const rows = readChart(board([row({ pos: 2, lastPos: null, weeksOn: 1, npcSongId: 'a' })]));
  assert.ok(!rows[0].bullets.includes('new-peak'));
});

test('the four honours of the week', () => {
  const rows = readChart(
    board([
      row({ pos: 1, lastPos: 1, peak: 1, npcSongId: 'one' }),
      row({ pos: 7, lastPos: null, weeksOn: 1, npcSongId: 'debut' }),
      row({ pos: 11, lastPos: 44, peak: 11, npcSongId: 'gainer' }),
      row({ pos: 60, lastPos: 12, peak: 12, npcSongId: 'faller' }),
    ])
  );
  const h = honors(rows);
  assert.equal(h.numberOne?.npcSongId, 'one');
  assert.equal(h.hotShotDebut?.npcSongId, 'debut');
  assert.equal(h.greatestGainer?.npcSongId, 'gainer');
  assert.equal(h.biggestFall?.npcSongId, 'faller');
  assert.equal(gain(60, 12), -48);
  assert.equal(gain(60, null), 0);
});

test('an empty week has no honours and says so', () => {
  assert.deepEqual(readChart(null), []);
  assert.equal(chartHeadline([]), 'Nothing of yours on the chart this week.');
  const h = honors([]);
  assert.equal(h.numberOne, null);
  assert.equal(h.greatestGainer, null);
});

test('the headline leads with the loudest true thing', () => {
  const head = (r: Partial<ChartRow> & { pos: number }) =>
    chartHeadline(readChart(board([row({ isPlayer: true, trackId: 't', ...r })])));

  assert.match(head({ pos: 1, lastPos: 4, peak: 4 }), /number one/i);
  assert.match(head({ pos: 6, lastPos: 22, peak: 22 }), /top ten/i);
  assert.match(head({ pos: 14, lastPos: null, weeksOn: 1 }), /highest new entry/i);
  assert.match(head({ pos: 20, lastPos: 38, peak: 20, weeksOn: 8 }), /biggest jump/i);
  assert.match(head({ pos: 70, lastPos: 40, peak: 40, weeksOn: 8 }), /fell 30/i);

  // A real climb, with somebody else owning the week's best one.
  const shared = readChart(
    board([
      row({ pos: 2, lastPos: 60, peak: 2, weeksOn: 4, npcSongId: 'rocket' }),
      // Peaked higher than this once, so the climb is the only news.
      row({ pos: 20, lastPos: 38, peak: 15, weeksOn: 8, isPlayer: true, trackId: 't' }),
    ])
  );
  assert.match(chartHeadline(shared), /climbed 18 to 20/i);
});

test('a nudge is not the headline, even when it is the week’s best climb', () => {
  // One row on the board, so it IS the greatest gainer -- by three places.
  const rows = readChart(board([row({ pos: 30, lastPos: 33, peak: 20, weeksOn: 8, isPlayer: true, trackId: 't' })]));
  assert.ok(rows[0].bullets.includes('greatest-gainer'), 'the mark is still true');
  assert.match(chartHeadline(rows), /holds at 30/i, 'but the week is not about it');
});

test('the headline counts the records when there are several', () => {
  const rows = readChart(
    board([
      row({ pos: 18, lastPos: 19, peak: 12, weeksOn: 9, isPlayer: true, trackId: 'a' }),
      row({ pos: 44, lastPos: 45, peak: 30, weeksOn: 9, isPlayer: true, trackId: 'b' }),
      row({ pos: 50, lastPos: 50, npcSongId: 'x' }),
    ])
  );
  assert.equal(mine(rows).length, 2);
  assert.match(chartHeadline(rows), /2 of yours/);
});

test('chart points pull toward the top of the chart', () => {
  assert.equal(placementPoints(1), 100);
  assert.ok(placementPoints(10) > placementPoints(50) * 2, 'a top ten is worth far more than a fifty');
  assert.ok(placementPoints(10) < placementPoints(1) * 10, 'ten mid records do not out-weigh a number one');
  assert.equal(placementPoints(0), 0);
  assert.equal(placementPoints(101), 0);
});

test('the artists table is built from the chart, so the two cannot disagree', () => {
  const rows = readChart(
    board([
      row({ pos: 1, artist: 'You', isPlayer: true, trackId: 't1', title: 'Crown' }),
      row({ pos: 20, artist: 'You', isPlayer: true, trackId: 't2', title: 'Second' }),
      row({ pos: 2, artist: 'Kairo', npcSongId: 'k1' }),
      row({ pos: 3, artist: 'Kairo', npcSongId: 'k2' }),
      row({ pos: 90, artist: 'Quiet', npcSongId: 'q1' }),
    ])
  );
  const table = readArtistChart({
    rows,
    playerName: 'You',
    reach: new Map([
      ['Kairo', { followers: 9_000_000, npcId: 'npc-kairo' }],
      ['Dormant', { followers: 5_000_000, npcId: 'npc-dormant' }],
    ]),
    prev: [
      { key: 'a:You', rank: 4, name: 'You', points: 0, entries: 0, best: null, last: null, isPlayer: true },
    ],
  });

  assert.equal(table[0].name, 'Kairo', 'two records at 2 and 3 beat one at the top and one at twenty');
  assert.equal(table[0].entries, 2);
  assert.equal(table[0].best, 2);
  assert.equal(table[0].npcId, 'npc-kairo');

  const you = table.find((r) => r.isPlayer)!;
  assert.equal(you.rank, 2);
  assert.equal(you.last, 4, 'last week came from the previous table');

  const dormant = table.find((r) => r.name === 'Dormant')!;
  assert.ok(dormant, 'a big name with nothing out is still on the table');
  assert.equal(dormant.entries, 0);
  assert.equal(dormant.best, null);
  assert.ok(dormant.rank > you.rank, 'but below everyone who is actually charting');
  assert.deepEqual(
    table.map((r) => r.rank),
    table.map((_, i) => i + 1)
  );
});

// ─── Runs ─────────────────────────────────────────────────────────────────────

const entry = (week: number, position: number, trackId = 't1'): ChartEntry => ({
  week,
  trackId,
  trackTitle: 'Paper Hearts',
  position,
  streams: 100_000,
});

test('a run is the whole life of a record, oldest week first', () => {
  const history = [entry(14, 9), entry(11, 40), entry(13, 4), entry(12, 12)];
  const run = chartRun(history, 't1', 14)!;
  assert.deepEqual(run.positions, [40, 12, 4, 9]);
  assert.deepEqual(run.weeks, [11, 12, 13, 14]);
  assert.equal(run.peak, 4);
  assert.equal(run.weeksOn, 4);
  assert.equal(run.weeksTopTen, 2);
  assert.equal(run.debutWeek, 11);
  assert.equal(run.debutPosition, 40);
  assert.equal(run.current, 9);
});

test('a record that is off the chart has no current position', () => {
  const run = chartRun([entry(11, 40), entry(12, 60)], 't1', 20)!;
  assert.equal(run.current, null);
  assert.match(runSummary(run), /then off/);
});

test('a week written twice by a recompute counts once', () => {
  const run = chartRun([entry(11, 40), entry(11, 38)], 't1')!;
  assert.equal(run.weeksOn, 1);
});

test('no history, no run', () => {
  assert.equal(chartRun([], 't1'), null);
  assert.equal(chartRun([entry(1, 5, 'other')], 't1'), null);
  assert.equal(careerChartLine([]), null);
});

test('runs and the career line read the way an artist would say it', () => {
  const history = [entry(10, 1), entry(11, 1), entry(12, 3), entry(20, 44, 't2')];
  const runs = allRuns(history, 12);
  assert.equal(runs[0].trackId, 't1', 'best peak first');
  assert.match(runSummary(runs[0]), /Number one for 2 weeks/);
  assert.match(runSummary(runs[1]), /Peaked at 44/);
  assert.match(careerChartLine(runs)!, /1 number-one/);
  assert.match(careerChartLine([runs[1]])!, /best of 44/);
});

// ─── The cold tail ────────────────────────────────────────────────────────────

test('deep catalog can never out-rank a record that charted', () => {
  let n = 0;
  const rng = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 400; i++) {
    const followers = 100 * Math.pow(10, rng() * 7);
    const score = deepScore(followers, rng);
    assert.ok(score < CHART_ENTRY_SCORE, `deep score ${score} must stay under the entry score`);
    assert.ok(score >= 11, 'and above the cull line, or it would never fill a slot');
  }
});
