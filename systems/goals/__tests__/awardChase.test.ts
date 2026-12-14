import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AwardCategoryId, AwardsState } from '../../../types/calendar';
import {
  CATEGORY_ORDER,
  fameScore,
  nominate,
  type AwardContext,
  type NpcCandidate,
} from '../../calendar/awardsEngine';
import { chaseFor, closestChase, fansForFame, nominationBar, peakNeeded } from '../awardChase';

/**
 * The goal card's one promise: meet every line on it and nomination day
 * puts your name on the list. These tests hold it to that against the real
 * `nominate`, so the card and the envelope cannot drift apart.
 */

let seed = 7;
const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

function world(n = 40): NpcCandidate[] {
  const stages = ['undiscovered', 'rising', 'established', 'star', 'legend'];
  return Array.from({ length: n }, (_, i) => ({
    npcId: `n${i}`,
    name: `Artist ${String(i).padStart(2, '0')}`,
    genre: i % 3 === 0 ? 'pop' : i % 3 === 1 ? 'hiphop' : 'rnb',
    followers: Math.round(1_000 * Math.pow(10, 1 + rnd() * 4.5)),
    talent: 30 + rnd() * 65,
    marketability: 30 + rnd() * 65,
    influence: 30 + rnd() * 65,
    momentum: -30 + rnd() * 80,
    stage: stages[i % stages.length],
    work: `Work ${i}`,
  }));
}

function ctx(over: Partial<AwardContext> = {}): AwardContext {
  return {
    playerName: 'Nova Kay',
    careerYear: 1,
    genreLabel: 'Pop',
    fans: 40_000,
    reputation: 40,
    industryRespect: 30,
    charisma: 45,
    vocalSkill: 50,
    songs: [{ title: 'Paper Hearts', critics: 55, peak: 34, viral: false }],
    bestShow: 60,
    showsThisYear: 2,
    hadBestNew: false,
    ...over,
  };
}

const NO_NOISE = () => 0.5;
const nominated = (id: AwardCategoryId, c: AwardContext, npcs: NpcCandidate[]) =>
  nominate(c, npcs, 'pop', NO_NOISE)
    .find((n) => n.category === id)!
    .nominees.some((x) => x.isPlayer);

test('the line is the one nomination day uses', () => {
  const npcs = world();
  for (const id of CATEGORY_ORDER) {
    const c = ctx({ careerYear: 1 });
    const chase = chaseFor(id, c, npcs, 'pop');
    if (chase.appeal === null) continue;
    assert.equal(
      chase.status === 'contender',
      nominated(id, c, npcs),
      `${id}: the card said ${chase.status}, the envelope disagreed (appeal ${chase.appeal.toFixed(1)}, bar ${chase.bar.toFixed(1)})`
    );
  }
});

/** Each category's weights and flat bonus, exactly as `playerScore` has them. */
const FORMULA: Record<AwardCategoryId, { weights: number; bonus: number }> = {
  'song-of-the-year': { weights: 0.97, bonus: 0 },
  'artist-of-the-year': { weights: 1, bonus: 0 },
  'best-new-artist': { weights: 1, bonus: 8 },
  'best-genre': { weights: 1, bonus: 0 },
  'live-act': { weights: 1, bonus: 0 },
};

test('meet every line on the card and you are nominated — in every category, in many worlds', () => {
  let checked = 0;
  for (let w = 0; w < 12; w++) {
    const npcs = world(30 + w * 3);
    for (const id of CATEGORY_ORDER) {
      const bar = nominationBar(id, npcs, 'pop');
      const { weights, bonus } = FORMULA[id];
      // The per-factor line, a hair over so float rounding cannot decide it.
      const each = (bar - bonus) / weights + 0.001;
      if (each > 100) continue; // out of reach: the card says so, nothing to promise
      const c = ctx({
        fans: Math.ceil(Math.pow(50_000_000, each / 100)),
        industryRespect: each,
        reputation: each,
        vocalSkill: each,
        charisma: each,
        bestShow: each,
        // A number one clears any chart line; critics sit exactly on theirs.
        songs: [{ title: 'Paper Hearts', critics: each, peak: 1, viral: false }],
      });
      const chase = chaseFor(id, c, npcs, 'pop');
      assert.ok(
        chase.requirements.every((r) => r.met),
        `${id}: set to the lines but the card shows ${chase.requirements.filter((r) => !r.met).map((r) => r.id)} unmet`
      );
      assert.equal(chase.status, 'contender', `${id}: every line met but not a contender`);
      assert.equal(nominated(id, c, npcs), true, `${id} (world ${w}): every line met, but nominate() left you off`);
      checked += 1;
    }
  }
  assert.ok(checked >= 40, `the promise was actually tested (${checked} cases)`);
});

