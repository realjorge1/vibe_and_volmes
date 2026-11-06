import '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARTIST_FACES, ARTIST_LOOKS } from '../../../data/photos/artistPack';
import { PEOPLE } from '../../../data/photos/peoplePack';
import { ERA_AESTHETICS } from '../../../data/eras/eraStyles';
import { LUXURY_CATALOG } from '../../../data/luxury/catalog';
import { KIND_ERA_LINES } from '../../../data/drama/lookTakes';
import {
  castFor,
  defaultFace,
  faceByKey,
  faceCrop,
  facePage,
  hasLook,
  heirFaces,
  lookPhoto,
  pageCount,
  randomFace,
  shownPhoto,
} from '../faces';
import {
  WARDROBE,
  carpetLine,
  carpetLineKind,
  carpetVerdict,
  chooseFit,
  daringOdds,
  dressedLists,
  pieceFor,
  styleScore,
  wearable,
} from '../style';
import { lookFor } from '../portrait';
import { hasNegative } from '../../social/protect';
import { seeded } from '../../drama/crowd';

// --- The cast ------------------------------------------------------------------------

test('the cast: synthetic people-pack faces, both genders, faces placed inside the photo', () => {
  const people = new Set(PEOPLE.map((p) => p.key));
  assert.ok(castFor('female').length >= 6, 'enough women to shuffle through');
  assert.ok(castFor('male').length >= 6, 'enough men to shuffle through');
  for (const f of ARTIST_FACES) {
    assert.ok(people.has(f.key), `${f.key} is a built people-pack portrait`);
    assert.ok(f.gender === 'woman' || f.gender === 'man');
    const [cx, cy, h] = f.face;
    assert.ok(cx > 0.1 && cx < 0.9 && cy > 0.1 && cy < 0.8 && h > 0.1 && h < 0.8, `${f.key} face box`);
  }
  // Women for a woman, men for a man; a nonbinary artist can be anyone.
  assert.ok(castFor('female').every((f) => f.gender === 'woman'));
  assert.ok(castFor('male').every((f) => f.gender === 'man'));
  assert.equal(castFor('nonbinary').length, ARTIST_FACES.length);
});

test('the picker: six faces a page, shuffle walks the cast, the same seed gives the same pages', () => {
  const a = facePage('female', 'seed-1', 0);
  assert.equal(a.length, 6);
  assert.ok(a.every((f) => f.gender === 'woman'));
  assert.deepEqual(facePage('female', 'seed-1', 0).map((f) => f.key), a.map((f) => f.key));
  // Walking every page shows everyone.
  const seen = new Set<string>();
  for (let p = 0; p < pageCount('female'); p++) for (const f of facePage('female', 'seed-1', p)) seen.add(f.key);
  assert.equal(seen.size, castFor('female').length);
  // Shuffle never runs out: it wraps.
  assert.equal(facePage('female', 'seed-1', 999).length, 6);
  // A different session shuffles differently.
  assert.notDeepEqual(facePage('male', 'seed-1', 0).map((f) => f.key), facePage('male', 'seed-2', 0).map((f) => f.key));
});

test('Randomize me and old saves get a face of the right gender, the same one every time for a save', () => {
  const rnd = seeded('rand');
  for (let i = 0; i < 30; i++) {
    const k = randomFace('male', rnd)!;
    assert.equal(faceByKey(k)?.gender, 'man');
  }
  const d = defaultFace('player-123', 'female')!;
  assert.equal(faceByKey(d)?.gender, 'woman');
  assert.equal(defaultFace('player-123', 'female'), d);
});

test("an heir is someone new who looks like family: never the parent's face, the parent's heritage first", () => {
  const parent = castFor('female')[0];
  for (let page = 0; page < 4; page++) {
    const faces = heirFaces('female', parent.key, 'heir', page);
    assert.ok(!faces.some((f) => f.key === parent.key), 'not the parent');
  }
  const kin = castFor('male').filter((f) => f.origin === parent.origin);
  if (kin.length > 0) {
    const first = heirFaces('male', parent.key, 'heir', 0);
    assert.equal(first[0].origin, parent.origin, 'family resemblance leads');
  }
});

// --- Era looks ---------------------------------------------------------------------------

