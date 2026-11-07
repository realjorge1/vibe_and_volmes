# The playtest bot

Plays whole careers headless and reports what a player would feel: how often events repeat, how money and fame grow, how careers end, which content never shows up, and how often the big milestones happen.

```
node --import tsx scripts/playtest/playtest.ts --careers 16 --weeks 300 --json scripts/playtest/out/run.json > scripts/playtest/out/run.md
```

- `--careers` (default 24), `--weeks` (default 300, about 25 in-game years), `--seed` (default 7). Randomness is seeded, so the same flags give comparable runs before and after a change.
- `--max-repeat-share` (default 25) and `--max-verbatim-share` (default 10) are **gates**: the report ends with a `## Content gates` block and the run exits non-zero when either share is over target. Both shares are also in the `--json` output under `summary`. See [`docs/ship-readiness/content-targets.md`](../../docs/ship-readiness/content-targets.md).
- It plays like an active, casual player: random choices, one or two activities a week, a song about every month (half with a promo run it can afford), some label offers, festivals, award nights, most brand and acting offers, and staff once there's a cushion. Energy is topped up between weeks, since wall-clock regen can't run in a script.
- `hooks.ts` lets a new system change how the bot releases and add its own counters.
- `dump-events.ts <id> …` prints an event's text and choices (set `FLAVOR=1` for outcomes): handy when writing variants.
- Output goes in `out/` (git-ignored). A 16-career, 300-week run takes about 4 minutes.

## Weekly challenges

```
node --import tsx scripts/playtest/weekly.ts --careers 12 --weeks 300 > scripts/playtest/out/weekly.md
```

The same bot, plus `weeklyHooks.ts`: at career weeks 2, 12, 24, 48, 96, 144, 192 and 240 it starts every weekly challenge as if its week had just begun, and records how many game weeks each takes (up to 60). It also does what players do in a normal week and the default bot doesn't: books a club gig about one week in three, posts about one week in two, spends time with someone, puts a feature on about a third of its songs, and starts an era every few years. The table lists, per challenge, the share finished within 12/24/36/48 game weeks, by career tier, and the step that holds it up.

First run (2026-10-10, 12 careers): 79% of challenge windows finished within 24 game weeks with the bot playing at random. Love steps were impossible for anyone in a relationship (every Love activity needs you single), so time with a partner now counts too; that took Lover Era from 4% to 42%. The slowest are the ones built on a single deliberate move (start an era, two features), which a player chasing the challenge simply does.

## What it found (2026-10-10)

| | Before | After |
|---|---|---|
| Median fans, year 5 | 298M (no ceiling) | 398K |
| Median fans, year 10 | 71 trillion | 3.2M |
| Careers reaching Legend | 100% by week 60 | 0% by week 300 (needs standout play) |
| A superstar's weekly streams per song | ~10 per fan | ~1 per fan |
| Diamond songs per career | 38 | 7 |
| Events slated that were repeats | 77% | 69% (60% word for word) |

Fixes: a weekly fan-growth cap that tightens with fame (`systems/music/fanGrowth.ts`), real-world stream volumes (`PLAYS_SCALE`), holiday songs that no longer compound on their own totals, event novelty weighting and text variants, and about 50 new events in the busiest thin pools.
