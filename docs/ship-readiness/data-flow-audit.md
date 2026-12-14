# Data-flow audit

What leaves the device, when, and under which switch. Facts and code
references only — this is source material for the privacy policy and the Play
Data Safety form, not legal text.

Audited on the `ship-readiness` branch at the A7 commit. Every line reference
is `path:line` at that commit. Tags: **OK** (no action), **FIX** (fixed in this
pass), **RISK** (left for the owner to decide — collected again at the end).

One sentence up front, because it is the headline fact: **with the shipped
`app.json` there is exactly one outbound network path, and it is the
real-world news lane.** The AI proxy and community sync are both keyed off
`extra.backendUrl`, which ships empty.

---

## 1. Outbound network paths

These are all of them. `fetch` appears in exactly four places in app code
(`ai/providers/openai.ts:43`, `systems/realworld/refresh.ts:100`,
`systems/sync/cloudSync.ts:29`, `systems/sync/cloudSync.ts:48`); there is no
`XMLHttpRequest`, no `axios`, no WebView, no remote-image `source={{ uri }}`
(the one `uri` source, `components/phone/gallery/Gallery.tsx:16`, is a local
file), and no OTA updates (`expo-updates` is not a dependency;
`expo.modules.updates.ENABLED` is `false` in the generated manifest).
`systems/sync/__tests__/networkSurface.test.ts` now fails if a fifth appears.

### 1a. Real-world news and trends — Google News / Google Trends RSS

| | |
| --- | --- |
| Where | `systems/realworld/refresh.ts:100` (`getText`), URLs built at `refresh.ts:76-96` (`feedsFor`) |
| When | On phone-app open, at most every 3 h (`refresh.ts:20`, `refresh.ts:124`); forced when the player turns the setting on (`components/identity/SettingsSheet.tsx:71`) |
| Gate | `useSettingsStore.realWorld` (`refresh.ts:123`) |
| Default | **Was `true`** (`store/settingsStore.ts:36`). Changed to `false` + flag-forced off in A10 |
| Leaves the device | The request URL and headers only: a two-letter region code, a hard-coded Chrome-on-Android `User-Agent` (`refresh.ts:101`), and — unavoidably, as with any HTTP request — the device's IP address, which Google sees |
| Does NOT leave | Nothing about the player, the save, the career or the photos is in the URL or the body. There is no body: these are `GET`s of public feeds |
| Region | Derived from the phone's time zone (`refresh.ts:52-62`, `Intl.DateTimeFormat().resolvedOptions().timeZone`) — **no location permission, no IP geolocation call** |

**OK** as a data flow (public feeds, no player data), with two facts that
belong in the privacy policy: Google receives the device IP and a coarse
region, and this happens without a consent prompt today. A10 turns the lane
off for launch, which removes the flow entirely from the beta build.

Everything a story is allowed to be about is screened on-device, default-deny,
before anyone in the game mentions it (`systems/realworld/screen.ts`).

### 1b. AI text proxy — `POST {BACKEND_URL}/ai/generate`

| | |
| --- | --- |
| Where | `ai/providers/openai.ts:43`; only reachable through `ai/gateway.ts:23` (`requestGeneration`), which is the single entry point for all generation |
| When | Only when the gateway misses its cache and the router picks cloud (`ai/providers/router.ts:14-24`) |
| Gates (all four) | `isAiCloudEnabled()` setting · `BACKEND_URL` non-empty · client budget `canSpendCloud` · provider healthy |
| Default | **Never fires.** `app.json` ships `extra.backendUrl: ""` and `extra.aiEnabled: false`, so `BACKEND_URL` is `''` (`constants/aiConfig.ts:25`) and `AI_CLOUD_ENABLED_DEFAULT` is `false` (`constants/aiConfig.ts:35`); the Settings toggle is disabled with no backend (`SettingsSheet.tsx:90`) |
| Request body | `feature`, `system`, `promptText`, `maxOutputTokens`, `temperature` (`openai.ts:46-52`) |