test('era looks: the same face per look, only known looks, and a missing look shows the plain portrait', () => {
  const aesthetics = new Set(ERA_AESTHETICS.map((a) => a.id));
  for (const l of ARTIST_LOOKS) {
    assert.ok(faceByKey(l.of), `${l.key} belongs to a cast face`);
    assert.ok(aesthetics.has(l.aesthetic), `${l.key} is a real era look`);
    assert.equal(l.key, `${l.of}-${l.aesthetic}`);
    assert.ok(hasLook(l.of, l.aesthetic));
    const shown = shownPhoto(l.of, l.aesthetic)!;
    assert.equal(shown.photo.key, l.key);
    assert.equal(shown.eraLook, true);
  }
  const f = ARTIST_FACES[0];
  const missing = ERA_AESTHETICS.map((a) => a.id).find((a) => !hasLook(f.key, a));
  if (missing) {
    const shown = shownPhoto(f.key, missing)!;
    assert.equal(shown.photo.key, f.key, 'plain portrait until the look exists');
    assert.equal(shown.eraLook, false);
  }
  assert.equal(lookPhoto(f.key, null), null);
});

test('the portrait follows the era, and a real photo of the player wins over any look', () => {
  const withLook = ARTIST_LOOKS[0];
  if (!withLook) return;
  const subject = { id: 'p1', gender: 'female' as const, portraitId: withLook.of, selfie: null };
  assert.equal(lookFor(subject, null)?.photo.key, withLook.of);
  assert.equal(lookFor(subject, withLook.aesthetic)?.photo.key, withLook.key);
  const selfie = { key: 'realabc123xyz', uri: 'file:///me.jpg', w: 900, h: 1200, at: 1 };
  const mine = lookFor({ ...subject, selfie }, withLook.aesthetic)!;
  assert.equal(mine.real, true);
  assert.equal(mine.photo.key, selfie.key);
  assert.equal(mine.faceKey, withLook.of, 'the synthetic face is kept behind it');
});

test('face crops cover the box and keep the face in it', () => {
  for (const f of ARTIST_FACES.slice(0, 12)) {
    const photo = { w: 960 * (832 / 1216), h: 960 };
    for (const [w, h, fill] of [[46, 46, 0.5], [120, 150, 0.32], [28, 28, 0.5]] as const) {
      const r = faceCrop(photo, f.face, w, h, fill);
      assert.ok(r.left <= 0.001 && r.top <= 0.001, `${f.key} starts at or before the box`);
      assert.ok(r.left + r.width >= w - 0.001 && r.top + r.height >= h - 0.001, `${f.key} covers the box`);
      const fx = r.left + f.face[0] * r.width;
      const fy = r.top + f.face[1] * r.height;
      assert.ok(fx > 0 && fx < w && fy > 0 && fy < h, `${f.key} face inside the ${w}x${h} box`);
    }
  }
});

// --- The wardrobe ------------------------------------------------------------------------

