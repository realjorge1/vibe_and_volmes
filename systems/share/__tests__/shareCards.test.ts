import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Track } from '../../../types/music';
import type { CareerDossier } from '../../../types/legacy';
import { GAME_NAME, awardCard, careerCard, chartCard, endingCard, plaqueCard, wrappedCard } from '../shareCards';

const track = (over: Partial<Track> = {}): Track =>
  ({
    id: 't1',
    title: 'Neon Heart',
    totalStreams: 180_000_000,
    weeklyStreams: 2_000_000,
    peakChartPosition: 3,
    cert: { level: 'platinum', multiple: 2, week: 40 },
    ...over,
  }) as Track;

const dossier = {
  artistName: 'Nova Kay',
  weeksActive: 240,
  peakFans: 3_400_000,
  lifetimeEarnings: 12_500_000,
  identity: { label: 'cult-favorite', title: 'The Cult Favorite', blurb: 'Never the biggest.', confidence: 70 },
  legacy: { total: 540, tier: 'icon' },
} as unknown as CareerDossier;

test('every card carries the artist, the moment and the game, as an image and as text', () => {
  const cards = [
    wrappedCard(
      { year: 3, age: 24, streams: 48_200_000, fansGained: 120_000, earned: 300_000, topSong: { title: 'Neon Heart', streams: 20_000_000 }, releases: 4, bestPeak: 6, showsPlayed: 8, bestShow: 88, awardsWon: 1, nominations: 2, biggestMoment: null, rankLine: 'Top 3%.', newPeople: [], wantsMet: 4, seen: false },
      'Nova Kay'
    ),
    chartCard('Nova Kay', 'Neon Heart', 1, 120, 9_000_000),
    plaqueCard('Nova Kay', track())!,
    awardCard('Nova Kay', { year: 4, category: 'artist-of-the-year', label: 'Artist of the Year', won: true }),
    careerCard(dossier),
    endingCard(dossier, { label: 'Retired', age: 61, finalLine: 'Nova Kay retired at 61.' }, ['Hitmaker', 'Comeback Kid']),
  ];
  for (const c of cards) {
    assert.equal(c.artist, 'Nova Kay');
    assert.ok(c.headline.length > 0 && c.eyebrow.length > 0, c.kind);
    assert.ok(c.text.includes('Nova Kay') && c.text.endsWith(`— ${GAME_NAME}`), `${c.kind} text`);
    assert.match(c.fileName, /^[a-z0-9_]+$/, `${c.kind} file name is safe`);
    assert.ok(c.stats.length <= 4, `${c.kind} fits the card`);
    assert.ok(c.colors.length >= 2);
  }
  assert.equal(cards[1].headline, '#1');
  assert.equal(cards[1].eyebrow, 'NUMBER ONE');
  assert.equal(cards[2].headline, '2× Platinum');
  assert.equal(cards[2].metal, 'platinum');
  assert.deepEqual(cards[5].chips, ['Hitmaker', 'Comeback Kid']);
});

test('an uncertified song has no plaque card', () => {
  assert.equal(plaqueCard('Nova Kay', track({ cert: undefined })), null);
});
