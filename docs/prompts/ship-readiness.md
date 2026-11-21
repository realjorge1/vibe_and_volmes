# Prompt: make it shippable and measurable

Paste everything below the line into a fresh Claude Code session opened in this repo.
Fill in the INPUTS block first. Anything left as a placeholder is skipped and reported, not guessed.

---

You are working on Vibe & Volumes, an Expo / React Native music-career life sim (Zustand stores, SQLite, pure engines under `systems/`, content as data under `data/`). The whole sim runs on the device; the optional backend (`backend/`) only proxies AI text and community charts. Read `README.md` first.

## Goal

The game is feature-rich and well tested (343 tests pass, `npx tsc --noEmit` is clean) but it has never been shipped, measured, or reviewed for store policy. This pass makes it SHIPPABLE and MEASURABLE. It does NOT make the game bigger. Do not add gameplay systems, redesign screens, or touch economy numbers.

## INPUTS (owner fills before pasting)

```
APP_NAME:            <undecided>
PACKAGE_ID:          <undecided>      # Android applicationId / iOS bundle id. Permanent once published.
PRIVACY_URL:         <undecided>
TERMS_URL:           <undecided>
FEEDBACK_URL_OR_EMAIL: <undecided>
ANALYTICS_VENDOR:    <none yet>       # e.g. posthog, firebase. "none yet" = build the seam only.
CRASH_VENDOR:        <none yet>       # e.g. sentry. "none yet" = build the seam only.
LOOKALIKE_POLICY:    remove brand marks only   # default; see A9
CONTENT_TARGETS:     repeat share <= 25%, word-for-word repeat share <= 10%   # owner may edit
GOLDEN_PATH_CONFIRMED: no            # if "no", register flags but change no default except the news lane (A10)
```

## Hard rules (from the owner's standing preferences)

- NEVER launch an emulator, run `expo run:android`, `eas build`, `expo prebuild`, or gradle. The owner tests on their own Android device. For anything that needs a native rebuild, say so in the report.
- "Kill X" means every X, disabled behind a flag, NOT deleted. Same for anything you turn off here: keep the code, keep the tests, gate it.
- Content is data. One capped economy: no new faucets into `player.money`, no cheats.
- Real-photo rule: nothing negative about a player's real photos, ever. Any path that touches real photos must go through `systems/social/protect.ts`. Telemetry and AI prompts must never include photo pixels, labels, face data, or text-in-photo stats.
- No keep-awake / power-management changes. If you add a package that ends up unused, remove it.
- No new dependencies without listing them in the report. The only one expected is a vendor SDK, and only if a vendor is named in INPUTS. Use `npx expo install` so versions match Expo SDK 54. The owner's internet is slow; do not install speculatively.
- Never commit secrets or API keys. Keys come from app config `extra` or env, like `constants/aiConfig.ts`.
- This machine: Windows, Git Bash and PowerShell, weak laptop. Large or non-ASCII bash heredocs fail, so write files with the editor tools. Preserve each file's existing line endings (some files are CRLF). Long jobs (the playtest bot) should run in the background with modest sizes, e.g. 8 careers.
- Typed routes are on; if you add a route, regenerate or handle the types.

## Working method

1. Create branch `ship-readiness` from `main`.
2. Work item by item, in the ORDER OF WORK below. After each item: `npx tsc --noEmit` and `npm test` must both pass. Then commit with a message `Ship-readiness A<n>: <what>`. Never push, never merge.
3. Add tests under `systems/<area>/__tests__/` (picked up by `npm test`). Use `systems/__testing__/nativeMocks.ts` for native-module tests.
4. Put every document you write in `docs/ship-readiness/`.
5. End with the REPORT described at the bottom.

## ORDER OF WORK

A18, A2, A7, A3, A6, A10, A9, A8, A4+A5, A14, A1, A11, A13, A12. Stage C items are listed at the end and are NOT to be started.

