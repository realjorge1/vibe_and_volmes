# Male 01 asset intake

**Disposition:** Approved character design. The standalone PNG is suitable for a fixed development preview. Modular production integration remains pending a layered master and registered exports.

## Source files and PNG inspection

Both supplied files exist with a literal double `.png.png` extension. Their single-extension paths do not exist. The preview uses the actual composite filename. Both sources were inspected in place and left intact.

| Source | IHDR | Alpha 0 | Alpha 1–254 | Alpha 255 | Nonzero-alpha bounds |
| --- | --- | ---: | ---: | ---: | --- |
| `docs/character-art/male-01-reference.png.png` | 1536 × 1024, 8-bit RGBA, PNG color type 6 | 0 | 1,572,864 | 0 | x [0,1536), y [0,1024) |
| `assets/characters/rigs/male/pilot/male-01-neutral-full-body-composite.png.png` | **1024 × 1536**, 8-bit RGBA, PNG color type 6 | 1,115,540 | 457,324 | 0 | x [31,1004), y [0,1536) |

Bounds use native PNG pixels and exclusive right and bottom edges. PNG headers and decoded pixel alpha were inspected independently. The reference is a landscape design sheet and stays outside the asset registry. Its printed coordinates were excluded from measurements.

The standalone composite passes the full-body dimension and RGBA requirements. At alpha ≥ 128, its visible silhouette is approximately **x [256,715), y [4,1533)**, leaving 256 px on the left, 309 px on the right, 4 px above the hair and 3 px below the shoe. The alpha threshold is a diagnostic measure, not an approved crop or rig frame. Low-alpha pixels reach both vertical edges, with a peak alpha of 21 at the top and 6 at the bottom. There is no opaque background rectangle. The faint edge spill is more apparent in the alpha scan than in the downscaled previews. The source looks coherent against both light and dark fills, with no prominent matte fringe at the tested scale. Vertical space is too tight to approve as a modular safe frame for taller hairstyles, headwear, or footwear.

The image has no fully opaque pixels. Most of the figure is close to opaque (424,924 pixels at alpha ≥ 240). Inspect and clean the matte against both backgrounds when exporting the layered master so overlapping parts do not make existing outlines or halos more visible.

## Provisional full-body anchors

[Anchor metadata](male-01-pilot-anchors.json) records landmarks measured from the standalone composite in native coordinates. Left and right refer to the character's anatomy. Eye centers and the visible ear are measured visually. Neck, shoulders, and waist are approximate placement guides. The pocketed right wrist and the cuff-covered ankle joints are listed as estimates separately. The far ear is omitted because it is hidden. No portrait anchors or approved rig coordinates are inferred from this composite.

## Development preview and verification

Open `/dev-male-character-preview` in an Expo development build. The route uses Phase 2's `CharacterImage` with one fixed source spanning the full canvas. The reference sheet, character catalogs, migration paths, and production screens are outside the preview. A release route visit redirects home.

| Case | Preview frame | Expected image geometry |
| --- | --- | --- |
| Light / dark contain | 144 × 216 | Full canvas at 144 × 216 |
| Square contain | 144 × 144 | 96 × 144 centered, 24 logical pixels of letterbox on either side |
| Square cover | 144 × 144 | 144 × 216 centered vertically, 36 logical pixels clipped from each vertical end |

The [offline compositing check](male-01-compositing-check.png) decodes the actual PNG and repeats the same fit equations at a larger size. Both backgrounds show through. Contain preserves the full silhouette, and cover intentionally crops the head and footwear without stretching the figure. This checks the source and geometry. Expo Image loading, clipping, and visual parity on a running target remain unverified.

TypeScript and focused ESLint for the preview passed. Metro served the exact pilot PNG as `HTTP 200 image/png`, and its SHA-256 matched the standalone source. The preview page failed to render because Metro could not resolve `expo-sqlite/web/wa-sqlite/wa-sqlite.wasm` through the existing app dependency graph. ADB showed no connected Android device or emulator. The compositing check is offline render evidence. An application screenshot remains pending.

## Outstanding artwork for the modular male rig

1. **Editable master with clean underpainting.** Deliver the neutral male pose as an editable layered source with a base under clothing and footwear, clean anatomy under occludable parts, and separated foreground or background passes where needed. The pocketed hand needs authored hand geometry and registered pocket-compatible layers, or a separate visible-hand neutral pose with its own compatible outfit variants.
2. **Two aligned views.** Supply independent 1024 × 1536 full-body and 768 × 768 portrait masters and transparent exports. Establish safe frames and body, face, and attachment anchors on the approved masters. Provide headwear and shoe clearance without clipping.
3. **Separate swappable art.** Provide body/skin and face passes, front and back hair where needed, facial hair, a neutral expression and an alternate expression, top, bottoms, shoes, and a separate accessory. Include clothing and hair overlaps, including seams where the pocketed hand meets garments. Include at least one matched alternate skin tone across visible skin and face pieces in both views.
4. **Registration and QA.** Deliver alpha-clean RGBA PNGs with per-pass bounds, rig/pose/view identifiers, supported tone and expression IDs, draw order and occlusion rules, 128 × 128 catalog thumbnails, and dressed comparison composites. Verify on light and dark backgrounds at authoring and in-game sizes before filling the production registry.

The flattened pilot already contains baked-in clothing, shoes, hair, facial hair, earring, expression, lighting, and occlusions. It provides no underlying pixels for swapping those parts. The approved visual design can guide the master, but the composite and reference sheet should stay whole.
