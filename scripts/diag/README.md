# Balance diagnostics

Small, throwaway-ish scripts for answering "why is this number like that?"
about the live simulation. They are **not** tests and nothing depends on
them — `scripts/playtest` is the thing with the gates. These are for when the
bot says a curve is wrong and you need to know which system is doing it.

Each writes to stdout only, and none of them touch a save.

| Script | Answers |
| --- | --- |
| `ledger.ts` | **Where does the money go?** Plays one career and totals the economy ledger per career year per kind, plus the money/fans curve and the career-arc phases it passed through. This is what found the year-two money valley (the side job being withdrawn on fan count while streaming still paid about a hundred a month) and the career arc never leaving `come-up`. |
| `chartscale.ts` | **Are the artist and the world on the same scale?** Prints the chart score an artist reaches at a range of weekly stream counts next to `debutScore` for a range of world artists. This is what found the artist's achievable band sitting below the world's, and world songs compounding past the 0-100 scale the artist is clamped to. |
| `pace.ts` | **How long does a life take?** Prints the energy cost of a month across the ramp, months per full bar, and the real days of regeneration a 300-month career needs. |

## Running them

```bash
node --import tsx scripts/diag/ledger.ts [months] [quiet-from-month]
node --import tsx scripts/diag/chartscale.ts
node --import tsx scripts/diag/pace.ts
```

`ledger.ts` takes the number of months to play (default 120) and, optionally,
the month the artist stops releasing — which is how you check that the career
arc's third act (plateau → decline → legacy) is reachable at all:

```bash
# Twenty years, going quiet after ten.
node --import tsx scripts/diag/ledger.ts 240 120
```

Note that `ledger.ts` plays a deliberately simple career (one-tap drops, no
promo, no label) and forces energy to full each month, because it is measuring
the economy rather than the pacing. Its absolute numbers are therefore lower
than the playtest bot's; use it for the SHAPE of a curve and attribution by
kind, and use `scripts/playtest` for the real figures.
