# The golden path (proposed)

`GOLDEN_PATH_CONFIRMED: no`, so **nothing here is switched off yet**. This is
the proposal, plus the table the owner needs to say yes or no to it. The flags
exist (`constants/featureFlags.ts`), their defaults preserve today's behaviour,
and the one exception is the news lane, which A10 turns off for launch.

The point of a golden path is not a smaller game. It is a smaller set of
things that must be *right* in the first beta, so that when a tester quits at
week 6 the data says which of six systems lost them rather than which of
thirty.

## What the golden path is

One sentence: **make an artist, tap Advance, answer what the month throws at
you, record a song, release it, see where it charted.** In code:

| Step | Entry point | Engine | Must not break |
| --- | --- | --- | --- |
| 1. Make an artist | `app/onboarding.tsx` — three steps: who you are / your sound / your start (`onboarding.tsx:61-65`) | `store/playerStore.ts` | A player reaches the Deck in under a minute. "Randomize me" (`onboarding.tsx:176`) lands on the last step so one tap starts the game |
| 2. The month | `components/home/AdvanceBar.tsx:83` → `hooks/useWeekEngine.ts:86` | `systems/weekEngine.ts:279` `runWeekTransition` | One tap = one month (the code still calls it a week; players only ever see months). Advance is blocked by a pending decision, which it scrolls to instead of doing nothing, or after the first 12 months by too little energy, which shows a countdown while decisions, the phone and the story stay open |
| 3. The situation | the Deck, `app/(game)/index.tsx` | `systems/events/eventEngine.ts` `generateWeekEvents` → `systems/simulation/` | Every month offers something to answer; every answer writes a line in the story. No raw `{slot}` ever renders (A13) |
| 4. The song | `app/(create)/` — beat → lyrics → record → mix → finalize | `audio/`, `store/audioStore.ts` | The Studio works without `react-native-audio-api` (Expo Go falls back to `expo-audio`); a song can be finished without recording a vocal |
| 5. The release | `app/(create)/release.tsx` — rollout, features, promo, video | `systems/music/promo.ts`, `systems/music/releaseCurve.ts` | Money spent is visible and capped; a release always produces a result the next month |
| 6. The chart | `app/chart-modal.tsx` | `systems/charts/chartEngine.ts` `updateWeeklyCharts` + `chartContext.ts` | The number means something: a first release by an unknown charts low or not at all, and the player can see why |

Two things sit *beside* the golden path and should stay in the beta even
though they are not on it, because they are what makes the loop feel alive and
they are already cheap: the **Life** tab (activities and the people in your
life) and the **phone** (the feed reacting to what you just did). A beta
without them measures a spreadsheet, not this game.

Everything else is a candidate.

## Why most of this does not need a flag at all

The game already hides what a career has not grown into:
`systems/guide/disclosure.ts` reveals Empire · Business at 10k fans or the
first contract/offer/tour/rival, and Empire · Mogul once a label or a venture
is in reach (`disclosure.ts:35-54`), and `store/guideStore.ts` remembers it.

So a week-1 player does not see most of the late game regardless of flags.
A flag is worth adding only where one of these is true:

- it runs on its own, without the player asking (background cost, or a
  surprise in the feed);
- it touches the outside world (network, OS, the player's own files);
- it would make the beta's numbers unreadable (a second loop competing with
  Advance);
- a store reviewer would ask about it.

## Candidate systems to flag off for the beta

Registered in `constants/featureFlags.ts`. `wired` says whether a call site
reads the flag today — `systems/meta/__tests__/featureFlags.test.ts` keeps that
column honest. For the unwired ones, "what the gate would touch" is the work
the owner is agreeing to when they say yes.

