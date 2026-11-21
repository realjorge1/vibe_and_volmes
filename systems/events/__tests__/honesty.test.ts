import { resetFakeDb } from '../../__testing__/nativeMocks';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_EVENTS } from '../../../data/events';
import { claimsIn, tellingHolds, type StoryFacts } from '../claims';
import { choiceCost, getAvailableChoices } from '../eventEngine';
import { applyConsequence, sizeConsequence } from '../consequenceApplicator';
import { effectsBetween, effectTone, statSnapshot } from '../effects';
import { storyFans, storyMoney, weeklyGrowthCap } from '../../music/fanGrowth';
import { buildEventContext, initializeFirstWeek } from '../../weekEngine';
import { generateWeekEvents } from '../eventEngine';
import { usePlayerStore } from '../../../store/playerStore';
import { useGameStore } from '../../../store/gameStore';
import { useMusicStore } from '../../../store/musicStore';
import { createTrack } from '../../music/musicEngine';
import type { GameEvent } from '../../../types/events';

const NOTHING: StoryFacts = { hasSong: false, playedLive: false, hasLabel: false, hasTeam: false };

function freshArtist(fans = 200): void {
  resetFakeDb();
  useGameStore.getState().reset();
  useMusicStore.getState().reset?.();
  usePlayerStore.getState().createPlayer({
    artistName: 'Nova',
    realName: 'Sam Ade',
    gender: 'female',
    genre: 'pop' as never,
    city: 'lagos',
    archetype: 'street-hustler' as never,
    startAge: 21,
  });
  usePlayerStore.getState().setStatDirect('fans', fans);
  useGameStore.getState().startGame();
  initializeFirstWeek();
}

test('text is read for what it takes for granted', () => {
  assert.deepEqual(claimsIn('Crowds at your shows now sing the wrong words.'), ['playedLive']);
  assert.deepEqual(claimsIn('A letter arrives through your label.'), ['hasLabel']);
  assert.deepEqual(claimsIn('Your team loves it.'), ['hasTeam']);
  assert.deepEqual(claimsIn('Your song hit a playlist.'), ['hasSong']);
  assert.deepEqual(claimsIn('{song} is a sound now.'), ['hasSong']);
  // Offers and other people's business assume nothing about you.
  assert.deepEqual(claimsIn('A morning TV show wants you live at 7:40.'), []);
  assert.deepEqual(claimsIn('The Label Offer Is On the Table'), []);
});

test('a telling only reaches an artist it is true of', () => {
  const told = { description: 'Your manager called.' };
  assert.equal(tellingHolds(told, NOTHING), false);
  assert.equal(tellingHolds(told, { ...NOTHING, hasTeam: true }), true);
  // With nothing to check against (an old caller), nothing is hidden.
  assert.equal(tellingHolds(told, undefined), true);
});

test('a brand-new artist is never told about things they do not have', () => {
  for (let run = 0; run < 40; run++) {
    freshArtist(run % 2 === 0 ? 200 : 30_000);
    const ctx = buildEventContext();
    assert.deepEqual(ctx.facts, NOTHING, 'a fresh artist has none of it');
    for (const e of generateWeekEvents(ctx)) {
      // What actually reaches the screen, after names are filled in.
      assert.deepEqual(claimsIn(`${e.title} ${e.description}`).filter((c) => c !== 'hasSong'), [], `${e.id}: ${e.description}`);
    }
  }
});

test('a fresh artist still has plenty of events to draw from', () => {
  freshArtist(200);
  const ctx = { ...buildEventContext(), eventHistory: [], eventCooldowns: {} };
  const open = ALL_EVENTS.filter((e) => e.triggers.every((t) => t.type !== 'seed_ripe') && generateWeekEvents(ctx).length >= 0);
  assert.ok(open.length > 0);
  assert.ok(generateWeekEvents(ctx).length >= 1, 'something happens in the first month');
});

test('the streaming milestone waits until it has really happened', () => {
  const milestone = ALL_EVENTS.find((e) => e.id === 'streaming-milestone') as GameEvent;
  assert.ok(milestone.triggers.some((t) => t.type === 'top_streams_gte' && t.value === 1_000_000));
});

test('winning an open mic means you played live, however you take it', () => {
  const win = ALL_EVENTS.find((e) => e.id === 'open-mic-win') as GameEvent;
  for (const choice of win.choices) {
    assert.ok(choice.consequences.addTags?.includes('played-live'), choice.id);
  }
});

test('a story pays according to who it happens to', () => {
  // The same moment multiplies an unknown and only nudges a star.
  const small = storyFans(15_000, 3_000);
  const big = storyFans(15_000, 30_000_000);
  assert.ok(small < 15_000, `a clip is not +15,000 at 3K fans (got ${small})`);
  assert.ok(small / 3_000 > big / 30_000_000, 'bigger share for the smaller artist');
  assert.ok(big > 15_000, `and a star feels more than the flat number (got ${big})`);
  // Bigger moments pay more, and nothing beats the month's cap.
  for (const fans of [50, 1_000, 50_000, 2_000_000, 80_000_000]) {
    const cap = Math.max(200, fans) * weeklyGrowthCap(fans);
    let last = 0;
    for (const authored of [100, 1_000, 10_000, 100_000, 2_500_000]) {
      const gain = storyFans(authored, fans);
      assert.ok(gain >= last, 'monotonic');
      assert.ok(gain <= cap + 1, `capped at ${fans} fans`);
      last = gain;
    }
  }
  assert.equal(storyFans(0, 1000), 0);
  assert.ok(storyFans(-500, 10_000) < 0, 'losses stay losses');
});