`promptText` is built by `ai/prompts/index.ts:64` from the career capsule
(`ai/memory/capsule.ts:75-90`) rendered by `ai/memory/compress.ts:16-42`. The
capsule is the only view of the save any provider ever gets. It carries:

| Capsule field | Source | Kind |
| --- | --- | --- |
| `artistName` | `player.artistName`, typed at `app/onboarding.tsx:318` | **player free text** |
| `latestTrack` | song title, typed at `app/(create)/finalize.tsx:243` | **player free text** |
| `memorableBeats[].summary` | `careerStore.history`, sim-generated, 90 chars max (`capsule.ts:46`) | generated text |
| `topRival.name` | NPC artist name from `data/` | generated |
| `genre`, `fameTier`, `fanBand`, `reputationTier`, `arcPhase`, `momentum`, `activeControversy.kind/heat`, `moodTags` | derived stats and enums | buckets/enums |

**RISK (R1) — player-typed free text reaches the backend and its upstream LLM
when the player turns cloud AI on.** Two fields: the artist name and the
latest song title. A player who types their own legal name as their artist
name has sent it. Not fixed, because the feature is the artist's name — the
generated posts are about them by name, so stripping it would not leave a
working feature. Mitigations already in place: off by default, no backend
shipped, explicit player toggle. What the owner must do: say this plainly in
the privacy policy and in the toggle's own copy before any backend is
configured, and never pre-enable it in a build.

Confirmed NOT in the capsule or any prompt: `player.realName`
(`app/onboarding.tsx:306`, the "REAL NAME" field) — its only readers are
`systems/legacy/chronicleEngine.ts:295`, `systems/life/endingEngine.ts:110`,
`systems/life/peopleEngine.ts:64` and `app/you-modal.tsx:133`, all on-device.
Also not sent: typed lyrics (`buildLyricPrompt` takes a theme and a line
count, `ai/prompts/contentPrompts.ts:109-121`), captions, comments, DMs,
label name, era name, typed locations, and anything photo-derived (§2).

### 1c. Community sync — `{BACKEND_URL}/community/*`

| | |
| --- | --- |
| Where | `systems/sync/cloudSync.ts:29` (GET `legends`, `hall-of-fame`, `charts`, `season`, `events`), `cloudSync.ts:48` (POST `publish`) |
| Gate | `cloudSync.online = BACKEND_URL.length > 0` (`cloudSync.ts:41`); `getSyncAdapter()` returns `localSync` otherwise (`systems/sync/index.ts:16`) |
| Default | **Never fires** — no backend URL ships |
| GET callers | `systems/community/index.ts:14`, `components/story/BloodlineZoom.tsx:66`. Read-only; nothing about the player is in the request |
| POST body | `artistName`, `tagline`, `signatureMoment`, `legacyTier`, `legacyTotal` (`cloudSync.ts:51-57`) — the first three are player free text or free-text-derived |

**FIX** — `publishCareer` has **no call site in the app**: the only references
are the interface (`types/sync.ts:66`), the local no-op
(`systems/sync/localSync.ts:53`) and the backend route. So nothing is uploaded
today even with a backend configured. To keep it that way by construction
rather than by accident, it is now behind its own flag,
the `communityPublish` flag, default **false**
(`constants/featureFlags.ts`), checked at `cloudSync.ts` before the POST, with
a test. Wiring an upload later therefore takes a deliberate flag flip, and
needs a consent decision first.

### 1d. Link-outs (the player taps, the OS opens)