test('the card never calls you a contender that nomination day would leave off', () => {
  // Sweep appeal through the line in small steps, in many worlds.
  for (let w = 0; w < 8; w++) {
    const npcs = world(30 + w * 5);
    const bar = nominationBar('live-act', npcs, 'pop');
    for (let d = -3; d <= 3; d += 0.25) {
      // live-act appeal = 0.7·show + 0.3·charisma: set both to the same value.
      const v = Math.max(0, Math.min(100, bar + d));
      const c = ctx({ bestShow: v, charisma: v, showsThisYear: 1 });
      const chase = chaseFor('live-act', c, npcs, 'pop');
      assert.equal(
        chase.status === 'contender',
        nominated('live-act', c, npcs),
        `world ${w}, appeal ${v.toFixed(2)} vs bar ${bar}: card and envelope disagree`
      );
    }
  }
});

test('a shut gate makes the category ineligible, whatever else is true', () => {
  const npcs = world();
  const noSongs = chaseFor('song-of-the-year', ctx({ songs: [] }), npcs, 'pop');
  assert.equal(noSongs.status, 'ineligible');
  assert.equal(noSongs.appeal, null);
  assert.equal(noSongs.requirements[0].met, false);

  const veteran = chaseFor('best-new-artist', ctx({ careerYear: 4, fans: 40_000_000 }), npcs, 'pop');
  assert.equal(veteran.status, 'ineligible', 'best new artist is a first-two-years award');

  const noShows = chaseFor('live-act', ctx({ showsThisYear: 0 }), npcs, 'pop');
  assert.equal(noShows.status, 'ineligible');
});

test('targets round up to something that actually meets them', () => {
  assert.equal(peakNeeded(55), 'Top 40', 'a 55 needs the 66 tier');
  assert.equal(peakNeeded(66), 'Top 40');
  assert.equal(peakNeeded(67), 'Top 10');
  assert.equal(peakNeeded(89), '#1');
  assert.equal(peakNeeded(10), 'Off the chart');
});

test('fame targets are real fan counts', () => {
  assert.ok(Math.abs(fameScore(fansForFame(60)) - 60) < 0.01, 'the inverse of fameScore');
  assert.equal(fansForFame(0), 0);
});

test('a short chase says how short, and points at the lever with the most to give', () => {
  const npcs = world();
  const weak = ctx({
    fans: 500,
    industryRespect: 5,
    reputation: 5,
    songs: [{ title: 'Paper Hearts', critics: 20, peak: null, viral: false }],
  });
  const chase = chaseFor('song-of-the-year', weak, npcs, 'pop');
  assert.equal(chase.status, 'short');
  assert.match(chase.summary, /\d+ points? short/);
  // Critics weighs half the song score: with everything low, it has the most to give.
  assert.match(chase.summary, /Critics/);
  assert.ok(chase.met < chase.total);
});

test('once nominations are out, the card says so', () => {
  const npcs = world();
  const awards = (withPlayer: boolean): AwardsState => ({
    year: 1,
    show: 'The Meridians',
    nominations: [
      {
        category: 'live-act',
        label: 'Best Live Act',
        nominees: [{ name: withPlayer ? 'Nova Kay' : 'Someone', isPlayer: withPlayer, score: 70 }],
      },
    ],
    campaign: 0,
    results: null,
    attended: false,
    resolved: false,
    redCarpet: null,
  });
  assert.equal(chaseFor('live-act', ctx(), npcs, 'pop', awards(true)).status, 'nominated');
  assert.equal(chaseFor('live-act', ctx(), npcs, 'pop', awards(false)).status, 'missed');
});

test('a tiny field means everyone eligible gets in', () => {
  assert.equal(nominationBar('best-genre', world(4), 'pop'), 0);
});

test('the game picks the closest race when the artist has not picked one', () => {
  const npcs = world();
  // A live monster with no real songs: the live act is the obvious race.
  const c = ctx({ bestShow: 99, charisma: 95, showsThisYear: 6 });
  const pick = closestChase(c, npcs, 'pop');
  assert.notEqual(pick.status, 'ineligible');
  const all = CATEGORY_ORDER.map((id) => chaseFor(id, c, npcs, 'pop')).filter((x) => x.appeal !== null);
  const bestRatio = Math.max(...all.map((x) => x.appeal! / Math.max(1, x.bar)));
  assert.ok(Math.abs(pick.appeal! / Math.max(1, pick.bar) - bestRatio) < 1e-9);
});
