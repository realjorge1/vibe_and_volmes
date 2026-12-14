# Look-alike review

The game contains a fictional phone with four fictional apps: three social
(Chirp, VibeGram, TokTalk) and one music-streaming app (Vibeify). They are
written to feel like the real internet, so some of them resembled real
products closely enough to be worth reviewing before the game is published.

**Update (2026-11-23):** the fourth app was a news aggregator, VibeNews. It
has been replaced by **Vibeify**, a music-streaming app, on the same internal
platform slot (`vibestream`). The news copy the game still writes for that
slot is carried inside Vibeify as podcast episodes. The sections below have
been updated for the new app; the entries for the removed news app are kept
where they record what was changed and why, marked **(removed)**.

This page is a factual inventory for counsel: every element we judged
distinctive, what it resembled, and what was done. It is not a legal opinion.

**Policy applied** (`LOOKALIKE_POLICY: remove brand marks only`): keep the
parody names, the generic layouts and the behaviour; remove distinctive brand
marks — logo shapes, signature gradients, exact brand glyphs, and anything
that reads as a real brand's trade dress.

**Where the apps live:** `components/phone/apps/{chirp,vibegram,toktalk,vibeify}`,
plus the shared phone chrome in `components/phone/` (`AppIcon.tsx`,
`Avatar.tsx`, `bits.tsx`, `Comments.tsx`), the platform identities in
`data/social/platforms.ts`, and the notification channel colours in
`systems/notifications/compose.ts`. The brand marks were concentrated in the
shared chrome rather than inside the four app folders, so the review covers
all of it.

**What this review did NOT do:** change any layout, screen, flow or
behaviour. Nothing was redesigned. Every change below is a colour value, a
glyph choice, a font choice, or a comment.

---

## 1. App names

| Name | Resembles | Action |
| --- | --- | --- |
| Chirp | X / Twitter (a bird-call verb; "chirp" is not a mark they own, but the association is deliberate) | **Kept** — per policy |
| VibeGram | Instagram (the `-gram` suffix) | **Kept** — per policy. Flagged for counsel: the suffix is the strongest naming echo in the game |
| TokTalk | TikTok (the `Tok` element, and the rhyme) | **Kept** — per policy. Flagged for counsel alongside VibeGram |
| VibeNews | Google News (generic words) | **Removed** — the app is gone (replaced by Vibeify) |
| Vibeify | Spotify (the `-ify` suffix, and the category) | **Kept** — per policy. Flagged for counsel alongside `VibeGram` and `TokTalk`: like them, it borrows a distinctive element of a famous mark rather than merely evoking a category. The display name comes from the same one table (`data/social/platforms.ts` → `PLATFORMS.vibestream.name`) plus the notification channel name in `systems/notifications/compose.ts`, so changing it is cheap |

Counsel's call, stated plainly: `VibeGram`, `TokTalk` and `Vibeify` borrow a
distinctive element of a famous mark rather than merely evoking a category. If
any name needs to change, they are the three, and the change is cheap: the display names
come from one table (`data/social/platforms.ts` → `PLATFORMS[*].name`) plus
the notification channel names in `systems/notifications/compose.ts`; the
internal platform ids (`chirper`, `flashpic`, `tunetok`, `vibestream`) are
separate and would not need to move.

## 2. App icons (home screen) — changed, then put back behind a flag

> **Update (2026-11-27) — the owner reversed this section.** The neutral marks
> below read as invented, which broke the realism bar the game is built on: a
> fake phone whose apps wear nobody's icon is the first thing that tells the
> player none of it is real. The look-alike icons are back **on by default**,
> and the neutral set below is what the build falls back to.
>
> - **The gate:** `brandAppIcons` in `constants/featureFlags.ts`, default
>   `true`, env `EXPO_PUBLIC_FF_BRAND_APP_ICONS=0` to turn it off. With it off,
>   every icon in the game falls back to exactly the neutral face in the table
>   below, and nothing else changes — the marks and gradients were never
>   deleted. One build flag is the whole switch; `npm test` holds the claim
>   that the flag is actually read.
> - **What is on screen with the flag on:** each app's face carries the brand
>   glyph the icon fonts the app already bundles ship — Ionicons
>   `logo-twitter`, `logo-instagram`, `logo-tiktok`, and
>   MaterialCommunityIcons `spotify` — on that product's own gradient, with
>   TikTok's chromatic split restored (`#25F4EE` / `#FE2C55`), Instagram's
>   sunset run (`#FEDA75 → #FA7E1E → #D62976 → #962FBF → #4F5BD5`), Twitter's
>   blue (`#1D9BF0`) and Spotify's green (`#1ED760`) on black. These are the
>   real marks and the real brand hexes. **This is the strongest trade-dress
>   exposure in the game** — stronger than the three names in section 1 — and
>   counsel should be shown this entry first.
> - **Scope:** the icon faces only, via `AppFace` in
>   `components/phone/AppIcon.tsx`, which is also what draws the small app
>   marks on notification rows, post cards and the heads-up banner. Sections 3
>   to 6 below are untouched: the in-app screens still carry the game's own
>   palette, and the notification channel colours are still the game's.
> - **Single point of change:** `data/social/platforms.ts` →
>   `PLATFORMS[*].icon.brand`. Removing that one field per app, or shipping with
>   the flag off, returns the game to the state this section originally
>   described.