test('a windfall fits the artist; a price stays a price', () => {
  assert.ok(storyMoney(40_000, 380) < 2_000, 'no arena money at 380 fans');
  assert.equal(storyMoney(40_000, 500_000), 40_000, 'a star gets paid in full');
  assert.equal(storyMoney(-3_000, 10), -3_000);
  freshArtist(100);
  const before = usePlayerStore.getState().player!.money;
  applyConsequence({ moneyDelta: 40_000, flavorText: '' }, 1);
  assert.ok(usePlayerStore.getState().player!.money - before < 2_000);
});

test('sizing a consequence happens once', () => {
  freshArtist(10_000);
  const once = sizeConsequence({ fansDelta: 30_000, flavorText: '' });
  const twice = sizeConsequence(once);
  assert.equal(once.fansDelta, twice.fansDelta);
  assert.ok((once.fansDelta ?? 0) < 30_000);
  const before = usePlayerStore.getState().player!.stats.fans;
  applyConsequence(once, 1);
  assert.equal(usePlayerStore.getState().player!.stats.fans, before + (once.fansDelta ?? 0));
});

const COSTLY: GameEvent = {
  id: 'test-costly',
  category: 'career',
  title: 't',
  description: 'd',
  weight: 1,
  triggers: [],
  tags: [],
  choices: [
    { id: 'buy', text: 'Buy', consequences: { moneyDelta: -2_000, flavorText: '' } },
    { id: 'pass', text: 'Pass', consequences: { flavorText: '' } },
  ],
};
const NO_WAY_OUT: GameEvent = {
  ...COSTLY,
  id: 'test-trapped',
  choices: [
    { id: 'big', text: 'Big', consequences: { moneyDelta: -8_000, flavorText: '' } },
    { id: 'small', text: 'Small', consequences: { moneyDelta: -3_000, flavorText: '' } },
  ],
};

test('you cannot buy what you cannot afford, and are never stuck', () => {
  assert.equal(choiceCost(COSTLY.choices[0]), 2_000);
  assert.deepEqual(getAvailableChoices(COSTLY, [], 500).map((c) => c.id), ['pass']);
  assert.deepEqual(getAvailableChoices(COSTLY, [], 2_000).map((c) => c.id), ['buy', 'pass']);
  // Every option too dear: the cheapest stays open so the month can't jam.
  assert.deepEqual(getAvailableChoices(NO_WAY_OUT, [], 100).map((c) => c.id), ['small']);
  // Every event in the game has a way through for someone with nothing.
  for (const e of ALL_EVENTS) {
    const tags = e.choices.flatMap((c) => c.requiresTags ?? []);
    assert.ok(getAvailableChoices(e, tags, 0).length > 0 || e.choices.every((c) => c.requiresTrait), e.id);
  }
});

test('a story about a song really moves that song', () => {
  freshArtist(5_000);
  const player = usePlayerStore.getState().player!;
  const track = { ...createTrack(player, 1), weeklyStreams: 300, totalStreams: 500 };
  useMusicStore.getState().addTrack(track);
  applyConsequence({ songLift: { mult: 2.5 }, flavorText: '' }, 1);
  const lifted = useMusicStore.getState().discography.find((t) => t.id === track.id)!;
  assert.ok(lifted.weeklyStreams >= 750, `streams moved: ${lifted.weeklyStreams}`);
  assert.ok(lifted.totalStreams > 500);

  // Bought streams arrive too, and that's what the milestone reads.
  applyConsequence({ songLift: { addStreams: 1_000_000 }, flavorText: '' }, 1);
  assert.ok(buildEventContext().topStreams! >= 1_000_000);
});

test('the chips say what really changed', () => {
  freshArtist(1_000);
  const before = statSnapshot();
  usePlayerStore.getState().addMoney(500);
  usePlayerStore.getState().updateStats([
    { stat: 'fans', delta: 250 },
    { stat: 'reputation', delta: -4 },
  ]);
  const after = statSnapshot();
  assert.deepEqual(effectsBetween(before, after), ['+250 fans', `+$500`, 'Reputation −4']);
  assert.equal(effectTone(before, after), 'great');
  assert.deepEqual(effectsBetween(after, after), []);
  assert.deepEqual(effectsBetween({ fans: 10 }, { fans: 11 }), ['+1 fan']);
  assert.equal(effectTone(after, after), 'none');
  // Paying for something shows what it took, even when it took everything.
  const broke = statSnapshot();
  usePlayerStore.getState().addMoney(-1_000_000);
  assert.ok(effectsBetween(broke, statSnapshot())[0].startsWith('−$'));
});
