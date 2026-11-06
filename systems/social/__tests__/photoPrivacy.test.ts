import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { PostMedia, SocialPost } from '../../../types/social';
import { isProtected, reusable } from '../protect';

/**
 * NOTHING FROM A REAL PHOTO LEAVES THE PHONE.
 *
 * The player's own photos are read on the device (ML Kit: labels, face boxes,
 * how much text sits on the picture) so the comments fit what the photo shows.
 * None of that may reach the network, an analytics event, or an AI prompt —
 * not the pixels, not the labels, not the face boxes, not the text stats.
 *
 * The runtime half of that promise is in protect.test.ts (what may be said
 * under a real photo). This file guards the OTHER half: the places where data
 * leaves. It checks the real source of every outbound surface, so a future
 * "just add the photo kind to the prompt for better comments" fails here
 * instead of shipping.
 *
 * Traced end to end in docs/ship-readiness/data-flow-audit.md §2.
 */

/** Symbols that only exist because a real photo was read. None may appear below. */
const PHOTO_SYMBOLS: readonly string[] = [
  'PhotoSense',
  'photo-sense',
  'SenseResult',
  'SenseLabel',
  'SenseFace',
  'SenseText',
  'PhotoRead',
  'PhotoSignals',
  'readDevicePhoto',
  'senseAvailable',
  'realPhotoStore',
  'deviceGallery',
  'importPhoto',
  'recentPhotos',
  'MediaLibrary',
];

/**
 * Every file that can put bytes on the wire, plus everything that builds what
 * they carry. Kept in sync with the audit's list of outbound paths.
 */
function outboundSurface(): string[] {
  const files = [
    // the three network modules
    'ai/providers/openai.ts',
    'systems/sync/cloudSync.ts',
    'systems/realworld/refresh.ts',
    // what the AI request body is built from
    'ai/memory/capsule.ts',
    'ai/memory/compress.ts',
    'ai/gateway.ts',
    'ai/pipelines/socialEnhancer.ts',
    // every prompt builder
    ...readdirSync(join(process.cwd(), 'ai/prompts')).map((f) => `ai/prompts/${f}`),
  ];
  // Telemetry lands in A4/A5; include it as soon as it exists.
  const telemetry = join(process.cwd(), 'systems/telemetry');
  if (existsSync(telemetry)) {
    for (const f of readdirSync(telemetry)) {
      if (/\.ts$/.test(f)) files.push(`systems/telemetry/${f}`);
    }
  }
  return files.filter((f) => /\.tsx?$/.test(f) && existsSync(join(process.cwd(), f)));
}

test('no photo-derived symbol appears anywhere data leaves the device', () => {
  const surface = outboundSurface();
  assert.ok(surface.length >= 10, 'the outbound surface list went stale');

  const offences: string[] = [];
  for (const rel of surface) {
    const src = readFileSync(join(process.cwd(), rel), 'utf8');
    for (const symbol of PHOTO_SYMBOLS) {
      if (src.includes(symbol)) offences.push(`${rel} mentions ${symbol}`);
    }
  }
  assert.deepEqual(offences, [], offences.join('\n'));
});

test('the career capsule has no photo-shaped field', () => {
  const types = readFileSync(join(process.cwd(), 'types/ai.ts'), 'utf8');
  const start = types.indexOf('export interface CareerCapsule');
  assert.ok(start >= 0, 'CareerCapsule must stay the single view of the save');
  const block = types.slice(start, types.indexOf('\n}', start));

  // Field names only (strip the comments that explain them).
  const fields = block
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .match(/^\s*(\w+)\??:/gm)
    ?.map((m) => m.trim().replace(/\??:$/, '')) ?? [];

  assert.ok(fields.includes('artistName'), 'sanity: the capsule should have been parsed');
  const photoish = fields.filter((f) => /photo|image|picture|pixel|face|selfie|camera|gallery|media/i.test(f));
  assert.deepEqual(photoish, [], `capsule fields look photo-derived: ${photoish.join(', ')}`);
});

test('a post carrying a real photo is never reused by any other system', () => {
  const base: SocialPost = {
    id: 'p1',
    platform: 'flashpic',
    account: { id: 'a1', username: 'me', handle: 'me', verified: false, followers: 10, kind: 'artist' },
    content: 'studio night',
    sentiment: 'hype',
    likes: 10,
    comments: 2,
    shares: 0,
    week: 4,
  } as unknown as SocialPost;

  // The three ways a post is known to carry one of the player's own photos.
  const withMedia = (media: PostMedia): SocialPost => ({ ...base, media });
  const flagged = withMedia({ kind: 'image', description: 'a photo', real: true });
  const keyed = withMedia({ kind: 'image', description: 'a photo', photoKeys: ['real0a1b2c3d'] });
  const described = withMedia({ kind: 'image', description: 'photo:real0a1b2c3d' });

  for (const post of [flagged, keyed, described]) {
    assert.equal(isProtected(post), true, 'a real photo must be recognised as protected');
    assert.equal(reusable(post), false, 'nothing may quote, meme or AI-rewrite a real photo post');
  }

  // A post without one stays reusable, or the AI layer would have nothing to do.
  const plain = withMedia({ kind: 'image', description: 'a stock photo' });
  assert.equal(reusable(plain), true);
});

test('the AI enhancer filters on reusable() before building a prompt', () => {
  const src = readFileSync(join(process.cwd(), 'ai/pipelines/socialEnhancer.ts'), 'utf8');
  assert.match(
    src,
    /\.filter\(\s*\(p\)\s*=>\s*reusable\(p\)/,
    'selectTargets must drop protected posts before anything is sent'
  );
});
