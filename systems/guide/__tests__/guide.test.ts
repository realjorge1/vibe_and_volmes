import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUSINESS_FANS, revealsDue, type DisclosureFacts } from '../disclosure';
import { hintFor, type HintFacts, type HintScreen } from '../hints';
import { HINTS } from '../../../data/guide/hints';

const IONICONS = JSON.parse(
  readFileSync(join(process.cwd(), 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json'), 'utf8')
) as Record<string, number>;

function facts(over: Partial<DisclosureFacts> = {}): DisclosureFacts {
  return {
    fans: 120,
    hasContract: false,
    pastContracts: 0,
    labelOffers: 0,
    crossoverOffers: 0,
    crossoverDeals: 0,
    activeControversies: 0,
    interviewPending: false,
    onTour: false,
    toursDone: 0,
    rivals: 0,
    ownsLabel: false,
    ventures: 0,
    canStartLabel: false,
    canStartVenture: false,
    mogulEnabled: true,
    ...over,
  };
}

test('a brand-new career sees only the Overview', () => {
  assert.deepEqual(revealsDue(facts()), []);
});

test('Business appears the first time there is business to do', () => {
  for (const over of [
    { labelOffers: 1 },
    { activeControversies: 1 },
    { interviewPending: true },
    { crossoverOffers: 1 },
    { rivals: 1 },
    { hasContract: true },
    { fans: BUSINESS_FANS },
  ] as Partial<DisclosureFacts>[]) {
    assert.ok(revealsDue(facts(over)).includes('business'), JSON.stringify(over));
  }
  assert.ok(!revealsDue(facts({ fans: BUSINESS_FANS - 1 })).includes('business'));
});

test('Mogul appears once a label or a business is within reach, or already owned', () => {
  assert.ok(!revealsDue(facts({ fans: 50_000 })).includes('mogul'));
  assert.ok(revealsDue(facts({ canStartLabel: true })).includes('mogul'));
  assert.ok(revealsDue(facts({ canStartVenture: true })).includes('mogul'));
  assert.ok(revealsDue(facts({ ownsLabel: true })).includes('mogul'));
});

const hf = (over: Partial<HintFacts> = {}): HintFacts => ({ week: 1, releases: 0, pendingCount: 2, newReveals: [], ...over });

test('hints: one per screen, the first that applies, never again once closed', () => {
  assert.equal(new Set(HINTS.map((h) => h.id)).size, HINTS.length);
  for (const h of HINTS) assert.ok(IONICONS[h.icon] !== undefined, `${h.id}: "${h.icon}" is not an Ionicons glyph`);
  assert.equal(hintFor('deck', hf(), [], HINTS)?.id, 'deck-decide');
  assert.equal(hintFor('deck', hf({ pendingCount: 0 }), [], HINTS)?.id, 'deck-advance');
  assert.equal(hintFor('deck', hf({ pendingCount: 0 }), ['deck-advance'], HINTS), null, 'closed is closed; nothing else applies in week 1');
  assert.equal(hintFor('deck', hf({ week: 4, pendingCount: 0 }), ['deck-advance'], HINTS)?.id, 'deck-first-song');
  assert.equal(hintFor('studio', hf({ releases: 3, week: 200 }), [], HINTS), null, 'a veteran is not told how the studio works');
  assert.equal(hintFor('empire', hf({ week: 30, newReveals: ['business'] }), [], HINTS)?.id, 'empire-business');
  assert.equal(hintFor('empire', hf({ week: 30 }), [], HINTS), null);
});

test('the first five weeks: every screen has at most one hint, and the Deck walks the player through', () => {
  const screens: HintScreen[] = ['deck', 'studio', 'life', 'empire', 'story', 'you'];
  const seen: string[] = [];
  for (let week = 1; week <= 5; week++) {
    for (const pendingCount of [2, 0]) {
      for (const s of screens) {
        const h = hintFor(s, hf({ week, pendingCount }), seen, HINTS);
        if (h) {
          assert.equal(h.screen, s);
          seen.push(h.id); // the player closes it
        }
      }
    }
  }
  for (const id of ['deck-decide', 'deck-advance', 'studio-first', 'life-first', 'empire-first']) {
    assert.ok(seen.includes(id), `${id} shows in the first five weeks`);
  }
});

test('with mogulEmpire off, the late game is never revealed', () => {
  // The flag arrives as a FACT rather than a config read, so this module
  // stays pure. Every route into the Mogul section goes through its reveal,
  // so this one false takes the whole late game out of a build.
  for (const over of [
    { ownsLabel: true },
    { ventures: 2 },
    { canStartLabel: true },
    { canStartVenture: true },
  ] as Partial<DisclosureFacts>[]) {
    assert.ok(revealsDue(facts({ ...over, mogulEnabled: true })).includes('mogul'));
    assert.ok(
      !revealsDue(facts({ ...over, mogulEnabled: false })).includes('mogul'),
      JSON.stringify(over)
    );
  }
});
