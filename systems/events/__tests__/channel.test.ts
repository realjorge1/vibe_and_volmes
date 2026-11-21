import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { EventCategory } from '../../../types/events';
import { ALL_EVENTS } from '../../../data/events';
import { CATEGORY_CHANNEL, CATEGORY_COLOR, CATEGORY_ICON, categoryChannel } from '../../../utils/eventCategory';

// The Deck frames every event as an incoming item from one desk. A category
// added to the type but missed here would arrive with no sender.
const CATEGORIES: EventCategory[] = ['career', 'drama', 'social', 'personal', 'rivalry', 'opportunity'];

test('every event category has a sender, a color and an icon', () => {
  for (const c of CATEGORIES) {
    assert.ok(CATEGORY_CHANNEL[c], `${c}: no channel`);
    assert.ok(CATEGORY_COLOR[c], `${c}: no color`);
    assert.ok(CATEGORY_ICON[c], `${c}: no icon`);
  }
});

test('senders are distinct, so a week of items does not all read as the same desk', () => {
  const senders = CATEGORIES.map(categoryChannel);
  assert.equal(new Set(senders).size, senders.length);
});

test('every event in the game lands on a known desk', () => {
  for (const e of ALL_EVENTS) {
    assert.ok(CATEGORIES.includes(e.category), `${e.id}: unknown category "${e.category}"`);
    assert.notEqual(categoryChannel(e.category), 'Inbox', `${e.id}: fell through to the fallback sender`);
  }
});