The icons were the clearest trade dress in the game: each one combined a real
logo's shape with its signature gradient. The table below records the pass
that removed them, and so describes the `brandAppIcons: false` build.

| Element | File | Resembled | Action |
| --- | --- | --- | --- |
| Chirp mark: a bird silhouette, white on a blue squircle | `components/phone/AppIcon.tsx` (`Mark`, `mark: 'bird'`), `data/social/platforms.ts` | Twitter's bird logo | **Changed** — mark is now `quote` (`format-quote-close`), a quotation mark |
| Chirp icon gradient `#5CC2FF → #1D8CF0 → #0B5FC4` | `data/social/platforms.ts` | Twitter's blue | **Changed** to `#8CC9FF → #4DA8FF → #1E5FB8`, derived from the game's own `COLORS.chirper` |
| VibeGram mark: a rounded-square outline with an inner ring and a dot top-right | `AppIcon.tsx` (`mark: 'lens'`, hand-drawn from three Views) | Instagram's camera glyph — the same construction | **Removed** — mark is now `photos` (`images`, a stack of photo frames). The hand-drawn lens code is gone, not merely recoloured |
| VibeGram icon gradient `#FFC65C → #FF5E62 → #E1306C → #8A3AB9` | `data/social/platforms.ts` | Instagram's sunset gradient; `#E1306C` and `#8A3AB9` are its published brand hexes | **Changed** to `#FF9BC8 → #FF5FA2 → #8B3FD0` — a pink-to-violet with no yellow/orange sweep, from the game's palette |
| TokTalk mark: one white music note with a cyan copy offset up-left and a red copy offset down-right | `AppIcon.tsx` (`mark: 'note'`) | TikTok's logo construction exactly (the chromatic split) and its brand hexes `#25F4EE` / `#FE2C55` | **Changed** — a single white note with the same neutral extrusion every other mark uses; no chromatic doubling, no brand hexes |
| VibeNews mark: a pulse line on a red gradient | `AppIcon.tsx` (`mark: 'pulse'`) | Nothing specific; red + news is a category convention | **(removed)** with the app. The `pulse` mark stays in `AppIcon.tsx` and is unused |
| Vibeify mark: four straight equalizer bars, white on a violet gradient | `AppIcon.tsx` (`mark: 'wave'`), `data/social/platforms.ts` | Spotify's logo is **three curved bars inside a green circle**. This is deliberately none of those three things: straight bars of uneven height, no circle, no green. Drawn with the same neutral extrusion every other mark uses | **New** — written to avoid the mark, not to approach it |
| Vibeify icon gradient `#C7B2FF → #8B6CFF → #4B2BA8` | `data/social/platforms.ts` | Spotify's brand is a single green (`#1DB954` / `#1ED760`) on black | **New** — the game's own violet (`COLORS.vibestream`, `COLORS.primary`). No green appears anywhere in Vibeify |
| Icon body: glossy squircle, extruded edge, top-lit, red count badge | `AppIcon.tsx` | Platform convention (Android/iOS icon grammar, used by thousands of apps) | **Kept** |

## 3. Brand colours — changed

Each app's palette contained the real product's exact published accent hexes.
Neutral greys and the white/black canvases were left alone: they are not
distinctive, and changing them would be a redesign.

