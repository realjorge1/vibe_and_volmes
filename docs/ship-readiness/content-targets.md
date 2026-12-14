# Content targets

The game's repetition is measurable, so it should be a gate rather than
something somebody notices in week nine of a beta.

## The two numbers

| Number | Target | What it means |
| --- | --- | --- |
| **Repeat share** | ≤ **25%** | Of all events slated across the run, the share the player had already seen *in that same career*. A quarter is the ceiling: some repetition is fine (a recurring rival, a yearly ceremony), a third is a game that feels small. |
| **Word-for-word share** | ≤ **10%** | The share that was the same *telling* again — identical text. A variant of an event counts as new, which is the point: `systems/events/personalize.ts` and the event variants exist so a repeat can read differently. |

### Read these against the arithmetic floor, not against zero

**Neither target is reachable at the standard run length with the library as
it stands, and no amount of tuning will get there.** The floor is division:

- a 300-month career slates about **690** moments (roughly 2.3 a month);
- about **245** of the 295 events can come up in any one career;
- so the best possible repeat share is `1 − 245/690` ≈ **64%**;
- with 295 base texts plus 109 variant tellings = 404 distinct tellings, the
  best possible word-for-word share is `1 − 404/690` ≈ **41%**.

Measured today: **68.7%** repeat and **47.6%** word-for-word — within about
four and six points of those floors respectively. The gate reads FAIL, and it
will keep reading FAIL until one of three things changes:

1. **more events** — about 500 more to put repeat share near 25%;
2. **more tellings** — the cheap one, and the one players actually feel: a
   repeat they haven't read before doesn't register as a repeat. Variants are
   where the leverage is, not the event count;
3. **a smaller slate** — fewer decisions a month means fewer draws from the
   same bag, at the cost of a thinner month.

So treat the targets as a direction of travel and watch the **trend** between
runs at a fixed seed and length. The per-pool table below is still the useful
part: a pool circling four events is a real bug, and a pool at its floor is
not. For reference, the two shares at a 60-month run — which is what most
players will ever see — come out around 12% and 4%.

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

## After A13's rewrite, and the thing the numbers actually say

Same command, same seed, after the 20 most repeated events gained tellings
that use state slots:

| | Baseline | After A13 | Target |
| --- | --- | --- | --- |
| Repeat share | 69.7% | **69.2%** | ≤ 25% |
| Word-for-word share | 61.1% | **55.7%** | ≤ 10% |

Word-for-word fell 5.4 points, which is what more tellings can do. Repeat
share did not move, which is correct: it is not a text problem.

**Then the arithmetic, which matters more than either number.** At 300 weeks a
career slates about **703 events** (2.34 a week) and sees **213 distinct**
ones. To get the repeat share to 25% a single career would have to see **527
distinct events**. The game has **295**, of which 46 were never slated at all.
So:

> The 25% repeat-share target is **not reachable at 300 weeks** without roughly
> doubling the event pool. It is arithmetic, not tuning.

The same sum for word-for-word: 10% needs ~633 distinct tellings in one
career; the game has roughly 400 now (295 base + variants).

**But 300 weeks is not what a beta player plays.** The same 8 careers, same
seed, stopped at **100 weeks** — about eight in-game years, which is already a
long session with this game:

| | 100 weeks | Target |
| --- | --- | --- |
| Repeat share | **30.8%** | ≤ 25% |
| Word-for-word share | **17.2%** | ≤ 10% |

Both are within sight at the length that matters. That is the useful finding:
**run the gates at the horizon the beta actually reaches**, and treat the
300-week run as a stress test of pool depth rather than a pass/fail.

Recommended change to how these are used (the owner's call, not done here):
keep 25% / 10% as the targets but set the gate run to `--weeks 100`, and keep
a separate 300-week run as the "is the late game thin?" report.

### Why the novelty weighting was left alone

A12 says to tune `noveltyWeight` in `systems/events/eventEngine.ts` only if
the baseline shows a clear win. It does not, and here is the measurement:
raising `UNSEEN_BONUS` 1.6 → 2.2 and dropping the floor 0.1 → 0.03 moved the
100-week numbers from 30.8% / 17.2% to 29.1% / 15.2% — but the run also
slated 1,273 events instead of 1,618. Changing the weighting changes which
events are drawn, which changes the career, so the two runs are different
careers rather than a before and after. A two-point move across diverged runs
is noise, so the dial stayed where it was.

Measuring it properly needs either many seeds averaged, or a harness that
holds the career fixed and only varies the draw. That is the experiment to
run before touching those constants.

The bigger lever is what the baseline shows plainly: **46 of 295 events never
appeared at all** (12 of 13 `asset` events, 5 of 6 `arc` events). Making
existing content reachable is worth more than reweighting the content that
already appears — and it is a trigger question, not a weighting one.

## Not in CI

The bot takes minutes and it exercises the whole sim, so it is a local gate
the owner runs after content changes, not a step in
`.github/workflows/ci.yml`. If it ever goes into CI it belongs in a separate
scheduled workflow, not on every push.
