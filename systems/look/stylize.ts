/**
 * Faces as illustration, not photography.
 *
 * Every person in this game — the artist, rivals, family, the strangers in
 * the apps — is a photograph from the synthetic pack. Next to a flat violet
 * interface a photograph reads as a stock image: a real human pasted into a
 * game. So nothing is redrawn and no new art is shipped; the photo is painted
 * at the moment it is drawn.
 *
 * The shader flattens the light into a few bands, repaints those bands in the
 * game's own colours, and lays a thin ink line where the picture changes
 * fastest. What comes out is a portrait in one consistent style, recognisably
 * a person and recognisably not a real one.
 *
 * Pure: the SkSL source and the numbers live here, the drawing lives in
 * components/look/StylizedPhoto.
 */

import type { Grade } from './condition';

/**
 * Off, and nothing draws through this yet: the shader and its numbers are
 * finished groundwork, parked on 2026-11-22 until the look is wanted. Turning
 * it on means pointing components/look/StylizedPhoto at the portraits.
 */
export const STYLIZED_FACES = false;

/** 0.2126 / 0.7152 / 0.0722 — how bright a colour reads to an eye. */
const LUMA = 'float3(0.2126, 0.7152, 0.0722)';

export const STYLIZE_SOURCE = `
uniform shader image;

uniform float bands;       // how many flat steps of light
uniform float amount;      // 0 photo … 1 fully painted
uniform float edge;        // ink line strength
uniform float grain;       // film grain
uniform float px;          // how far the ink line looks, in pixels
uniform float seed;        // so two faces don't grain alike
uniform float saturation;  // the condition's light
uniform float brightness;
uniform float warmth;
uniform float3 shadowCol;
uniform float3 midCol;
uniform float3 lightCol;

float lumaAt(float2 p) {
  float4 c = float4(image.eval(p));
  return dot(c.rgb / max(c.a, 0.0039), ${LUMA});
}

float hash(float2 p) {
  return fract(sin(dot(p, float2(127.1, 311.7)) + seed) * 43758.5453123);
}

half4 main(float2 xy) {
  float4 src = float4(image.eval(xy));
  float a = src.a;
  if (a < 0.004) return half4(0.0);

  // Skia hands shaders premultiplied colour; paint in straight colour.
  float3 rgb = clamp(src.rgb / a, 0.0, 1.0);
  float l = dot(rgb, ${LUMA});

  // Flat steps instead of a smooth photograph.
  float q = clamp(floor(l * bands + 0.5) / bands, 0.0, 1.0);

  // The step, repainted in the game's light: violet shadow to warm highlight.
  float3 ramp = q < 0.5
    ? mix(shadowCol, midCol, clamp(q * 2.0, 0.0, 1.0))
    : mix(midCol, lightCol, clamp((q - 0.5) * 2.0, 0.0, 1.0));

  // Keep a trace of the photo's own hue, or every face comes out the same person.
  float3 hue = rgb / max(l, 0.001);
  float3 painted = ramp * mix(float3(1.0), clamp(hue, 0.55, 1.6), 0.38);

  // The ink line: where the picture changes fastest.
  float gx = lumaAt(xy + float2(px, 0.0)) - lumaAt(xy - float2(px, 0.0));
  float gy = lumaAt(xy + float2(0.0, px)) - lumaAt(xy - float2(0.0, px));
  painted *= 1.0 - clamp(sqrt(gx * gx + gy * gy) * edge, 0.0, 0.88);

  painted += (hash(floor(xy)) - 0.5) * grain;

  float3 outc = mix(rgb, painted, amount);

  // The condition's light, the same maths as the colour matrix this replaces.
  float gl = dot(outc, ${LUMA});
  outc = mix(float3(gl), outc, saturation) * brightness;
  outc += float3(warmth * 0.09, warmth * 0.02, -warmth * 0.07);
  outc = clamp(outc, 0.0, 1.0);

  return half4(float4(outc * a, a));
}
`;

/** The three colours a face is repainted in, as the shader wants them. */
export interface Palette {
  shadow: [number, number, number];
  mid: [number, number, number];
  light: [number, number, number];
}

/**
 * The house palette: violet in the shadows, a warm skin-ish middle, a near-white
 * highlight. Deliberately not the UI's primary — a face painted in button purple
 * looks like a button.
 */
export const FACE_PALETTE: Palette = {
  shadow: [0.17, 0.12, 0.33],
  mid: [0.68, 0.46, 0.52],
  light: [1.0, 0.93, 0.84],
};

/** Someone the artist is up against reads cooler, so a rival never looks friendly. */
export const RIVAL_PALETTE: Palette = {
  shadow: [0.12, 0.13, 0.32],
  mid: [0.46, 0.5, 0.72],
  light: [0.91, 0.95, 1.0],
};

export interface Stylization {
  bands: number;
  amount: number;
  edge: number;
  grain: number;
  palette: Palette;
}

/**
 * How finished the portrait looks. An unknown artist is rough and grainy with
 * few steps of light; a superstar is a clean poster. The style itself is the
 * progress bar — the face gets more designed as the career does.
 *
 * `stars` is fame, 0–5. `real` is the player's own photograph: that one is
 * painted all the way, every time, so their actual face is never on screen.
 */
export function stylizeFor(stars: number, real = false): Stylization {
  const t = Math.max(0, Math.min(1, stars / 5));
  return {
    bands: 3 + Math.round(t * 3),
    amount: real ? 1 : 0.82 + t * 0.1,
    edge: 1.5 + t * 0.9,
    grain: real ? 0.03 : 0.11 - t * 0.085,
    palette: FACE_PALETTE,
  };
}

/** A face that isn't the artist's: same style, no fame of its own to show. */
export function stylizeOther(rival = false): Stylization {
  return {
    bands: 5,
    amount: 0.88,
    edge: 2,
    grain: 0.045,
    palette: rival ? RIVAL_PALETTE : FACE_PALETTE,
  };
}

/** A stable grain seed per photo, so a face doesn't shimmer between screens. */
export function seedOf(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return Math.abs(h % 1000) / 10;
}

export interface StylizeUniforms {
  bands: number;
  amount: number;
  edge: number;
  grain: number;
  px: number;
  seed: number;
  saturation: number;
  brightness: number;
  warmth: number;
  shadowCol: [number, number, number];
  midCol: [number, number, number];
  lightCol: [number, number, number];
}

/** Everything the shader needs, in one object (pure, so it is testable). */
export function stylizeUniforms(style: Stylization, grade: Grade, seed: number, size: number): StylizeUniforms {
  return {
    bands: style.bands,
    amount: style.amount,
    edge: style.edge,
    grain: style.grain,
    // The ink line is a fixed fraction of the portrait, so it doesn't thicken
    // into a smudge on a big face or vanish on a thumbnail.
    px: Math.max(0.7, size / 150),
    seed,
    saturation: grade.saturation,
    brightness: grade.brightness,
    warmth: grade.warmth,
    shadowCol: style.palette.shadow,
    midCol: style.palette.mid,
    lightCol: style.palette.light,
  };
}