| Was | Belonged to | Now | Files |
| --- | --- | --- | --- |
| `#1DA1F2`, `#1D9BF0` | Twitter / X blue | `#4DA8FF` (game `COLORS.chirper`) | `data/social/platforms.ts`, `components/phone/apps/chirp/parts.tsx`, `components/phone/bits.tsx`, `components/phone/apps/vibenews/VibeNewsApp.tsx`, `components/visuals/PostMedia.tsx`, `systems/notifications/compose.ts`, `systems/visuals/scenes.ts` |
| `#F91880` | X's like pink | `#FF4FA3` (game `COLORS.secondary`) | `chirp/parts.tsx`, `vibenews/VibeNewsApp.tsx` |
| `#00BA7C` | X's repost green | `#3BE8A6` (game `COLORS.positive`) | `chirp/parts.tsx` |
| `#0F1419` | X's text near-black | `#101218` | `chirp/ChirpApp.tsx`, `components/visuals/PostMedia.tsx` |
| `#E1306C`, `#8A3AB9`, `#FF5E62`, `#FFC65C` | Instagram's gradient palette | `#FF5FA2`, `#8B6CFF`, `#FF5FA2`, `#36D6FF` | `data/social/platforms.ts`, `components/phone/Avatar.tsx` (story ring), `vibegram/Stories.tsx`, `systems/notifications/compose.ts` |
| `#0095F6` | Instagram's action blue | `#59B2FF` | `vibegram/parts.tsx`, `components/phone/Comments.tsx`, `components/phone/bits.tsx`, `components/visuals/PostMedia.tsx` |
| `#FF3040` | Instagram's like red | `#FF5470` (game `COLORS.negative`) | `vibegram/parts.tsx`, `vibegram/Stories.tsx`, `components/phone/Comments.tsx` |
| `#FE2C55`, `#25F4EE` | TikTok's brand red and cyan | `#FF4FA3`, `#2FE6D2` (game `COLORS.secondary`, `COLORS.tunetok`) | `toktalk/screens.tsx`, `components/phone/AppIcon.tsx`, `components/phone/Comments.tsx`, `systems/notifications/compose.ts` |
| `#69C9D0`, `#20D5EC` | TikTok's secondary cyans (palette, verified badge) | `#2FE6D2` | `data/social/platforms.ts`, `components/phone/bits.tsx` |
| `#0B57D0`, `#D3E3FD`, `#E9EEF6`, `#F3F6FC` | Google's Material 3 / Google News tokens | `#3B5BDB`, `#DEE4FA`, `#EBEFF8`, `#F4F6FB` | `vibenews/VibeNewsApp.tsx` **(removed with the app)** |
| `#E3294A` on the news notification channel | nothing specific | `#A08BFF` (game `COLORS.vibestream`) | `systems/notifications/compose.ts` |
| *(never used)* `#1DB954`, `#1ED760` | Spotify's greens | **not used.** Vibeify's accent is `#A08BFF`, its canvas `#0B0A12` | `components/phone/apps/vibeify/parts.tsx` (`V`) |
| `#0B57D0` on a white in-app browser toolbar | Google's Custom Tab chrome | `#8B6CFF` on `#14112A`, the game's own | `systems/realworld/openLink.ts` |
| `#00A884`, `#E0245E` | WhatsApp green, old Twitter red (inside a list of letter-avatar colours) | `#3BE8A6`, `#FF4FA3` | `systems/visuals/scenes.ts` |

Notification channel colours (`systems/notifications/compose.ts`) matter more
than they look: Android tints a real notification with them, outside the game.
They now carry the game's palette.

## 4. Wordmark — changed

| Element | File | Resembled | Action |
| --- | --- | --- | --- |
| "VibeGram" set in Grand Hotel, a script face | `vibegram/parts.tsx` (`Wordmark`) | Instagram's wordmark, which is set in a similar script (the code comment said so: *"the script face the real wordmark uses"*) | **Changed** to the game's own display face, `Unbounded_700Bold`. The word is unchanged; the lettering is no longer the real wordmark's style |

Side effect: `@expo-google-fonts/grand-hotel` is now unused. It is still
loaded in `app/_layout.tsx`; see the report — dropping it is an optional
bundle-size cleanup, not a legal matter.

## 5. Kept deliberately — generic patterns, not marks

