# Telemetry and crash reporting

Built as a **disabled seam**, the same shape as `systems/sync/cloudSync.ts`
and `systems/premium/billing.ts`. In every build today it records nothing and
sends nothing, because no vendor is configured and consent defaults to
not-granted. This page says what exists, what it can and cannot carry, and
exactly what the owner must supply to switch it on.

## The three gates

An event reaches a vendor only if all three are true:

| Gate | Where | Today |
| --- | --- | --- |
| The player granted consent | `store/settingsStore.ts` → `analyticsConsent` | `'unknown'` until they answer, and only `'granted'` counts |
| A vendor is configured | `systems/telemetry/adapter.ts` → `vendorAdapter()` | returns `null` — `ANALYTICS_VENDOR: none yet` |
| The property is on the allowlist | `systems/telemetry/events.ts` → `sanitize()` | every property name and value type is listed |

`getTelemetry()` re-checks the first two on every call; there is no cached
"on". Before consent **nothing is buffered** — an event that happens first is
dropped, not queued, so granting later cannot flush a backlog.

## What it can say

The whole vocabulary is in `systems/telemetry/events.ts`.

**Events** (the funnel): `app_open`, `onboarding_step`, `onboarding_done`,
`first_advance`, `week_reached`, `session_end`, `first_song_recorded`,
`first_release`, `studio_opened`, `ending_reached`,
`last_screen_on_background`, `setting_changed`, `consent_granted`,
`consent_denied`.

**Properties** — the complete list, with legal values:

| Property | Type | Values | On |
| --- | --- | --- | --- |
| `step` | int | 0–10 | `onboarding_step` |
| `week` | int | 10, 25, 50, 100, 200 (milestones only) | `week_reached` |
| `bucket` | enum | `under_1m`, `1_3m`, `3_10m`, `10_30m`, `over_30m` | `session_end` |
| `screen` | enum | `deck`, `studio`, `social`, `life`, `empire`, `create`, `onboarding`, `ending`, `other` | `last_screen_on_background` |
| `key` | enum | `aiCloudEnabled`, `phoneNotifications`, `realWorld`, `analyticsConsent` | `setting_changed` |
| `ending` | enum | `retired`, `burnout`, `cancelled`, `died`, `other` | `ending_reached` |
| `at_week` | int | 1–100000 | any event |
| `ok` | bool | true/false | any event |

**There is no property whose value is free text.** Every string property is a
closed enum, so an artist name, a song title, a lyric, a caption, a city, a
file path, a photo label or a money amount cannot be sent — not by this code
and not by a future call site that tries. `systems/telemetry/__tests__`
throws a whole career's worth of content at `sanitize()` and asserts that not
one property survives.

Raw values that would identify are bucketed before they get here: a session
is a bucket, not a duration; a route is one of nine words, not a path (which
could carry a post id); a week is only reported at a milestone.

## Identity

A random UUID-shaped string, created **only after consent**, stored in its own
`telemetry` SQLite table (`database/db.ts`). Never a device id, never an ad
id, never an email, never anything derived from them, and not derived from
the install time either. Withdrawing consent deletes it and the one-shot
marks beside it, so a later grant starts a new identity rather than resuming
the old one.

## The local diagnostics dump

`systems/telemetry/diagnostics.ts` keeps the last 50 event **names** in
memory, with the app version, the current week and a crash count. It is not
the analytics pipeline:

- in memory only — closing the game forgets it;
- never uploaded by this code or any adapter;
- works with no vendor configured **and** with consent not granted, because
  the only way it leaves the phone is the player tapping **Share diagnostics**
  in Settings and sending it themselves.

That button uses React Native's own `Share` (the OS sheet, where "copy" is one
of the choices), so the game needs no clipboard dependency. If the owner wants
a literal one-tap clipboard copy instead, that is `npx expo install
expo-clipboard` and a two-line change — the only reason it is not done here is
the "no new dependencies" rule.

## Crash reporting

`systems/telemetry/crash.ts`, same pattern, same consent gate, no vendor
configured. A report is four fields: the error's class name, a fingerprint
(`systems/weekEngine.ts:235` — first app frame only, no absolute path, no
`node_modules`), whether it was fatal, and the in-game week.

**The message is never forwarded.** Exception messages are the easiest way to
leak player content by accident ("cannot read property of undefined — 'LIL
VIBE'"), so `stripError()` drops the message and the stack text entirely.

Nothing installs a global error handler yet: `reportCrash()` exists and is
tested, but no `ErrorUtils.setGlobalHandler` is wired, because with no vendor
there is nothing to report to. Wiring it is one call in `app/_layout.tsx` when
a vendor exists.

## What the owner must supply to turn this on

1. **A vendor name.** PostHog and Firebase are the usual two for a game like
   this; PostHog's React Native SDK is the lighter integration and self-hosting
   is an option. Nothing in this code assumes either.
2. **The SDK**, installed with `npx expo install <sdk>` so the version matches
   Expo SDK 54. Add it to the dependency list in the ship-readiness report.
3. **A key**, through app config `extra` or `EXPO_PUBLIC_*` env — never a
   committed constant (`constants/aiConfig.ts` is the pattern).
4. **An adapter**: implement `TelemetryAdapter` (five methods), return it from
   `vendorAdapter()` with `online: true` once the key is present. The consent
   gate and the allowlist stay in front of it; an adapter never sees an event
   the taxonomy refused.
5. **A native rebuild.** Both PostHog and Firebase ship native code, so the
   owner must rebuild the dev/preview app (`eas build -p android --profile
   preview`) — a JS-only reload will not pick the SDK up.
6. **Privacy-policy text** covering the vendor by name, what it receives (the
   event list above), and that it is opt-in. The Play Data Safety answers in
   `data-flow-audit.md §5` change from "not collected" to "app interactions,
   optional, opt-in" the moment a vendor is live.
7. **A crash vendor**, if wanted, the same way (`CRASH_VENDOR`), plus the
   global handler mentioned above.

## Where the events are raised

| Event | Call site |
| --- | --- |
| `app_open`, `session_end`, `last_screen_on_background` | `app/_layout.tsx` (an `AppState` listener; the screen comes from `usePathname()`) |
| `onboarding_step`, `onboarding_done` | `app/onboarding.tsx` |
| `first_advance`, `week_reached` | `hooks/useWeekEngine.ts` (`finishWeek`) |
| `first_song_recorded` | `app/(create)/record.tsx` when a take lands |
| `first_release` | `app/(create)/finalize.tsx` when the track is added |
| `studio_opened` | `app/(game)/studio.tsx` |
| `ending_reached` | `app/ending.tsx` |
| `setting_changed` | `store/settingsStore.ts` (the key only) |
| `consent_granted` / `consent_denied` | `systems/telemetry/index.ts` → `applyConsent` |

Every one of those is a single line that calls `track()` or `trackOnce()`,
and `track()` swallows its own errors — telemetry can never take a week with
it.
