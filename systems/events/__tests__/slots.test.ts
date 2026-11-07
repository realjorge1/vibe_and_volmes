import { resetFakeDb } from '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GameEvent } from '../../../types/events';
import type { PlayerArchetype } from '../../../types/player';
import { ALL_EVENTS } from '../../../data/events';
import { usePlayerStore } from '../../../store/playerStore';
import { useGameStore } from '../../../store/gameStore';
import { useLiveStore } from '../../../store/liveStore';
import { usePeopleStore } from '../../../store/peopleStore';
import { buildEventContext, initializeFirstWeek, runWeekTransition } from '../../weekEngine';
import { getAvailableChoices } from '../eventEngine';
import { SLOT_FALLBACKS, personalizeEvent } from '../personalize';
import { retireCareer } from '../../legacy/retirement';

/**
 * NO RAW `{slot}` MAY EVER REACH THE SCREEN.
 *
 * Event text is written with tokens — `{partner}`, `{song}`, `{city}`,
 * `{rival}` — that are filled when the event is slated. Two things keep a
 * curly brace off the Deck: an event that needs a *person* (or an asset, a
 * rival, a seed…) is not eligible without one, and every other token has a
 * fallback phrase (`SLOT_FALLBACKS`). This file checks both, the pessimistic
 * way and then the realistic way.
 */

/** A brace token anywhere in rendered text, e.g. "{partner}" or "{song}". */
const RAW_SLOT = /\{[A-Za-z][A-Za-z0-9]*\}/g;

/** Every string a player can actually read on an event. */
function renderedText(event: GameEvent): string[] {
  return [
    event.title,
    event.description,
    ...event.choices.flatMap((c) => [
      c.text,
      c.consequences.flavorText,
      c.consequences.historyRecord?.summary ?? '',
      c.consequences.plantSeed?.note ?? '',
      c.consequences.moment?.headline ?? '',
      c.consequences.moment?.topic ?? '',
    ]),
  ];
}

function offendingSlots(event: GameEvent): string[] {
  const found = new Set<string>();
  for (const text of renderedText(event)) {
    for (const m of text.match(RAW_SLOT) ?? []) found.add(m);
  }
  return [...found];
}

test('every event in the game renders with nothing left in braces, even with an empty cast', () => {
  // The pessimistic case: no family, no rival, no assets, no label, nothing
  // released. Eligibility would normally refuse most of these events; this
  // asserts the fallbacks hold anyway, so a hand-built cast (a test, a new
  // caller, a future screen) cannot leak a token.
  const bare = { people: [], week: 12 };
  const offenders: string[] = [];
  for (const event of ALL_EVENTS) {
    const told = personalizeEvent(event, bare, () => 0.5);
    const slots = offendingSlots(told);
    if (slots.length > 0) offenders.push(`${event.id}: ${slots.join(', ')}`);
  }
  assert.deepEqual(offenders, [], `events with unresolved slots:\n${offenders.join('\n')}`);
});

test('every variant of every event renders too (a repeat is a different telling)', () => {
  const bare = { people: [], week: 40 };
  const offenders: string[] = [];
  for (const event of ALL_EVENTS) {
    const tellings = 1 + (event.variants?.length ?? 0);
    for (let i = 0; i < tellings; i++) {
      // rng picks the telling: i / tellings lands inside bucket i.
      const told = personalizeEvent(event, bare, () => (i + 0.5) / tellings);
      const slots = offendingSlots(told);
      if (slots.length > 0) offenders.push(`${event.id} telling ${told.telling}: ${slots.join(', ')}`);
    }
  }
  assert.deepEqual(offenders, [], `variants with unresolved slots:\n${offenders.join('\n')}`);
});

