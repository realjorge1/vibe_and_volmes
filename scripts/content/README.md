# Content tooling

Offline checks for new event content, and a review queue in front of the
game. Nothing here calls a model, reads an API key or touches the network: the
tools read text that is already in the repo.

```
scripts/content/
  batches/<name>.json   pending content, NOT loaded by the game
  validate.ts           schema + economy caps (no new money faucets)
  dupes.ts              is this already in the game, or in this batch?
  tone.ts               real people, real brands, the real-photo rule, length
  check.ts              all three at once — the one you run
  promote.ts            APPROVED batch -> data/events/<name>Events.ts
```

## The queue

A batch is a JSON file in `batches/`:

```json
{
  "name": "personal-thin-pool",
  "pool": "personal",
  "review": "UNREVIEWED",
  "authoredBy": "who or what wrote it",
  "notes": "which gap this fills",
  "events": [ { "id": "…", "category": "personal", "…": "a GameEvent" } ]
}
```

**Nothing in `data/` imports from `batches/`**, so a pending batch cannot
reach a player by accident. The only way in is `promote.ts`, and it refuses
anything that is not `"review": "APPROVED"` — a person reads it first.

## Running the checks

```bash
node --import tsx scripts/content/check.ts personal-thin-pool   # one batch
node --import tsx scripts/content/check.ts --all                # the queue
node --import tsx scripts/content/dupes.ts my-batch --threshold 0.45
```

Errors exit non-zero; warnings are for a human to weigh. What each tool is for:

- **validate** — the shape the engine needs (ids, categories, triggers,
  choices, outcome lines) and the one rule content can quietly break: the
  economy. A choice that pays more than a couple of thousand with no cost and
  no cooldown is an uncapped faucet into `player.money` and is refused. Caps
  are set to the largest swing that already exists in the game ($150K in,
  $120K out), so "bigger than anything in the game" needs a person.
- **dupes** — normalised word trigrams against every event in the game and
  the rest of the batch, so a rewrite that swaps a few words still gets
  caught. Slot tokens are stripped first: `{partner}` and `{sibling}` in the
  same sentence is the same sentence. It also flags a *variant* that is its
  own base text again.
- **tone** — never name a real person; never disparage a real brand (naming
  one is fine); **never say anything negative about a photo of the player's**
  (the hard rule — it uses the game's own `hasNegative` from
  `systems/social/protect.ts`, so the lint and the runtime agree); and keep
  text inside what the Deck card reads well at.

The tools themselves are tested in
`systems/compliance/__tests__/contentTools.test.ts`: each check is fed
something it must refuse and something it must pass, so a lint cannot quietly
stop firing.

## Promoting

```bash
# after a person has read it and set "review": "APPROVED"
node --import tsx scripts/content/promote.ts personal-thin-pool
```

It writes `data/events/<name>Events.ts` and prints the two lines to add to
`data/events/index.ts`. Wiring is left by hand on purpose: new content
entering the game should be a diff somebody looks at.

Then: `npx tsc --noEmit && npm test`, and re-run the playtest bot
(`docs/ship-readiness/content-targets.md`) to see what the new events did to
the repeat numbers.

## What is in the queue now

`personal-thin-pool` — four events for the `personal` pool, which the
playtest baseline showed at a 60% repeat share with only seven events in it.
Written during the ship-readiness pass as proof the tooling works end to end.
It is **UNREVIEWED** and must stay that way until a person reads the text.