| Element | Files | Why kept |
| --- | --- | --- |
| Lights-out black timeline, collapsing header, tabbed feed | `chirp/` | Layout convention. The policy keeps generic layouts |
| Stories row of circular avatars with a coloured ring for unseen | `components/phone/Avatar.tsx`, `vibegram/Stories.tsx` | The pattern is used across the industry (Snapchat, WhatsApp, LinkedIn, YouTube). Only the exact gradient was Instagram's, and it changed |
| Full-screen vertical video feed with a right-hand action rail | `toktalk/` | Pattern, now used by every major platform |
| Compose "+" key with two coloured edges | `toktalk/TokTalkApp.tsx` | A plus button. Its edge colours were TikTok's and are now the game's. **Eyeball this one on device** |
| Verified badge: a check in a scalloped circle (`check-decagram`) | `components/phone/bits.tsx` | A stock Material Community icon, not a copy of either platform's badge art. Colour changed off both brands' blues |
| Dark canvas, bottom tab bar of Home / Search / Your Library, cover-art shelves, a mini-player docked above the tabs, a full-screen now-playing sheet | `vibeify/` | The grammar of every music app (Apple Music, YouTube Music, Deezer, Tidal, Amazon Music). The policy keeps generic layouts; what was avoided is the brand — see §2 and §3 |
| Artist page: hero photo, "N monthly listeners", a Popular list, Discography, Fans also like, About | `vibeify/screens.tsx` | Category convention and, for "monthly listeners", the standard term of art. The numbers are the game's own simulation |
| "Vibeify for Artists" (a separate stats view for the player's own music) | `vibeify/screens.tsx` | Mirrors a category convention (Spotify for Artists, Apple Music for Artists, YouTube Analytics). The name follows the app's own name |
| Playlist names — Top 50: The World, Fresh Drop, Daily Vibe 1–3, Your Monthly Find, Late Night Drive, Gym Reset, Sad Hours, This Is You | `systems/vibeify/catalog.ts` | **Written for this game.** Real editorial playlists are brands, so none of Spotify's are used: no "Discover Weekly", "Release Radar", "RapCaviar", "New Music Friday", "Today's Top Hits", "On Repeat" or "Your Heavy Rotation". "This Is You" is a nod to a format ("This Is <artist>") rather than a specific list |
| 4:5 to 1.91:1 feed aspect bounds | `vibegram/parts.tsx` | Functional constraint on photo framing, not expression |
| Engagement verbs and counters (like / repost / reply, follower counts) | all four | Functional |
| Real publication names ("ESPN", "The Verge") when the news lane is on | `systems/realworld/` | Factual attribution of a real headline to its real publisher — and the lane is **off for launch** (see A10 and `data-flow-audit.md §1a`) |

## 6. What the owner should eyeball on device

I cannot see the screens; these are rendered views, and some of them are
drawn from code rather than from image assets. Please look at each of these
and judge it as a stranger would, side by side with the real app if useful:

1. **The phone home screen** — all four icons together. The question is not
   "is this the same icon" but "would someone glancing at it think this is a
   screenshot of the real app grid". Check that the Chirp quote mark reads as
   a quote and not as a bird-ish blob at icon size, and that the VibeGram
   stacked-photos mark reads clearly at 64px.
2. **VibeGram header** — the wordmark in Unbounded at the new size. It should
   fit the header without wrapping or clipping at the smallest phone width;
   the old script face was wider per character, so the size was reduced.
3. **VibeGram stories row** — the new ring gradient (cyan → violet → pink)
   around avatars, and that unseen-vs-seen is still obvious.
4. **TokTalk** — the feed and the compose "+" key with the teal/pink edges,
   plus the like heart and the comment sheet in the new pink.
5. **Chirp** — the header mark, the blue of links/buttons/DM bubbles, the
   like pink and the repost green. Check the new blue still passes as
   "tappable" against the black background.
6. **Vibeify** — the whole app is new. Look at the home screen icon beside the
   other three (does the equalizer mark read as bars, not as a logo?), the
   Home shelves, an artist page, and Vibeify for Artists. The question to ask
   is the same one: would a stranger glancing at it think this is a screenshot
   of the real service? Check specifically that nothing on screen is green.
7. **A real notification** from each app in the Android shade — the tint comes
   from `compose.ts` and is now the game's palette. (Needs the native build.)
8. **Dark/light contrast** anywhere a colour changed: nothing should have
   become hard to read, especially white text on the new VibeGram pink and
   the new TokTalk pink.

## 6b. Vibeify: what was deliberately avoided

Written down so the next reviewer does not have to re-derive it.

- **No green.** Spotify's brand is one green on black; Vibeify is the game's
  violet on near-black. The palette lives in one object
  (`components/phone/apps/vibeify/parts.tsx` → `V`).
- **No three curved bars, and no circle.** The icon mark is four straight bars
  of uneven height (`AppIcon.tsx`, `mark: 'wave'`).
- **No real editorial playlist names.** See §5.
- **No real artist, album or song names.** Everything Vibeify plays is either
  one of the player's own released tracks or a song the chart engine generated
  (`systems/vibeify/catalog.ts` builds only from `Track` and `NpcSong`).
- **No real cover art.** Covers are the game's own gradients plus the existing
  `data/coverArt` set.
- **No wordmark face.** The app name is set in the phone's system font, like
  every other label in the phone apps.

## 7. Residual risk, stated honestly

1. **The names.** `VibeGram` and `TokTalk` are the strongest remaining echoes
   and were kept per policy. This is the item for counsel.
2. **Cumulative impression.** Each element is now generic, but the apps are
   still *recognisable as* parodies of specific products, by design — a dark
   timeline called Chirp, a photo app called VibeGram, a vertical-video app
   called TokTalk. Parody and commentary are normally a defence for
   expressive works; whether that is enough here is a legal judgement, not a
   code change.
3. **Behaviour copied at the detail level.** Interactions were deliberately
   matched to feel real (the way the header hides, the way stories advance,
   the "Posting…" bar). Functional behaviour is not generally protected, but
   it contributes to the overall impression above.
4. **Nothing was verified on a screen.** Every change in this document is
   verified in source and by `tsc` + the test suite; none of it has been seen
   rendered. §6 is the list that closes that gap.