## STAGE A: make it shippable

### A18 Repo hygiene
- Confirm `.gitignore` covers generated and large local output (`.photo-cache`, `scripts/*/.tools`, `scripts/playtest/out`, native build dirs). Fix gaps.
- Write `docs/ship-readiness/workflow.md`: branch naming, small commits, commit message style, "no new binaries without a reason".
- Do NOT rewrite history. Do NOT add Git LFS by default. GitHub's free LFS bandwidth quota makes CI checkouts costly. Instead recommend in the report whether LFS is worth it, given the asset packs are now frozen at roughly 69 MB.

### A2 CI
- Add `.github/workflows/ci.yml`: install with `npm ci` (note `.npmrc` sets `legacy-peer-deps`, and `backend` is an npm workspace), then `npx tsc --noEmit`, then `npm test`, then `npm run backend:build`. Cache npm. Pick the Node version the project actually works with.
- Run `npx expo lint` once. If it is clean, add it as a step. If not, leave it out and report the count.
- You cannot run the workflow itself. Run the same commands locally and say that CI is unverified on GitHub.

### A7 Data-flow audit (feeds the privacy policy and Play Data Safety form)
Write `docs/ship-readiness/data-flow-audit.md` with file:line evidence. Do not write legal text; write facts.
- Every outbound network path. Known so far: `systems/realworld/refresh.ts` (RSS fetch), `ai/providers/openai.ts` (backend `/ai/generate`), `systems/sync/cloudSync.ts` (backend `/community/*`). Find any others, including link-outs (`expo-web-browser`, `Linking`) and sharing.
- For each: what data leaves the device, when, under which flag or consent, and what the default is.
- Trace the real-photo path end to end (`store/realPhotoStore.ts`, `modules/photo-sense`, media library). Prove, or flag, that photo pixels, ML Kit labels, face boxes and text stats never reach the network, analytics, or AI prompt builders. Also check that prompt builders never include the player's real name or any free text the player typed that could be personal.
- Read `backend/src`: what does it log or store (prompts, IPs, community uploads), and for how long?
- On-device personal data: SQLite tables and what they hold. Permissions requested in `app.json` versus actually used.
- Tag each finding OK, RISK or FIX. Fix trivial RISKs in code with tests; list the rest.
- End with a section "Answers to the Play Data Safety questions", as plain facts per data type (collected? shared? optional? encrypted in transit? deletable?).

### A3 Feature-flag registry
- Add `constants/featureFlags.ts`: one typed registry. Each flag has `id`, `default`, `why`, and an override from app config `extra` / env (same pattern as `constants/aiConfig.ts`). Add a tiny `isEnabled(id)` helper and a test.
- Write `docs/ship-readiness/golden-path.md`: your PROPOSED golden path (onboarding, Advance, event, song, release, chart) and a table of candidate systems to flag off for the beta, with why and what each gate would touch. Base it on real code, not guesses.
- If GOLDEN_PATH_CONFIRMED is "no": register the flags with defaults that preserve CURRENT behaviour, except the news lane (A10). The owner flips the rest later. If "yes": flag off the confirmed non-golden systems, hiding their entry points without breaking saves.

### A6 iOS-safe native modules
- `modules/phone-notifications` and `modules/photo-sense` are Android-only. Make every exported function return a safe default (no throw, no rejected promise) when the native module is absent or the platform is iOS. They use `requireOptionalNativeModule` already; verify every call site and every wrapper function.
- Search for other Android-only API use (`ToastAndroid`, `BackHandler`, `Platform.OS === 'android'` assumptions, Android-only permissions) and make them safe.
- Add tests using `systems/__testing__/nativeMocks.ts` proving each wrapper degrades cleanly with the module absent.
- Do not attempt an iOS build.