test('the wardrobe: real clothes at prices that fit the career, a money sink that never pays back', () => {
  assert.ok(WARDROBE.length >= 12, 'a real wardrobe, not three items');
  const cheapest = WARDROBE[0];
  assert.ok(cheapest.cost <= 200 && cheapest.levelReq <= 1, 'an unknown can afford a first piece');
  for (const o of WARDROBE) {
    assert.equal(o.category, 'fashion');
    assert.ok(o.cost > 0 && o.upkeep >= 0, `${o.id} costs money`);
    assert.ok(o.wardrobe.style >= 0 && o.wardrobe.style <= 10);
    const piece = pieceFor(o, 'male');
    assert.ok(piece.length > 3 && !/\{/.test(piece));
  }
  assert.ok(WARDROBE.some((o) => o.wardrobe.stylist && !wearable(o)), 'the styling team helps every look');
  // Every catalog fashion item is in the wardrobe.
  assert.equal(LUXURY_CATALOG.filter((i) => i.category === 'fashion').length, WARDROBE.length);
});

test('style: clothes, range, wearing the era and a stylist all lift it', () => {
  const none = styleScore({ owned: [], aesthetic: 'western', stylist: false });
  assert.ok(none.score <= 20 && none.fit === null && none.pieces === 0);
  const one = styleScore({ owned: ['thrift-fit'], aesthetic: 'western', stylist: false });
  const better = styleScore({ owned: ['thrift-fit', 'western-set'], aesthetic: 'western', stylist: false });
  assert.ok(better.score > one.score && one.score > none.score);
  assert.equal(better.fit?.id, 'western-set', 'on-theme piece chosen for the era');
  assert.ok(better.onTheme);
  const styled = styleScore({ owned: ['thrift-fit', 'western-set'], aesthetic: 'western', stylist: true });
  assert.ok(styled.score > better.score);
  const top = styleScore({ owned: WARDROBE.map((o) => o.id), aesthetic: 'luxe', stylist: true });
  assert.ok(top.score >= 80 && top.score <= 100, 'a full wardrobe with a stylist is an icon');
});

test('what the artist wears: their pick if they own it, otherwise the best piece for the era', () => {
  const owned = ['streetwear-drop', 'chrome-look', 'western-set'];
  assert.equal(chooseFit(owned, 'western', 'chrome-look')?.id, 'chrome-look');
  assert.equal(chooseFit(owned, 'western', 'gala-one-of-one')?.id, 'western-set', 'not owned: ignored');
  assert.equal(chooseFit(owned, 'futurist', null)?.id, 'chrome-look');
  assert.equal(chooseFit(['stylist-team'], 'luxe', null), null, 'a styling team is not an outfit');
});

test('the red carpet: style sets the odds, the classic look is safe, a statement is a statement', () => {
  assert.ok(Math.abs(daringOdds(58) - 0.6) < 0.02, 'about the old 60% at middling style');
  assert.ok(daringOdds(90) > daringOdds(50) && daringOdds(50) > daringOdds(10));
  assert.ok(daringOdds(0) >= 0.1 && daringOdds(100, 0.35) <= 0.95);
  const strong = styleScore({ owned: ['velvet-couture', 'red-carpet-custom'], aesthetic: 'luxe', stylist: true });
  const weak = styleScore({ owned: [], aesthetic: null, stylist: false });
  assert.equal(carpetVerdict('statement', weak, 0.01), 'statement');
  assert.equal(carpetVerdict('classic', strong, 0.99), 'timeless');
  assert.equal(carpetVerdict('classic', weak, 0.5), 'forgettable');
  assert.equal(carpetVerdict('daring', strong, 0.5), 'best');
  assert.equal(carpetVerdict('daring', weak, 0.5), 'worst');
});

test('best- and worst-dressed lists put the artist where the carpet did (never worst on a real photo)', () => {
  const others = ['Nova Starr', 'Blaze Omen', 'Kassia B', 'Luca Moreno', 'Ember Fox', 'LX Remy'];
  const best = dressedLists('best', 'Juno', 'a velvet couture gown', others, 'The Meridians', false, seeded('l1'));
  assert.ok(best.best.includes('1. Juno in a velvet couture gown'));
  assert.ok(!best.worst.includes('Juno'));
  const worst = dressedLists('worst', 'Juno', 'a liquid chrome look', others, 'The Meridians', false, seeded('l2'));
  assert.ok(worst.worst.includes('1. Juno in a liquid chrome look'));
  const kind = dressedLists('worst', 'Juno', 'a liquid chrome look', others, 'The Meridians', true, seeded('l3'));
  assert.ok(!kind.worst.includes('Juno') && !kind.best.includes('Juno'), 'a real photo is never on a worst list');
  assert.ok(best.best.startsWith('BEST DRESSED AT THE MERIDIANS'));
});

test('a miss on a real photo is written kindly; the same miss on a synthetic face can sting', () => {
  for (const v of ['best', 'worst', 'timeless', 'forgettable', 'statement', 'fine'] as const) {
    assert.ok(!hasNegative(carpetLineKind(v, 'a velvet couture gown')), `kind ${v}`);
    assert.ok(carpetLine(v, 'a velvet couture gown').includes('a velvet couture gown'));
  }
  assert.ok(/meme/.test(carpetLine('worst', 'x')));
  assert.ok(!/meme/.test(carpetLineKind('worst', 'x')));
});

test('kind era lines read kind, whatever era name the player types (filled ones are guarded too)', () => {
  for (const line of KIND_ERA_LINES) {
    const filled = line.replace(/\{era\}/g, 'Velvet').replace(/\{look\}/g, 'western').replace(/\{playerName\}/g, 'Juno');
    assert.ok(!hasNegative(filled), filled);
    assert.ok(!/\b(face|body|hot|sexy|fine|cute|pretty|handsome|beautiful)\b/i.test(filled), `no looks talk: ${filled}`);
  }
});
