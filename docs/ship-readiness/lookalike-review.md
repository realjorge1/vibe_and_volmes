# Look-alike review

The game contains a fictional phone with four fictional social apps. They are
written to feel like the real internet, so some of them resembled real
products closely enough to be worth reviewing before the game is published.

This page is a factual inventory for counsel: every element we judged
distinctive, what it resembled, and what was done. It is not a legal opinion.

**Policy applied** (`LOOKALIKE_POLICY: remove brand marks only`): keep the
parody names, the generic layouts and the behaviour; remove distinctive brand
marks — logo shapes, signature gradients, exact brand glyphs, and anything
that reads as a real brand's trade dress.

**Where the apps live:** `components/phone/apps/{chirp,vibegram,toktalk,vibenews}`,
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
| VibeNews | Google News (generic words) | **Kept** — low risk |

Counsel's call, stated plainly: `VibeGram` and `TokTalk` borrow a distinctive
element of a famous mark rather than merely evoking a category. If any name
needs to change, they are the two, and the change is cheap: the display names
come from one table (`data/social/platforms.ts` → `PLATFORMS[*].name`) plus
the notification channel names in `systems/notifications/compose.ts`; the
internal platform ids (`chirper`, `flashpic`, `tunetok`, `vibestream`) are
separate and would not need to move.

## 2. App icons (home screen) — changed

The icons were the clearest trade dress in the game: each one combined a real
logo's shape with its signature gradient.

| Element | File | Resembled | Action |
| --- | --- | --- | --- |
| Chirp mark: a bird silhouette, white on a blue squircle | `components/phone/AppIcon.tsx` (`Mark`, `mark: 'bird'`), `data/social/platforms.ts` | Twitter's bird logo | **Changed** — mark is now `quote` (`format-quote-close`), a quotation mark |
| Chirp icon gradient `#5CC2FF → #1D8CF0 → #0B5FC4` | `data/social/platforms.ts` | Twitter's blue | **Changed** to `#8CC9FF → #4DA8FF → #1E5FB8`, derived from the game's own `COLORS.chirper` |
| VibeGram mark: a rounded-square outline with an inner ring and a dot top-right | `AppIcon.tsx` (`mark: 'lens'`, hand-drawn from three Views) | Instagram's camera glyph — the same construction | **Removed** — mark is now `photos` (`images`, a stack of photo frames). The hand-drawn lens code is gone, not merely recoloured |
| VibeGram icon gradient `#FFC65C → #FF5E62 → #E1306C → #8A3AB9` | `data/social/platforms.ts` | Instagram's sunset gradient; `#E1306C` and `#8A3AB9` are its published brand hexes | **Changed** to `#FF9BC8 → #FF5FA2 → #8B3FD0` — a pink-to-violet with no yellow/orange sweep, from the game's palette |
| TokTalk mark: one white music note with a cyan copy offset up-left and a red copy offset down-right | `AppIcon.tsx` (`mark: 'note'`) | TikTok's logo construction exactly (the chromatic split) and its brand hexes `#25F4EE` / `#FE2C55` | **Changed** — a single white note with the same neutral extrusion every other mark uses; no chromatic doubling, no brand hexes |
| VibeNews mark: a pulse line on a red gradient | `AppIcon.tsx` (`mark: 'pulse'`) | Nothing specific; red + news is a category convention | **Kept** |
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
| `#0B57D0`, `#D3E3FD`, `#E9EEF6`, `#F3F6FC` | Google's Material 3 / Google News tokens | `#3B5BDB`, `#DEE4FA`, `#EBEFF8`, `#F4F6FB` | `vibenews/VibeNewsApp.tsx` |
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
| Light Material news layout: briefing, top stories, "For you", newsstand | `vibenews/` | Google's Material Design is a published, openly licensed design system, and the layout is a category convention |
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
6. **VibeNews** — the new link blue and the chip/pill blues on white, and the
   embedded-post card (it carries the Chirp quote mark now).
7. **A real notification** from each app in the Android shade — the tint comes
   from `compose.ts` and is now the game's palette. (Needs the native build.)
8. **Dark/light contrast** anywhere a colour changed: nothing should have
   become hard to read, especially white text on the new VibeGram pink and
   the new TokTalk pink.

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