| Path | Where | What leaves |
| --- | --- | --- |
| Open a real news article | `systems/realworld/openLink.ts:14` (in-app browser) / `:21` (system browser); called only from `components/phone/apps/vibeify/screens.tsx` (a podcast episode's source link) | The article URL the player tapped, to Google News and the publisher. Dead with the news lane off (A10) — no real headlines exist to tap |
| Open OS settings | `components/phone/gallery/useGallery.ts:103` (`Linking.openSettings`) | Nothing |

`openLink` refuses anything that is not `http(s)` (`openLink.ts:9`). **OK.**

### 1e. Shares and exports (player-initiated, OS share sheet)

| Path | Where | What leaves |
| --- | --- | --- |
| Career story card (PNG) | `systems/share/shareImage.ts:30` | A rendered card: artist name, stats, the game name. Goes wherever the player sends it |
| Legacy story card | `systems/legacy/storyCard.ts:83` | Same shape |
| Studio export | `audio/export/exporter.ts:117` | The recorded vocal file / beat manifest |

Nothing is uploaded by the app; the OS share sheet hands the file to an app
the player picks. **OK** — this is user-initiated transfer, not collection.
Worth one line in the policy: what a shared card contains.

---

## 2. The real-photo path, end to end

The rule is: nothing negative about a player's real photos, ever, and nothing
derived from them leaves the phone. Here is the whole path.

| Step | Where | What exists at this step |
| --- | --- | --- |
| 1. Ask | `systems/social/deviceGallery.ts:63` (`requestPermissions(false, ['photo'])`) | OS photo permission; Android 14 "limited" supported (`deviceGallery.ts:73`) |
| 2. Browse | `deviceGallery.ts:82` (`getAssetsAsync`) | Asset id, uri, w, h, creation time — in memory, for the picker |
| 3. Copy on post | `deviceGallery.ts:109` (`importPhoto`) | A JPEG re-encoded at ≤1080px long side (`compress: 0.86`) written to `Paths.document/real-photos` — **app-private storage** |
| 4. Read | `systems/social/sense/index.ts:66-67` → `modules/photo-sense` (ML Kit on-device) | `labels[]`, `faces[]` (boxes + smile), `text` (char/line/block counts and coverage — **never the words**, `modules/photo-sense/index.ts:18`), camera/front flags |
| 5. Reduce | `sense/index.ts:79` → `readPhoto()` in `sense/classify.ts` | The raw signals are consumed here and discarded. What survives is `PhotoRead = { kind, confidence, via }` — e.g. `{ kind: 'pet' }` |
| 6. Store | `store/realPhotoStore.ts:72-75` → `save_data` row `realPhotos` | `{ key, uri, w, h, at }` per photo. **No pixels, no labels, no faces, no text stats, no original path** |
| 7. Protect | `systems/social/protect.ts` | `isProtected()` marks the post; `guardThread()` drops anything not on the vetted positive list; `reusable()` is `false` so no meme, screenshot, news embed or AI rewrite may touch it |
| 8. Delete | `realPhotoStore.ts:77` (`reset`, on retirement) and `realPhotoStore.ts:59` (`load` prunes copies no post uses, plus `deleteOrphanCopies`) | Copies are deleted from disk |

**Proof that nothing photo-derived can reach the network, analytics or a
prompt**, by construction:

1. The network surface is the four `fetch` calls in §1. Their bodies are built
   from: an AI capsule (`ai/memory/capsule.ts:75-90` — enumerated above, no
   photo field exists in `CareerCapsule`), five story-card scalars
   (`cloudSync.ts:51-57`), or nothing at all (RSS `GET`s).
2. The AI enhancer refuses protected posts before a prompt is built:
   `ai/pipelines/socialEnhancer.ts:61` filters on `reusable(p)`.
3. Prompts are only ever built by `buildFeaturePrompt`
   (`ai/prompts/index.ts:64`) from the capsule and enum-ish `params`; no
   builder takes a post, a photo, a `PhotoRead` or a `SenseResult`.
4. Telemetry (A4/A5) cannot carry it: properties are numbers, booleans and
   short enums against a name allowlist, and free text is rejected at the
   boundary (`systems/telemetry/events.ts`, with tests).
5. `systems/social/__tests__/photoPrivacy.test.ts` (new) asserts 1–3 against
   the actual source: no photo/sense symbol appears in the capsule, the
   compressor, any prompt builder, any network module or the telemetry
   taxonomy, and the capsule type has no photo-shaped field.

**OK**, with one **FIX** found while tracing it: `senseAvailable()` returned
`PhotoSense !== null`, which is `true` when the optional native module
resolves to `undefined` rather than `null`. The whole module is now a set of
safe wrappers (`modules/photo-sense/index.ts`), and availability is
`photoSenseAvailable()` — truthiness, plus a platform check (also A6).

A note on scope, for the policy: the game reads photos the player explicitly
picks in the in-app gallery, re-encodes a copy into private storage, and keeps
that copy until the post goes or the career ends. It never writes to the
device gallery (`app.json` sets `savePhotosPermission: false`) and never reads
location from a photo (`isAccessMediaLocationEnabled: false`).

---

## 3. The backend (`backend/src`) — what it logs and stores

Runs only if the owner deploys it and points `extra.backendUrl` at it. Not
shipped in the beta.

| Question | Answer |
| --- | --- |
| What it logs | Two `console.error` lines: `[ai/generate] upstream error: <message>` (`backend/src/routes/ai.ts:57`) and `[unhandled] <message>` (`backend/src/index.ts:40`). Plus three boot lines (`index.ts:45-47`) |
| Does it log prompts? | **No.** No prompt text, no response text, no request body is written to any log by this code |
| Does it log IPs? | **Not by this code** — there is no access-log middleware (no `morgan`). The host does: Render's platform logs record request lines and client IPs for its own retention window, which is a hosting fact the owner must state in the policy |
| What it stores | `backend/src/store/community.ts:69` — one in-process array of published careers, capped at 1000 (`:70`). No database, no disk, no file writes |
| Retention | **Process lifetime.** A restart or redeploy empties it (`store/community.ts:3-10` says so explicitly) |
| Upstream | `backend/src/services/llm.ts:26` posts `system` + `promptText` to `LLM_BASE_URL` (default OpenAI chat-completions) with the server-side key. Whatever is in the prompt reaches that vendor and is subject to the vendor's retention, not this code's |
| Key handling | `AI_API_KEY` read once from env (`backend/src/env.ts:32`); never returned, logged or sent to the client |
| Moderation | Every cloud line is screened server-side before it is returned (`routes/ai.ts:46`, `services/moderation.ts`) |

**RISK (R2) — `POST /community/publish` is unauthenticated and the default
`ALLOWED_ORIGINS` is `*`** (`backend/src/env.ts:29`, `index.ts:19`). If the
backend is ever deployed with `COMMUNITY_ENABLED=true`, anyone can write
arbitrary `artistName` / `tagline` / `signatureMoment` strings into the
legends list other players read. Not fixed here: it is a backend decision
(auth, rate limit, or leave community disabled). The app side is now flag-off
anyway (§1c). Recommendation for deploy day: `COMMUNITY_ENABLED=false` and a
real `ALLOWED_ORIGINS`.

**RISK (R3) — published strings are player free text shown to other players.**
If community publishing is ever enabled, `artistName`, `tagline` and
`signatureMoment` are user-generated content visible to others, which brings
UGC obligations (moderation, reporting, blocking) that the beta does not have.
The server's `screenLines` is applied to AI output, not to published cards
(`routes/community.ts:26` stores the card as-is). Keep publishing off until
there is a moderation answer.

---

## 4. On-device personal data

SQLite database `starrise.db` (`database/db.ts:7`), app-private.

| Table | Holds | Cleared by |
| --- | --- | --- |
| `save_data` | The whole save as JSON blobs per key: player (incl. `realName`, `artistName`, city, portrait), songs and lyrics, social posts the player wrote, people/relationships, money, settings, `realPhotos` (keys + private file uris) | `clearAllData()` (`database/gameRepository.ts:212`), called on retirement (`systems/legacy/retirement.ts:95`) |
| `event_log` | `event_id`, `choice_id`, `category`, `flavor_text`, `week` (`db.ts:24`) | same |
| `social_history` | Past feed posts as JSON (`db.ts:34`) | same |
| `ai_cache` | Generated text keyed by a capsule signature (`db.ts:41`) | same |
| `meta_profile` | Cross-save legacy, bloodlines, perks (`db.ts:52`) | **Deliberately not cleared** (`gameRepository.ts:208`) |
| `premium_account` | Cosmetic entitlements, soft currency (`db.ts:61`) | **Deliberately not cleared** |

Files on disk: private photo copies in `<documents>/real-photos`
(`deviceGallery.ts:97-103`), studio recordings and exports under the app's
own directories.

Deletion story for the policy: everything above is inside the app's private
storage, so uninstalling the app deletes all of it. In-app, retirement clears
the career tables; `meta_profile` and `premium_account` survive by design, and
there is **no in-app "delete everything" button** today.

**RISK (R4) — no in-app data reset.** Play does not require one for purely
local data (uninstall suffices, and the Data Safety form has a "data is not
collected" path), but a "Delete all game data" row in Settings is cheap and
answers the question before a reviewer asks it. Not added here: it would wipe
`meta_profile` and `premium_account`, i.e. a product decision about what a
reset means for paid cosmetics.

### Permissions: declared versus used

| Permission | Declared | Used by | Verdict |
| --- | --- | --- | --- |
| `RECORD_AUDIO` | `app.json` android.permissions | Studio vocal recording, `audio/recording/recorder.ts:16` | **OK**, with a prompt string (`app.json` expo-audio plugin) |
| `MODIFY_AUDIO_SETTINGS` | `app.json` | `setAudioModeAsync`, `audio/recording/recorder.ts:35,49` | **OK** |
| `POST_NOTIFICATIONS` | `app.json` + `modules/phone-notifications/android/src/main/AndroidManifest.xml` | `systems/notifications/deliver.ts:111` | **OK** |
| `READ_MEDIA_IMAGES`, `READ_MEDIA_VISUAL_USER_SELECTED` | added by the `expo-media-library` plugin (`app.json`, `granularPermissions: ["photo"]`) | `systems/social/deviceGallery.ts:56,66,84` | **OK**, with a prompt string |
| `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` | added by `expo-media-library` for pre-Android-13 | nothing writes to the gallery (`savePhotosPermission: false`) | **RISK (R5)** |
| `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `INTERNET` | prebuild/library defaults | `VIBRATE`: `expo-haptics`. `SYSTEM_ALERT_WINDOW`: dev-client debug manifest (`android/app/src/debug/AndroidManifest.xml:4`) and the generated main manifest | **RISK (R5)** |

The permission list above is read from `android/app/src/main/AndroidManifest.xml`,
which is **generated** (`/android` is gitignored) by the local dev build. The
release manifest is whatever EAS generates from `app.json`.

**RISK (R5) — unverified release permission set.** `WRITE_EXTERNAL_STORAGE`
and especially `SYSTEM_ALERT_WINDOW` ("draw over other apps") attract Play
review questions and neither is needed by the app's own code. The owner should
check the release manifest after the first EAS build, and if either is present,
trim it with `android.blockedPermissions` in `app.json`. Not done here: it
changes native config, cannot be verified without a build, and blocking the
storage pair can affect `expo-media-library` on Android 12 and below.

---

## 5. Answers to the Play Data Safety questions

Per data type, as plain facts about the **beta build** (news lane off, no
backend URL, no analytics vendor, telemetry consent not granted). "Collected"
means it leaves the device, which is how Play defines it — on-device-only
processing is not collection.

| Data type | Collected? | Shared? | Required or optional | In transit | Deletable |
| --- | --- | --- | --- | --- | --- |
| Name, email, phone, address | **No.** The typed `realName` and `artistName` stay in `save_data` | No | n/a | n/a | Uninstall; retirement clears the career |
| Photos | **No.** Picked photos are copied into private app storage and read by on-device ML Kit; nothing photo-derived leaves | No | Optional — the game plays fully without photo access | n/a | Uninstall; copies deleted on retirement and when a post goes |
| Audio (voice recordings) | **No.** Studio recordings stay in app storage; export goes only where the player sends it via the OS share sheet | No | Optional | n/a | Uninstall |
| Location | **No.** No location permission. Region is inferred from the phone's time zone on-device (`refresh.ts:52`) | No | n/a | n/a | n/a |
| Contacts, calendar, SMS, call log | **No.** No permission, no API use | No | n/a | n/a | n/a |
| Device or other IDs (ad id, device id) | **No.** None read. The telemetry install id (A4) is a random UUID created only after consent and deleted when consent is withdrawn — and nothing is sent at all with no vendor configured | No | n/a | Yes, from Settings |
| App activity / analytics | **No** in the beta: the default adapter is a local no-op and consent defaults to not-granted (`systems/telemetry/`). If the owner configures a vendor **and** the player grants consent, it becomes "collected: app interactions", numbers/booleans/enums only, never content | No | Optional, opt-in | HTTPS (vendor) | Yes — toggle off deletes the install id |
| Crash logs | **No** in the beta; same seam, same consent gate (`systems/telemetry/crash.ts`), with message text stripped | No | Optional, opt-in | HTTPS (vendor) | Yes |
| Purchases | No purchase flow is wired (`systems/premium/billing.ts` is a disabled seam) | No | n/a | n/a | n/a |
| Files and docs, messages, health, financial info | **No** | No | n/a | n/a | n/a |
| Web browsing | **No** | No | n/a | n/a | n/a |

Two answers change if the owner flips a switch, so they must be re-answered
per build:

- **News lane on** (`REALWORLD_ENABLED` + the player's setting): the app
  requests public Google RSS feeds. Google receives the device IP and a
  region code. No player data is sent, so this is still not "collection" of a
  listed data type, but it is third-party contact that belongs in the policy.
- **Cloud AI on** (a configured `backendUrl` **and** the player's toggle): the
  artist name and latest song title — player free text — reach the owner's
  backend and its upstream LLM vendor. That is collection of user-generated
  content, and it must be declared, with the vendor named.

Security in transit: every URL in the codebase is `https`
(`refresh.ts:76-96`); `BACKEND_URL` is whatever the owner configures and must
be `https`. Cleartext is enabled only in the dev-client debug manifest
(`android/app/src/debug/AndroidManifest.xml:6`), not in release.

---

## 6. Findings summary

| ID | Tag | Finding | State |
| --- | --- | --- | --- |
| — | FIX | `publishCareer` upload path had no flag; now behind the `communityPublish` flag, default false, with a test | Fixed (A3) |
| — | FIX | `senseAvailable()` used `!== null`, true when the optional module is `undefined` | Fixed (A6) |
| — | FIX | News lane defaulted on, fetching on app open with no consent step | Fixed (A10) |
| R1 | RISK | Artist name and song title (player free text) reach the backend + LLM when cloud AI is on | Owner: disclose; keep off |
| R2 | RISK | Backend `/community/publish` is unauthenticated, `ALLOWED_ORIGINS` defaults to `*` | Owner: backend config |
| R3 | RISK | Published cards would be unmoderated UGC shown to other players | Owner: keep publishing off |
| R4 | RISK | No in-app "delete all data" (uninstall only; `meta_profile`/`premium_account` survive retirement) | Owner: product decision |
| R5 | RISK | Release permission set unverified; `SYSTEM_ALERT_WINDOW` / `WRITE_EXTERNAL_STORAGE` not needed by app code | Owner: check after first EAS build |