test('a simulated career never renders a raw slot', () => {
  // The realistic case: play careers and read everything the Deck shows.
  const offenders: string[] = [];
  let seen = 0;

  for (const archetype of ['rich-kid', 'indie-dreamer', 'street-hustler'] as PlayerArchetype[]) {
    resetFakeDb();
    if (usePlayerStore.getState().player) retireCareer();
    usePlayerStore.getState().createPlayer({
      artistName: 'Slot Tester',
      realName: 'Sam Tester',
      gender: 'female',
      genre: 'pop',
      city: 'atlanta',
      archetype,
      startAge: 22,
    });
    useGameStore.getState().startGame();
    initializeFirstWeek();

    for (let week = 0; week < 60; week++) {
      // Everything slated this week, as the player would read it.
      for (const event of useGameStore.getState().activeEvents) {
        seen += 1;
        const slots = offendingSlots(event);
        if (slots.length > 0) offenders.push(`${archetype} w${week} ${event.id}: ${slots.join(', ')}`);
      }
      // Answer the slate so the week can close, then roll on.
      for (let guard = 0; guard < 12; guard++) {
        const game = useGameStore.getState();
        const event = game.activeEvents[game.pendingEventIndex];
        if (!event) break;
        const choice = getAvailableChoices(event, game.playerTags)[0] ?? event.choices[0];
        game.resolveCurrentEvent(choice.id, {
          eventId: event.id,
          choiceId: choice.id,
          week: game.week,
          flavorText: choice.consequences.flavorText,
          category: event.category,
        });
      }
      useLiveStore.getState().setEnergyUpdatedAt(Date.now());
      usePlayerStore.getState().setStatDirect('energy', 100);
      runWeekTransition([], []);
    }
  }

  assert.ok(seen > 50, `the careers should have slated plenty of events, got ${seen}`);
  assert.deepEqual(offenders, [], `rendered with unresolved slots:\n${offenders.slice(0, 20).join('\n')}`);
});

test('the colour slots read as something when the state behind them is missing', () => {
  // These are the slots an event may use WITHOUT being gated on them, so
  // their fallbacks are what a brand-new artist actually reads.
  for (const slot of ['song', 'hit', 'city', 'era', 'genre', 'label']) {
    const phrase = SLOT_FALLBACKS[slot];
    assert.ok(phrase && phrase.length > 2, `${slot} needs a fallback phrase`);
    assert.ok(!phrase.includes('{'), `${slot}'s fallback must not be another token`);
    assert.equal(phrase, phrase.trim());
  }
});

test('a cast with real state fills the colour slots with that state', () => {
  const probe: GameEvent = {
    id: 'probe-slots',
    category: 'career',
    title: 'About {song}',
    description: '{playerName} in {city}: {genre} in {era}, biggest is {hit}, signed to {label}.',
    weight: 1,
    triggers: [],
    tags: [],
    choices: [{ id: 'ok', text: 'Fine.', consequences: { flavorText: '{song} again.' } }],
  };

  const told = personalizeEvent(
    probe,
    {
      people: [],
      week: 30,
      playerName: 'LIL VIBE',
      songTitle: 'Nightcrawler',
      hitTitle: 'Gold Teeth',
      cityName: 'Atlanta',
      eraName: 'The Streaming Boom',
      genreName: 'Pop',
      signedLabelName: 'Monolith Records',
    },
    () => 0
  );

  assert.equal(told.title, 'About Nightcrawler');
  assert.equal(
    told.description,
    'LIL VIBE in Atlanta: Pop in The Streaming Boom, biggest is Gold Teeth, signed to Monolith Records.'
  );
  assert.equal(told.choices[0].consequences.flavorText, 'Nightcrawler again.');
  assert.deepEqual(offendingSlots(told), []);

  // And with none of it, the same text still reads as English.
  const bare = personalizeEvent(probe, { people: [], week: 1 }, () => 0);
  assert.deepEqual(offendingSlots(bare), []);
  assert.match(bare.description, /^you in back home: your sound in right now/);
});

test('the simulated career still has its people named, not fallen back', () => {
  // The fallbacks must not quietly replace the feature they protect: when a
  // family exists, people events say their names.
  resetFakeDb();
  if (usePlayerStore.getState().player) retireCareer();
  usePlayerStore.getState().createPlayer({
    artistName: 'Nova Kay',
    realName: 'Nova Kay',
    gender: 'female',
    genre: 'pop',
    city: 'atlanta',
    archetype: 'rich-kid',
    startAge: 24,
  });
  useGameStore.getState().startGame();
  initializeFirstWeek();

  const people = usePeopleStore.getState().people;
  assert.ok(people.length > 0, 'the archetype comes with a family');

  const parentEvent = ALL_EVENTS.find((e) => e.id === 'people-parent-saw-messages');
  assert.ok(parentEvent, 'the probe event should exist');
  const told = personalizeEvent(parentEvent, buildEventContext());
  assert.ok(
    people.some((p) => told.title.includes(p.name) || told.description.includes(p.name)),
    'a real person is named rather than "your parent"'
  );
});
