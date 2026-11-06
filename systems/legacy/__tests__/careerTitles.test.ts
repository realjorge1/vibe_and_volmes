import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CareerFacts } from '../../../types/titles';
import { blankSnapshot } from '../../__testing__/snapshotFixture';
import { CAREER_TITLES, getCareerTitle } from '../../../data/legacy/careerTitles';
import { awardTitles, titleCollection } from '../careerTitles';

const IONICONS = JSON.parse(
  readFileSync(join(process.cwd(), 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json'), 'utf8')
) as Record<string, number>;

function facts(over: Partial<CareerFacts> = {}, life: Parameters<typeof blankSnapshot>[0] = {}): CareerFacts {
  return {
    life: blankSnapshot({ week: 200, peakFans: 40_000, partnerBond: 'dating', ...life }),
    ending: { id: 'retirement', kind: 'retired' },
    identity: 'journeyman',
    legacyTier: 'respected',
    legacyTotal: 300,
    generation: 1,
    startAge: 21,
    firstReleaseWeek: 2,
    firstSignedWeek: null,
    firstTop10Age: null,
    firstNumber1Age: null,
    diamonds: 0,
    avgCritics: 55,
    leadRoles: 0,
    halftime: false,
    ...over,
  };
}

const ids = (f: CareerFacts) => awardTitles(f).map((t) => t.id);

test('catalog: unique ids, real icons, every test runs on a plain life', () => {
  assert.ok(CAREER_TITLES.length >= 30, 'a collection worth chasing');
  assert.equal(new Set(CAREER_TITLES.map((t) => t.id)).size, CAREER_TITLES.length);
  for (const t of CAREER_TITLES) {
    assert.ok(IONICONS[t.icon] !== undefined, `${t.id}: "${t.icon}" is not an Ionicons glyph`);
    assert.ok(t.hint.length > 8 && t.blurb.length > 8, `${t.id} explains itself`);
    assert.doesNotThrow(() => t.test(facts()));
  }
  assert.deepEqual(ids(facts()), [], 'an unremarkable life earns nothing');
});

test('the titles from the brief come from real history', () => {
  assert.ok(ids(facts({ legacyTier: 'legend' })).includes('legend'));
  assert.ok(ids(facts({}, { top10s: 1, top40s: 1, releases: 6 })).includes('one-hit-wonder'));
  assert.ok(ids(facts({ identity: 'one-hit-wonder' })).includes('one-hit-wonder'), 'agrees with the ribbon');
  assert.ok(!ids(facts({}, { top10s: 1, top40s: 3, releases: 6 })).includes('one-hit-wonder'), 'other hits rule it out');
  assert.ok(ids(facts({ firstSignedWeek: 6 }, { peakFans: 900_000 })).includes('industry-plant'));
  assert.ok(!ids(facts({ firstSignedWeek: 40 }, { peakFans: 900_000 })).includes('industry-plant'), 'signing late is not a plant');
  assert.ok(ids(facts({}, { comebacks: 1 })).includes('comeback-kid'));
  assert.ok(ids(facts({ ending: { id: 'cancelled', kind: 'quit' } })).includes('cautionary-tale'));
  assert.ok(ids(facts({ ending: { id: 'died-reckless', kind: 'died' } }, { age: 27 })).includes('gone-too-soon'));
});

test('opposites never land together', () => {
  const hits = ids(facts({}, { top10s: 6, top40s: 8, releases: 20 }));
  assert.ok(hits.includes('hitmaker') && !hits.includes('one-hit-wonder'));
  const lonely = ids(facts({}, { week: 300, partnerBond: null, breakups: 0 }));
  assert.ok(lonely.includes('lone-wolf') && !lonely.includes('heartbreaker'));
  const nominee = ids(facts({}, { nominations: 6, awardsWon: 0 }));
  assert.ok(nominee.includes('always-the-nominee') && !nominee.includes('award-magnet'));
});

test('rarest first, and the collection shows what is still missing', () => {
  const earned = awardTitles(facts({ legacyTier: 'immortal', halftime: true }, { number1s: 1, comebacks: 1 }));
  assert.deepEqual(
    earned.map((t) => t.rarity),
    [...earned.map((t) => t.rarity)].sort((a, b) => ['legendary', 'rare', 'common'].indexOf(a) - ['legendary', 'rare', 'common'].indexOf(b))
  );
  const col = titleCollection({ legend: 2, 'number-one': 1 });
  assert.equal(col.have.length, 2);
  assert.equal(col.have[0].def.id, 'legend');
  assert.equal(col.have[0].count, 2);
  assert.equal(col.missing.length, CAREER_TITLES.length - 2);
  assert.ok(getCareerTitle('legend'));
});