### A10 News lane off for launch
- Add a `REALWORLD_ENABLED` flag, default FALSE. Also change the `realWorld` default in `store/settingsStore.ts` to false, and make the flag override any persisted `realWorld: true` from older saves.
- With the flag off: `systems/realworld/refresh.ts` must return before any `fetch`; no real-world accounts, outlets or posts may surface in the feeds (`systems/social/everyday.ts`, `components/phone/hooks.ts`); and the Settings toggle in `components/identity/SettingsSheet.tsx` is hidden.
- Keep all code and existing tests (update them to set the flag). Add a test proving zero network calls and no real-world items with the flag off.

### A9 Look-alike de-risking
Scope: `components/phone/apps/{chirp,vibegram,toktalk,vibenews}`.
- Default policy (LOOKALIKE_POLICY): keep the parody names, generic layouts and behaviour; remove distinctive brand marks. That means logo shapes, signature gradients, exact brand glyphs, and any asset that reads as the real brand's trade dress.
- Write `docs/ship-readiness/lookalike-review.md`: one row per distinctive element (file, what it resembles, action taken or kept and why). This page goes to the IP lawyer, so keep it factual.
- You cannot see the screens. List what the owner should eyeball on device. Do not redesign.

### A8 Compliance hooks in the app
- `constants/legalConfig.ts` holds PRIVACY_URL, TERMS_URL and the feedback contact from INPUTS. If they are placeholders, hide the rows and report it.
- In `components/identity/SettingsSheet.tsx` add rows: Privacy policy, Terms, Send feedback, using the existing link opener pattern (see `systems/realworld/openLink.ts`).
- A single first-run notice (fold it into the analytics consent card from A4/A5, do not add a second screen). It states plainly that the game contains mature themes (arrests, relationships, drama) and links the policies. It must NOT add a step before the first Advance; show it after the first Advance or at the end of onboarding, and make it dismissible.
- "Report this" affordance on text that came from the cloud AI provider (check the AI gateway for provenance info; the cloud AI is OFF by default). It stores a local record (text id, kind, timestamp) and opens the feedback channel. If provenance is not available, report that gap instead of faking it.

### A4 + A5 Analytics and crash reporting (opt-in, anonymous)
Follow the same disabled-seam pattern as `systems/sync/cloudSync.ts` and `systems/premium/billing.ts`.
- `systems/telemetry/`: a `TelemetryAdapter` interface, a no-op local adapter as the default, and `getTelemetry()`. Selection by consent AND configured vendor only.
- Consent: add `analyticsConsent: 'unknown' | 'granted' | 'denied'` to `store/settingsStore.ts` (persisted like the other settings). Default is not-granted. No event is recorded, buffered for upload, or sent before an explicit grant. A Settings toggle turns it off and deletes the install id.
- Identity: a random install id created only after consent. Never a device id, ad id, email, or anything derived from them.
- Typed event taxonomy in one file, with an allowlist of property names. Properties are numbers, booleans, or short enums only. Free text, names, lyrics, song titles, photo data and money amounts must be impossible to send. Add a test that rejects them.
- Funnel events: app_open, onboarding_step (n), onboarding_done, first_advance, week_reached (10/25/50/100/200), session_end (duration bucket), first_song_recorded, first_release, studio_opened, ending_reached, last_screen_on_background (the quit point), setting_changed (key only), consent_granted/denied.
- A local diagnostics ring buffer (last ~50 event names plus app version and current week; no content) with a "Copy diagnostics" button in Settings. It works even when no vendor is configured, so beta testers can still send useful feedback.
- Vendor adapters: ONLY if a vendor is named in INPUTS. Keys via app config `extra` or env. State clearly whether the SDK needs a native rebuild. If "none yet", stop at the seam, and say in the report exactly what the owner must supply.
- Crash reporting uses the same pattern under `systems/telemetry/crash.ts`. It is also consent-gated. Strip all message text that could contain player content.
- Tests: consent gating, schema rejection, no-op default, install-id deletion.

