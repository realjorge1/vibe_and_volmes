import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GameEvent } from '../../../types/events';
import type { ContentBatch } from '../../../scripts/content/lib/batch';
import { validateEvent } from '../../../scripts/content/validate';
import { findDuplicatesIn, similarity } from '../../../scripts/content/dupes';
import { toneFindingsFor } from '../../../scripts/content/tone';
import { ALL_EVENTS } from '../../../data/events';

/**
 * The content tools are only worth having if they actually catch things, and
 * a lint that silently stops firing is worse than no lint. So: feed each
 * check something it must refuse, and something it must pass.
 *
 * These are dev scripts (scripts/content/), not shipped code — they run on a
 * pending batch before a person reviews it.
 */

const KNOWN = new Set(ALL_EVENTS.map((e) => e.id));

/** A minimal, valid event to mutate per case. */
function ok(overrides: Partial<GameEvent> = {}): GameEvent {
  return {
    id: 'test-new-event',
    category: 'personal',
    title: 'A Quiet Week',
    description: 'Nothing is on fire, which is its own kind of strange after the last few months.',
    weight: 6,
    triggers: [{ type: 'week_gte', value: 10 }],
    tags: ['personal'],
    choices: [
      {
        id: 'rest',
        text: 'Rest.',
        consequences: {
          statChanges: [{ stat: 'energy', delta: 10 }],
          flavorText: 'You rested, and the week closed without incident.',
        },
      },
    ],
    ...overrides,
  };
}

function batch(events: GameEvent[]): ContentBatch {
  return { name: 'test', pool: 'personal', review: 'UNREVIEWED', authoredBy: 'test', events };
}

const errors = (findings: { level: string; message: string }[]) =>
  findings.filter((f) => f.level === 'error').map((f) => f.message);

// ─── Schema ───────────────────────────────────────────────────────────────

test('a well-formed event passes', () => {
  assert.deepEqual(validateEvent(ok(), KNOWN), []);
});

test('schema problems are refused', () => {
  assert.ok(errors(validateEvent(ok({ id: 'Not Kebab Case' }), KNOWN)).length > 0, 'id shape');
  assert.ok(errors(validateEvent(ok({ id: 'burnout-hits' }), KNOWN)).length > 0, 'id already in the game');
  assert.ok(
    errors(validateEvent(ok({ category: 'vibes' as GameEvent['category'] }), KNOWN)).length > 0,
    'unknown category'
  );
  assert.ok(errors(validateEvent(ok({ weight: 500 }), KNOWN)).length > 0, 'weight out of range');
  assert.ok(errors(validateEvent(ok({ choices: [] }), KNOWN)).length > 0, 'no choices');
  assert.ok(
    errors(validateEvent(ok({ triggers: [{ type: 'vibe_check' as never }] }), KNOWN)).length > 0,
    'unknown trigger'
  );
  // A choice with no outcome line would render an empty result card.
  const noFlavor = ok();
  // A batch is JSON from outside the repo, so it can be missing a required
  // field; the validator is what has to notice, not the type system.
  noFlavor.choices[0].consequences = { statChanges: [] } as unknown as GameEvent['choices'][0]['consequences'];
  assert.ok(errors(validateEvent(noFlavor, KNOWN)).length > 0, 'missing flavorText');
});

// ─── Economy: one capped economy, no new faucets ──────────────────────────

test('an uncapped faucet into money is refused', () => {
  // Free money, no cost, no cooldown: repeatable income from nothing.
  const faucet = ok({
    choices: [
      { id: 'free', text: 'Take the money.', consequences: { moneyDelta: 25_000, flavorText: 'Money appeared.' } },
    ],
  });
  const found = errors(validateEvent(faucet, KNOWN));
  assert.ok(found.some((m) => m.includes('faucet')), `expected a faucet finding, got: ${found.join(' | ')}`);

  // The same payout is fine when it costs something...
  const paid = ok({
    choices: [
      {
        id: 'work',
        text: 'Do the show.',
        consequences: {
          moneyDelta: 25_000,
          statChanges: [{ stat: 'energy', delta: -20 }],
          flavorText: 'Three hours on stage, and the fee cleared on Monday.',
        },
      },
    ],
  });
  assert.deepEqual(errors(validateEvent(paid, KNOWN)), []);

  // ...or when it cannot come round again for a while.
  const rare = ok({
    cooldown: 52,
    choices: [
      { id: 'windfall', text: 'Cash the cheque.', consequences: { moneyDelta: 25_000, flavorText: 'It cleared.' } },
    ],
  });
  assert.deepEqual(errors(validateEvent(rare, KNOWN)), []);
});

