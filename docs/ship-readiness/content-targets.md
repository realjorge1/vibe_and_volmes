# Content targets

The game's repetition is measurable, so it should be a gate rather than
something somebody notices in week nine of a beta.

## The two numbers

| Number | Target | What it means |
| --- | --- | --- |
| **Repeat share** | ≤ **25%** | Of all events slated across the run, the share the player had already seen *in that same career*. A quarter is the ceiling: some repetition is fine (a recurring rival, a yearly ceremony), a third is a game that feels small. |
| **Word-for-word share** | ≤ **10%** | The share that was the same *telling* again — identical text. A variant of an event counts as new, which is the point: `systems/events/personalize.ts` and the event variants exist so a repeat can read differently. |

Both are percentages of slated events, counted by
`scripts/playtest/playtest.ts`. They are the owner's numbers to change: they
are the defaults of `--max-repeat-share` and `--max-verbatim-share`.

## The command

```bash
node --import tsx scripts/playtest/playtest.ts \
  --careers 8 --weeks 300 --seed 7 \
  --json scripts/playtest/out/baseline.json > scripts/playtest/out/baseline.md
```

The run **exits non-zero** when either number is over target, so it works as a
check. The text report ends with a `## Content gates` block that says PASS or
FAIL per number, and `--json` carries them in `summary`:

```json
{
  "summary": {
    "careers": 8, "seed": 7, "slated": 1234,
    "repeatShare": 18.4, "verbatimShare": 6.1,
    "pools": [{ "pool": "callback", "size": 40, "seen": 31, "slated": 92, "repeatShare": 33.7 }],
    "targets": { "maxRepeatShare": 25, "maxVerbatimShare": 10 },
    "pass": true
  },
  "careers": [ … one object per career, as before … ]
}
```

Overrides, when you want a tighter or looser gate:

```bash
node --import tsx scripts/playtest/playtest.ts --careers 8 --weeks 300 --seed 7 \
  --max-repeat-share 20 --max-verbatim-share 8
```

## How to read a run

- **Keep the seed.** `--seed 7` makes two runs comparable; a different seed
  moves both numbers by a few points on its own, which is enough to argue
  about nothing. Before/after comparisons must use the same seed, the same
  career count and the same week count.
- **8 careers × 300 weeks** is the standard size here: about a minute and a
  half on the owner's laptop, and enough events slated for the shares to be
  stable. 24 careers is the bot's own default and gives smoother per-pool
  numbers if you have the time.
- **Per-pool repeat share** is where the fix usually is: the overall number
  can pass while one pool is circling four events. The table is sorted worst
  first.
- **"Never slated"** is the other half of the same problem — content that
  exists and never appears is why a passing pool can still feel thin.

## The baseline (2026-11-07)

8 careers × 300 weeks, seed 7. None of the careers ended inside 300 weeks, so
this is 8 full-length careers: 5,625 events slated.

| Number | Baseline | Target | |
| --- | --- | --- | --- |
| Repeat share | **69.7%** | ≤ 25% | FAIL |
| Word-for-word share | **61.1%** | ≤ 10% | FAIL |

Both gates fail by a wide margin, and the two numbers say different things:

- **69.7% repeats** is a *selection* result: the engine keeps re-slating
  events the player has already seen in that career. Novelty weighting
  already exists (`noveltyWeight` in `systems/events/eventEngine.ts`,
  `UNSEEN_BONUS` 1.6, floor 0.1 over 36 weeks) but it is losing to how few
  events are eligible in a given state. That is A12's dial, not a content
  rewrite.
- **61.1% word-for-word** is a *content* result: a repeat is told with the
  same words because most events have no variants. That is what A13 attacks.

Worst pools (repeat share): `calendar` 87%, `legal` 83%, `industry` 76%,
`people` 75%, `rivalry` 73%, `trait` 72%, `career` 72%.

The shape of the problem is narrow: a handful of events dominate. Jail is the
clearest — a career that goes to jail sees `jail-yard-tension` 18.6× on
average (max 37), because the jail pool is the only thing eligible while
jailed. `cal-holiday-single` and `cal-new-year` fire 18.4× each, once per
in-game year by design.

The other half of the same coin: **46 of 295 events were never slated at all**,
including 12 of the 13 `asset` events and 5 of the 6 `arc` events. Content
that exists and never appears is why a pool can pass on paper and still feel
thin.

## Not in CI

The bot takes minutes and it exercises the whole sim, so it is a local gate
the owner runs after content changes, not a step in
`.github/workflows/ci.yml`. If it ever goes into CI it belongs in a separate
scheduled workflow, not on every push.