### A14 Beta build setup
- Add `eas.json` with `development`, `preview` (Android APK, internal) and `production` (Android AAB) profiles. Auto-increment version codes. Do not put secrets in it.
- Add a README section "Cutting a beta" listing the owner-only steps (account login, project id, first build command). Do not run any of them.
- Note that the signing keystore is managed by EAS or kept by the owner; `.gitignore` already blocks `*.jks`.

### A1 App identity
- Only if APP_NAME and PACKAGE_ID are filled in. Otherwise skip and say so.
- Update `app.json`: name, slug, scheme, android.package, and an iOS bundle id placeholder. Centralise the display name in one constant if "Vibe & Volumes" is hard-coded in the UI. Check `modules/*` manifests and `+native-intent` deep-link scheme usage.
- Check whether `android/` is tracked or generated. If generated, do not edit it; the owner regenerates it. If tracked, list every file that needs changing and change only what is safe.
- Say plainly in the report: a new package id installs as a separate app, and old local saves do NOT carry over. The owner must rebuild the native app.

## STAGE B: make the content go further

### A11 Playtest-bot gates
- Extend `scripts/playtest/playtest.ts` with `--max-repeat-share` and `--max-verbatim-share` options that use CONTENT_TARGETS as defaults and set a non-zero exit code on failure. The bot already reports repeat share per pool and overall; also emit the word-for-word share into the `--json` output.
- Write `docs/ship-readiness/content-targets.md` with the targets and the exact command.
- Run a modest baseline (e.g. 8 careers, 300 weeks, seed 7) in the background and record the numbers. Do not fix content here; just measure.

### A13 State-driven event text
- Read `systems/events/personalize.ts` and `data/events/callbackEvents.ts`. List the slots that exist (songs, rivals, cities, people, era, label...), then add the missing ones that events can use.
- No raw `{slot}` may ever render. Provide a fallback phrase, and add a test that runs a simulated career and scans every rendered event for unresolved slots.
- Take the ~20 most repeated events from the A11 baseline and rewrite them to use state slots so repeats read differently. Re-run the bot with the same seed and report the before and after repeat shares.

### A12 Offline content tooling
- `scripts/content/`: a validator (schema and economy caps; no uncapped faucets), a duplicate detector (normalised text similarity against the existing pool, with a threshold), and a tone lint. The lint flags real-person names, disparagement of real brands, anything negative aimed at the player's real photos, and over-long text.
- Review queue: pending batches live in `scripts/content/batches/` as JSON and are NOT loaded by the game. A `promote` script converts an approved batch into the TS data module. No LLM calls from the scripts and no API keys.
- Optional proof: author one small batch yourself for the thinnest event pools from the A11 baseline, run it through the tools, and leave it pending and marked UNREVIEWED. Do not promote it.
- Only if the A11 baseline shows a clear win, tune the novelty weighting in `systems/events/eventEngine.ts`. Keep the engine seeded and deterministic and report before and after with the same seed.

## STAGE C: DO NOT START (gated on beta data and the owner's accounts)

For the record only. Build none of these until the owner says "gate passed".
- A15 Monetization test wiring: billing adapter, "Supporter" entitlement, optional rewarded ads, remote-config toggles.
- A16 iOS port: notifications via `expo-notifications`, photo-sense port or flag-off, iOS build profile.
- A17 Runtime AI event variation (cached and moderated).

## REPORT (final message)

For each of A1 to A14 and A18: DONE, PARTIAL or SKIPPED, with a reason. Then:
1. Test count and `tsc` status after the last commit, and the branch and commit list.
2. Everything the owner must do or supply: INPUTS you were missing, accounts, native rebuilds, device checks (list what to eyeball for A9, A10 and the consent card), and anything you could not verify (CI on GitHub, UI on device).
3. The baseline playtest numbers from A11 and the before and after from A13.
4. Any RISK from the A7 audit you did not fix.
5. New dependencies added, if any.