| Flag | Default | Wired | Recommend for beta | Why | What the gate would touch |
| --- | --- | --- | --- | --- | --- |
| `realWorldLane` | **off** | A10 | **OFF** | The only outbound network path in a stock build, with no consent step, and live third-party headlines in a game aimed at teens | Done in A10: `systems/realworld/refresh.ts` (before any fetch), `systems/social/everyday.ts:113,295`, `components/phone/hooks.ts:78,159,270`, `systems/social/celebContext.ts:88`, `systems/social/threadContext.ts:28`, `systems/notifications/triggers.ts:394`, the topic lookups in `chirp/ChirpApp.tsx:1190` (the news app it also touched is now `vibeify/`), and the Settings row |
| `communityPublish` | **off** | yes | **OFF** | Uploading a retired career publishes player free text for strangers to read, with no moderation or reporting story (see data-flow-audit R2/R3) | Done: `systems/sync/cloudSync.ts` returns `{ ok: false }` before the POST. Nothing called it, so no UI changes |
| `soundLab` | **off** | yes | **OFF** | The go/no-go test screen for voice-first recording. It shows raw timings and is for the developer, never for players | Done: the button in `app/(game)/studio.tsx` and a redirect at the top of `app/sound-lab.tsx` |
| `voiceFirst` | on | yes | keep | The Studio's main flow: record first, then try the take on any beat. Off is the way back to the old flow if the new audio fails on a device | Done: `createSong` in `app/(game)/studio.tsx` |
| `energyGate` | on | yes | keep | The pacing rule: after the first 12 months Advance costs energy and locks at zero with a countdown, so a whole life can't be finished in a week. Off is for fast local testing (`EXPO_PUBLIC_FF_ENERGY_GATE=0`), or the way back if the lock tests badly | Done: `advanceGate` in `systems/live/energySystem.ts`, read by `components/home/AdvanceBar.tsx` and `hooks/useWeekEngine.ts` |
| `cloudAi` | on | yes | leave on (inert) | Already needs a backend URL, the player's toggle and budget; no backend ships. The flag is a build-level kill switch, not a behaviour change | Done: `ai/providers/router.ts` pins to the local provider |
| `premiumStore` | on | no | **consider OFF** | A cosmetic store whose billing is a disabled seam (`systems/premium/billing.ts`) is a store you cannot buy from — which invites exactly the wrong question in review | `app/store-modal.tsx`, the store entry point on the You/Empire screens, and the premium rows in `store/premiumStore.ts` reads. Saves are unaffected: `premium_account` is a separate table and nothing is spent |
| `liveShows` | on | no | **consider OFF** | A second mini-game with its own loop, competing with Advance for the beta's attention and its numbers | `app/show-modal.tsx`, `systems/show/`, `store/showStore.ts`, the live-show offer in the week's results, the Deck's show card |
| `passivePlan` | on | no | **consider OFF** | The daily plan plus the away-simulation recap is a second clock. Worth measuring, but not while measuring whether the week loop holds at all | `app/plan-modal.tsx`, `systems/passive/`, `store/planStore.ts`, the plan step in `systems/weekEngine.ts`, and the away recap on resume (`hooks/useLiveResume`) |
| `ceremonies` | on | no | keep | Awards are a payoff a beta rarely reaches; cheap to keep, and cutting them costs a milestone moment | `app/awards-modal.tsx`, `systems/stardom/milestoneTick.ts`, `store/ceremonyStore.ts` |
| `mogulEmpire` | on | no | keep | Already behind disclosure; a beta player almost never sees it | `components/empire/MogulSection.tsx`, `systems/mogul/`, the `mogul` reveal in `systems/guide/disclosure.ts:52` |
| `dramaLayer` | on | no | keep, unless a store objects | The mature themes the first-run notice names (A8). It is also a large part of why the world feels alive, so cutting it changes the game, not the build | `systems/drama/`, `store/dramaStore.ts`, the Beef/Give-back activities, the DM lanes, the discourse in the feed |
| `realPhotos` | on | no | keep, with the notice | The biggest privacy surface, but it is also the "that's me" moment. Protected by `systems/social/protect.ts` and audited end to end | `components/phone/gallery/`, `systems/social/deviceGallery.ts`, `store/realPhotoStore.ts`. With it off the game never asks for photo access and uses its own camera roll |
| `photoSense` | on | no | keep | On-device only, and it already degrades to the caption and the file's details when the module or the ML Kit model is missing | `systems/social/sense/index.ts` (fall back to `readPhoto` with file/caption signals only) |
| `phoneNotifications` | on | no | keep | Retention lever worth measuring, and already gated by the module, the OS permission and a setting | `systems/notifications/deliver.ts`, the Settings row, `askNotificationPermissionOnce` in `app/(game)/_layout.tsx:24` |
| `studioFx` | on | no | keep | Needs `react-native-audio-api`, which the beta build has; playback already falls back without it | `audio/fx/`, the FX rack in `app/(create)/mix.tsx` |
| `communityOnline` | on | no | keep (inert) | Read-only community data, already inert without a backend URL | `systems/sync/index.ts` would pin to `localSync` |

## If the owner says "golden path confirmed"

The order to do it in, smallest risk first:

1. `premiumStore` off — removes a review question, touches one modal and one
   entry point.
2. `liveShows` off, then `passivePlan` off — the two second-loops. Gate the
   entry points (modal route + the Deck card), leave the engines and their
   tests alone, and check a save made with them on still loads: both keep
   their own store, and a store that never ticks is just a store that never
   changes.
3. Re-run the playtest bot (A11) after each, with the same seed, so the
   content numbers stay comparable.

Rules that hold whatever is flagged off:

- **Never delete.** Flag off, keep the code, keep the tests (use
  `setFlagForTests` so a flagged-off feature stays covered).
- **No save migration.** A flag may only stop reading a store, never rewrite
  one. A player who turned a flag off and on again gets their state back.
- **Hide the entry point, not the data.** Gate routes, cards and rows — not
  `load()`/`save()`, or the save loses a chunk on the next write.
- **One economy.** Flagging a system off must not remove a money sink and
  leave its faucet; check `systems/simulation/` when a system owns both.
