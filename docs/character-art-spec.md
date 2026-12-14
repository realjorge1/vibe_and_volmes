# Character art specification

## Master artwork

Supply one semi-realistic stylized 2D master for each of the male and female rigs. Each rig needs two independently framed, geometrically aligned views.

| View | Canonical canvas | Deliverable |
| --- | --- | --- |
| Full body | 1024 × 1536 px | Neutral standing pose, head to shoes, hands readable and clear of the torso where practicable. Keep space for hair, footwear, and outerwear. |
| Portrait | 768 × 768 px | Neutral head-and-shoulders view with the same character geometry, proportions, eye line, lighting, and palette. Leave space for hair and accessories. |

Deliver editable layered masters plus lossless RGBA PNG exports with transparency outside the artwork. Use consistent angle, lighting direction, edge treatment, and shading across the two views and across both rigs. Include a modest neutral base and an example dressed composite for review. Export separate body/skin, face, hair front/back where needed, neutral expression, example garment, and one accessory. Supply one alternate skin tone and one alternate expression for both rigs to demonstrate that the geometry stays aligned. Provide face-frame guides, safe frames, and anchor overlays on separate non-exporting layers. Submit the reference composite and the corresponding layer metadata with each approved rig.

## Coordinates, framing, and anchors

The origin is the top-left pixel edge of the canonical canvas. X increases right, Y increases down. Bounds use integer pixel coordinates `x, y, width, height` with an exclusive right and bottom edge. A trimmed export's PNG dimensions must exactly match its bounds. Keep framing stable across all pieces in the same view. Full-canvas fixed NPC images use their view's canonical dimensions.

Record each rig's safe frame and facing direction. Provide view-specific anatomical anchors for left/right eyes, ears, shoulders, wrists, and ankles, plus neck and waist. Left and right refer to the character's anatomy. Only include visible or intentionally defined anchors. **All anatomical coordinates are provisional until the master character artwork is approved.** The current rig definitions contain empty anchor maps and full-canvas placeholder frames. Do not use those frames as approved placement guides.

## Layers and compatibility

Back-to-front passes are back accessory, back hair, body, face, expression, facial hair, bottoms, shoes, top, outerwear, front hair, jewellery, eyewear, headwear. A piece can specify multiple passes, each with its own bounds and asset. Layers sharing a pass render in stable authored order within a variant. Use different passes when layering depends on depth.

Declare the rig, pose, view, tone where applicable, and expression where applicable on every variant. Start with the `neutral` pose per rig. A view without authored art uses the renderer's legacy or missing-art fallback. Do not stretch a full-body cutout into a portrait. A piece can occupy additional slots, such as a one-piece outfit claiming bottoms. An occlusion rule can hide specific passes from another slot, such as headwear hiding front hair. Validate hood, collar, long hair, earrings, and shoe/pant seams with sample combinations.

Author skin-dependent variants against named tone IDs shared between body and exposed skin passes. Keep tones independent of face-preset IDs. Match hue, value, highlights, and shadow temperature at seams. Use tone-agnostic art for pieces compatible with every supported tone. Use expression-agnostic passes only where the anchors and silhouette remain consistent across expressions. Author neutral art and review smile and focused variants at both view sizes. Missing expression art falls back to neutral where available.

## Naming, delivery, and validation

- Use stable lowercase kebab-case IDs. For layer filenames use `{rig}-{pose}-{view}-{item}-{pass}[-{tone}][-{expression}].png`. Use `{npc-id}-{view}-{expression}.png` for fixed illustrations and `{item-id}-thumb.png` for thumbnails. Keep canonical IDs across art revisions and increment the registry revision when replacing an export.
- Supply dedicated 128 × 128 PNG thumbnails for catalog tiles, readable at 56–64 logical pixels on common screens. Crop to the item and keep visual framing consistent across the category. Prepare separate avatar thumbnails if feed profiling calls for them.
- Register approved PNGs with literal Metro `require()` calls. Check unique IDs, resolvable sources, exact canvas sizes, bounds, draw passes, supported variants, neutral fallbacks, valid slot references, and unambiguous NPC aliases with `validateCharacterCatalog`.
- At art intake, verify PNG headers, alpha, dimensions, actual pixels against declared bounds, alignment in a rendered composite, safe crops, continuity at seams, and visible results under both light and dark backgrounds. Metadata checks cannot verify transparent pixels or anatomy. Compare composites to the editable masters before publishing the registry.
- Keep source masters and provenance with the art handoff. The runtime pack contains approved exports. Placeholder files reserve the directory layout until those exports are supplied.