test('money, fans and stats beyond anything in the game are refused', () => {
  const huge = ok({
    cooldown: 52,
    choices: [
      { id: 'a', text: 'Yes.', consequences: { moneyDelta: 5_000_000, flavorText: 'A lot of money.' } },
    ],
  });
  assert.ok(errors(validateEvent(huge, KNOWN)).some((m) => m.includes('above the cap')));

  const fans = ok({
    cooldown: 52,
    choices: [{ id: 'a', text: 'Yes.', consequences: { fansDelta: 9_000_000, flavorText: 'Everyone, at once.' } }],
  });
  assert.ok(errors(validateEvent(fans, KNOWN)).some((m) => m.includes('fansDelta')));

  const stat = ok({
    choices: [
      {
        id: 'a',
        text: 'Yes.',
        consequences: { statChanges: [{ stat: 'talent', delta: 90 }], flavorText: 'You became good at music.' },
      },
    ],
  });
  assert.ok(errors(validateEvent(stat, KNOWN)).some((m) => m.includes('statChanges')));
});

// ─── Duplicates ───────────────────────────────────────────────────────────

test('similarity sees past a few swapped words', () => {
  const a = 'The schedule caught up with you. Every task feels impossible. The creative well is dry.';
  const b = 'The schedule caught up with you. Every task feels impossible. The creative well is empty.';
  assert.ok(similarity(a, b) > 0.6, `rewrites should look similar, got ${similarity(a, b)}`);
  assert.ok(similarity(a, 'Your cellmate starts talking after lights out about his daughter.') < 0.2);
  // Slot tokens are not what makes two sentences different.
  assert.ok(similarity('{partner} left the tour early.', '{sibling} left the tour early.') > 0.9);
});

test('an event copied from the game is caught', () => {
  const copied = ALL_EVENTS.find((e) => e.id === 'burnout-hits')!;
  const found = findDuplicatesIn(batch([{ ...copied, id: 'totally-new-event' }]));
  assert.ok(
    found.some((f) => f.level === 'error' && f.message.includes('burnout-hits')),
    `expected a duplicate error, got: ${found.map((f) => f.message).join(' | ')}`
  );
});

test('two near-identical events inside one batch are caught', () => {
  const one = ok({ id: 'twin-one', description: 'The label called at midnight about the single and would not say why.' });
  const two = ok({ id: 'twin-two', description: 'The label called at midnight about the single and wouldn’t say why.' });
  const found = findDuplicatesIn(batch([one, two]));
  assert.ok(found.some((f) => f.message.includes('twin-two')));
});

test('a genuinely new event is not flagged', () => {
  assert.deepEqual(findDuplicatesIn(batch([ok({ id: 'brand-new-thing' })])), []);
});

// ─── Tone ─────────────────────────────────────────────────────────────────

test('naming a real person is refused', () => {
  const found = toneFindingsFor(
    batch([ok({ description: 'Drake posted about your single and the internet lost it.' })])
  );
  assert.ok(errors(found).some((m) => m.includes('real person')), found.map((f) => f.message).join(' | '));
});

test('disparaging a real brand is refused, while naming one is fine', () => {
  const bad = toneFindingsFor(
    batch([ok({ description: 'Spotify is a scam that steals from artists, and everyone says so.' })])
  );
  assert.ok(errors(bad).some((m) => m.includes('real brand')));

  const fine = toneFindingsFor(
    batch([ok({ description: 'The playlist added your song on a Tuesday and the graph bent upwards.' })])
  );
  assert.deepEqual(errors(fine), []);
});

test('anything negative about the player\'s own photos is refused', () => {
  const bad = toneFindingsFor(
    batch([
      ok({
        description: 'The comments decided your photo is cringe and the replies are worse.',
      }),
    ])
  );
  assert.ok(
    errors(bad).some((m) => m.includes('photo')),
    `the real-photo rule must fire: ${bad.map((f) => f.message).join(' | ')}`
  );

  // Mentioning them kindly is a warning to read it twice, not an error.
  const kind = toneFindingsFor(
    batch([ok({ description: 'Someone printed the photo you posted and brought it to the show to be signed.' })])
  );
  assert.deepEqual(errors(kind), []);
  assert.ok(kind.some((f) => f.level === 'warn'));
});

test('text too long for the card is flagged', () => {
  const long = ok({ description: 'A sentence about the week. '.repeat(30) });
  assert.ok(toneFindingsFor(batch([long])).some((f) => f.message.includes('characters')));
});

test('the pending batch in the repo passes every check', () => {
  // The proof batch from A12 stays clean, and stays UNREVIEWED.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const loaded = require('../../../scripts/content/lib/batch') as typeof import('../../../scripts/content/lib/batch');
  const pending = loaded.loadBatch('personal-thin-pool');
  assert.equal(pending.review, 'UNREVIEWED', 'nothing in the queue may be pre-approved');
  const findings = [
    ...pending.events.flatMap((e) => validateEvent(e, KNOWN)),
    ...findDuplicatesIn(pending),
    ...toneFindingsFor(pending),
  ];
  assert.deepEqual(errors(findings), []);
});
