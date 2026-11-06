import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GameEvent } from '../../../types/events';
import { ALL_EVENTS } from '../../../data/events';
import { EVENT_VARIANTS } from '../../../data/events/variants';
import { QUIRKS, QUIRK_RULES } from '../../../data/identity/quirks';
import { TRAITS } from '../../../data/identity/traits';
import { NOVELTY_WEEKS, UNSEEN_BONUS, noveltyWeight } from '../eventEngine';
import { personalizeEvent } from '../personalize';

const TOKEN = /\{[A-Za-z]+\}/g;

function tokensOf(text: string): Set<string> {
  return new Set(text.match(TOKEN) ?? []);
}

test('every event id is unique', () => {
  const ids = ALL_EVENTS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('variants belong to real events and use no token the event doesn’t already use', () => {
  for (const [id, variants] of Object.entries(EVENT_VARIANTS)) {
    const e = ALL_EVENTS.find((x) => x.id === id);
    assert.ok(e, `variants for a missing event: ${id}`);
    const base = new Set([...tokensOf(e!.title), ...tokensOf(e!.description), ...e!.choices.flatMap((c) => [...tokensOf(c.text), ...tokensOf(c.consequences.flavorText)])]);
    for (const v of variants) {
      for (const t of [...tokensOf(v.title ?? ''), ...tokensOf(v.description)]) {
        // Role tokens differ only by case ({Parent} vs {parent}).
        const known = [...base].some((b) => b.toLowerCase() === t.toLowerCase());
        assert.ok(known || t === '{playerName}', `${id}: variant uses ${t}, which the event never fills`);
      }
    }
  }
});

test('a slated event picks one telling and drops the rest', () => {
  const e = ALL_EVENTS.find((x) => x.id === 'cal-new-year')!;
  assert.ok((e.variants?.length ?? 0) >= 3);
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    const told = personalizeEvent(e, { people: [], week: 12 }, () => i / 6);
    assert.equal(told.variants, undefined);
    assert.equal(typeof told.telling, 'number');
    seen.add(told.description);
  }
  assert.ok(seen.size >= 3, 'different tellings come out');
});

test('novelty: unseen events are favored, just-seen ones wait about three years', () => {
  const e = { id: 'x', cooldown: 0 } as GameEvent;
  assert.equal(noveltyWeight(e, { week: 50, eventCooldowns: {} }), UNSEEN_BONUS);
  const fresh = noveltyWeight(e, { week: 50, eventCooldowns: { x: 49 } });
  const old = noveltyWeight(e, { week: 50 + NOVELTY_WEEKS, eventCooldowns: { x: 49 } });
  assert.ok(fresh < 0.2);
  assert.equal(old, 1);
});

test('fame quirks: real traits, flagged as quirks, every rule runs on a quiet career', () => {
  for (const q of QUIRKS) {
    assert.ok(q.quirk, `${q.id} is a quirk`);
    assert.ok(TRAITS.some((t) => t.id === q.id));
    assert.equal(q.starter, false);
  }
  for (const r of QUIRK_RULES) {
    assert.ok(QUIRKS.some((q) => q.id === r.quirk), `rule for unknown quirk ${r.quirk}`);
    if (r.fade) assert.ok(r.fadeLine, `${r.quirk} fades without a line`);
  }
});
