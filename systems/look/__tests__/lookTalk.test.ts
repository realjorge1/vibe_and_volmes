import '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Player } from '../../../types/player';
import type { Person } from '../../../types/people';
import type { StockPhoto } from '../../../data/photos/photoPack';
import { ARTIST_FACES, ARTIST_LOOKS } from '../../../data/photos/artistPack';
import { composePost, topicsFor, type ComposedPost, type DiscourseInput, type DiscourseLook } from '../../drama/discourse';
import { toSocialPost } from '../../drama/feedPosts';
import { startThread, type DmCtx } from '../../drama/dmEngine';
import { getArc } from '../../../data/drama/dmArcs';
import { seeded } from '../../drama/crowd';
import { hasNegative } from '../../social/protect';
import { planAvatar, planPostMedia } from '../../visuals/scenes';
import { faceFor } from '../../visuals/people';
import { DEFAULT_APPEARANCE, illustratedPhoto } from '../illustrated';
import { artistPhotoByKey, artistPhotoForPosts, setArtistLook } from '../../visuals/artist';
import { buildHeir } from '../../life/endingEngine';

function input(look?: DiscourseLook, over: Partial<DiscourseInput> = {}): DiscourseInput {
  return {
    playerName: 'Juno Vale',
    gender: 'female',
    genre: 'Pop',
    city: 'Atlanta',
    fans: 400_000,
    reputation: 55,
    trackTitle: 'Glass Heart',
    trackScore: 70,
    moments: [],
    rival: null,
    partnerName: null,
    look,
    ...over,
  };
}

const look = (over: Partial<DiscourseLook> = {}): DiscourseLook => ({
  label: 'western',
  era: 'Velvet',
  fresh: true,
  fit: 'a rhinestone western set and boots',
  realFace: false,
  photo: ARTIST_LOOKS[0]?.key ?? null,
  ...over,
});

function compose(inp: DiscourseInput, n: number, seed: string): ComposedPost[] {
  const topic = topicsFor(inp).find((t) => t.kind === 'looks');
  if (!topic) return [];
  const rnd = seeded(seed);
  const out: ComposedPost[] = [];
  for (let i = 0; i < n; i++) {
    const c = composePost(topic, inp, rnd, { visual: i % 2 === 0 });
    if (c) out.push(c);
  }
  return out;
}

// --- What the internet says ------------------------------------------------------------------

test('a new era look gets talked about: love, hate and jokes, with the look named and every token filled', () => {
  const topics = topicsFor(input(look()));
  const looks = topics.find((t) => t.kind === 'looks')!;
  assert.ok(looks.weight > 2, 'a fresh look is a real topic');
  assert.ok((looks.takes.love ?? 0) > 0 && (looks.takes.hate ?? 0) > 0 && (looks.takes.banter ?? 0) > 0);
  const posts = compose(input(look()), 300, 'fresh');
  assert.ok(posts.length > 100);
  assert.ok(posts.every((p) => !/\{[a-zA-Z]+\}/.test(p.text) && !/\{[a-zA-Z]+\}/.test(p.meme?.top ?? '')), 'no raw tokens');
  assert.ok(posts.some((p) => /western|Velvet/.test(p.text + (p.meme?.top ?? '') + (p.poll?.options.join(' ') ?? ''))), 'the look is named');
  assert.ok(posts.some((p) => p.take === 'hate'), 'not everyone loves it');
});

test('what they wear gets named once there is something worth naming', () => {
  const posts = compose(input(look({ fresh: false })), 400, 'fit');
  assert.ok(posts.some((p) => p.text.includes('rhinestone western set')));
  const bare = compose(input(look({ fresh: false, fit: null })), 200, 'nofit');
  assert.ok(bare.every((p) => p.take === 'thirst'), 'no fit, just the usual thirst');
});

test('a real photo of the player: only kind words about the new era, never about their looks', () => {
  const real = look({ realFace: true, photo: null });
  const topic = topicsFor(input(real)).find((t) => t.kind === 'looks')!;
  assert.deepEqual(Object.keys(topic.takes), ['wholesome']);
  const posts = compose(input(real), 500, 'real');
  assert.ok(posts.length > 50);
  for (const p of posts) {
    assert.equal(p.take, 'wholesome');
    assert.ok(!p.poll && !p.meme, 'no polls, memes or screenshots');
    assert.ok(!hasNegative(p.text), p.text);
  }
  // The player types the era name: a negative word in it never reaches the feed.
  const dark = compose(input(look({ realFace: true, photo: null, era: 'Dead Inside' })), 500, 'dark');
  assert.ok(dark.every((p) => !hasNegative(p.text) && !/Dead Inside/.test(p.text)));
  // Outside a fresh era, a real photo is never the topic at all (no thirst).
  assert.ok(!topicsFor(input(look({ realFace: true, fresh: false, photo: null }))).some((t) => t.kind === 'looks'));
});

test('fan pages post the actual new look (a synthetic face), and never a real photo', () => {
  const key = illustratedPhoto(DEFAULT_APPEARANCE)!.key;
  const c: ComposedPost = { topic: 'looks', take: 'love', text: 'the western era look!!', sentiment: 'hype', voice: { kind: 'crowd', vibe: 'fan' } };
  const player = { id: 'p', artistName: 'Juno Vale', gender: 'female', stats: { fans: 400_000, reputation: 55 } } as unknown as Player;
  const ctx = { player, week: 20, rival: null, controversy: 0.2, idPrefix: 't', platform: 'flashpic' as const };
  const post = toSocialPost(c, input(look({ photo: key })), ctx, 0, () => 0.1)!;
  assert.equal(post.media?.scene, `artist:${key}`);
  assert.equal(planPostMedia(post)?.kind, 'photo');
  const real = toSocialPost(c, input(look({ realFace: true, photo: null })), ctx, 0, () => 0.1)!;
  assert.ok(!real.media?.scene?.startsWith('artist:'));
  assert.equal(artistPhotoByKey('real1abc2def3'), null, 'a real key never resolves as an artist photo');
});

// --- Avatars and faces ---------------------------------------------------------------------

test("the artist's avatar is their face; the crowd never wears it", () => {
  const face = ARTIST_FACES.find((f) => f.gender === 'woman')!;
  const look = ARTIST_LOOKS.find((l) => l.of === face.key);
  const photo = (look ?? ({ key: face.key } as StockPhoto)) as StockPhoto;
  setArtistLook({ photo, face: face.face, real: false }, [face.key]);
  const plan = planAvatar('player', 'Juno Vale');
  assert.equal(plan.kind, 'photo');
  if (plan.kind === 'photo') {
    assert.equal(plan.photo.key, photo.key);
    assert.ok(plan.face, 'cropped to the face');
  }
  for (let i = 0; i < 400; i++) {
    assert.notEqual(faceFor(`acct-${i}`, 'woman', true)?.key, face.key, 'admirers never wear the artist face');
    assert.notEqual(faceFor(`acct-${i}`, 'woman')?.key, face.key);
  }
  setArtistLook(null, []);
});

test('a real photo of the player is only ever their own avatar: never a stan picture, never a post', () => {
  const real: StockPhoto = { key: 'realme123abc', src: { uri: 'file:///me.jpg' }, w: 900, h: 1200, tags: [], focus: [0.5, 0.5], tint: '#000000', dark: true };
  setArtistLook({ photo: real, face: null, real: true }, []);
  const me = planAvatar('player', 'Juno Vale');
  assert.ok(me.kind === 'photo' && me.photo.key === real.key, 'their own avatar');
  for (let i = 0; i < 300; i++) {
    const stan = planAvatar(`stan-${i}`, 'stan');
    assert.ok(!(stan.kind === 'photo' && stan.photo.key === real.key), 'no stan uses it');
  }
  assert.equal(artistPhotoForPosts(), null);
  const post = { id: 'x1', platform: 'flashpic', account: { id: 'fan-1', username: 'f', handle: 'f', accountType: 'fan', followers: 10, isVerified: false, preferredPlatforms: ['flashpic'] }, content: 'new look!', sentiment: 'hype', likes: 1, reposts: 0, replies: 0, week: 3, media: { kind: 'image', description: '📸 new look', scene: 'artist:look' } } as never;
  const plan = planPostMedia(post);
  assert.ok(!(plan?.kind === 'photo' && plan.photos.some((p) => p.key === real.key)));
  setArtistLook(null, []);
});

// --- DMs -----------------------------------------------------------------------------------

const LOOKS_WORDS = /\b(cute|pretty|handsome|beautiful|gorgeous|attractive|look(s|ing)? (even )?better)\b/i;

test('with a real photo as the portrait, admirers never open with the artist’s looks', () => {
  const arc = getArc('admirer-shot')!;
  const base: DmCtx = { week: 10, now: 1_000_000, fans: 50_000, gender: 'female', partnerName: null, rival: null, celeb: null, playerName: 'Juno', trackTitle: 'Glass Heart', city: 'Atlanta' };
  let looksTalk = 0;
  for (let i = 0; i < 80; i++) {
    const kind = startThread(arc, { ...base, realFace: true }, seeded(`dm-${i}`))!;
    assert.ok(kind.messages.every((m) => !LOOKS_WORDS.test(m.text)), kind.messages.map((m) => m.text).join(' | '));
    const any = startThread(arc, base, seeded(`dm-${i}`))!;
    if (any.messages.some((m) => LOOKS_WORDS.test(m.text))) looksTalk++;
  }
  assert.ok(looksTalk > 0, 'a synthetic face still gets the usual flirting');
});

// --- The next generation ------------------------------------------------------------------

test("an heir inherits the parent's face as family, never a real photo", () => {
  const face = ARTIST_FACES[0].key;
  const player = {
    id: 'p1', artistName: 'Juno Vale', realName: 'Juno Asante', gender: 'female', genre: 'pop', city: 'atlanta',
    archetype: 'indie-dreamer', money: 100_000, week: 300, createdAt: 0, startAge: 20, portraitId: face,
    stats: { fans: 1_000_000 },
  } as unknown as Player;
  const child: Person = { id: 'c1', name: 'Ama', role: 'child', title: 'your daughter', affinity: 60, traits: [], sinceWeek: 100, lastSeenWeek: 300, bornWeek: 100 };
  const src = { player, week: 300, child, people: [child], peakFans: 1_000_000, rivalIds: [], identity: 'icon', identityTitle: 'an icon', legacyTier: 'star', ending: 'retirement', died: false } as never;
  const heir = buildHeir(src);
  assert.equal(heir.parent.portraitId, face);
  assert.equal(heir.family.find((m) => m.role === 'parent')?.face, `face:${face}`);
  const withSelfie = buildHeir({ ...(src as object), player: { ...player, selfie: { key: 'realx1y2z3', uri: 'file:///me.jpg', w: 1, h: 1, at: 1 } } } as never);
  assert.equal(withSelfie.parent.portraitId, undefined, 'a real photo stays with that life');
  assert.equal(withSelfie.family.find((m) => m.role === 'parent')?.face, undefined);
});
