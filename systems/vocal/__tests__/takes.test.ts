import '../../__testing__/nativeMocks';
import Module from 'node:module';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import type { ProducedSong, VocalRecording } from '../../../types/audio';

/**
 * What happens to take files. A bug here either deletes something a player
 * wanted or leaks storage for good, so the file system is faked just enough to
 * see exactly what gets deleted.
 */

const deleted: string[] = [];
let onDisk: string[] = [];

class FakeFile {
  constructor(public uri: string) {}
  get exists() {
    return true;
  }
  delete() {
    deleted.push(this.uri);
  }
}

class FakeDirectory {
  get exists() {
    return true;
  }
  create() {}
  list() {
    return onDisk.map((uri) => new FakeFile(uri));
  }
}

const M = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
const previousLoad = M._load;
M._load = function (request: string, ...rest: unknown[]) {
  if (request === 'expo-file-system') return { File: FakeFile, Directory: FakeDirectory, Paths: { document: '/doc' } };
  return previousLoad.call(this, request, ...rest);
};

// Required after the fake is in place, so the store's recorder picks it up.
/* eslint-disable @typescript-eslint/no-require-imports */
const { useAudioStore } = require('../../../store/audioStore') as typeof import('../../../store/audioStore');
const { BEAT_CATALOG, BEAT_GENRES } = require('../../../data/beats/beatCatalog') as typeof import('../../../data/beats/beatCatalog');
const { draftBeatCost, dealFor } = require('../../../data/beats/beatPrice') as typeof import('../../../data/beats/beatPrice');
const { scaleOfKey } = require('../../../audio/vocal/pitch') as typeof import('../../../audio/vocal/pitch');
const { vocalSoundFor } = require('../../../audio/vocal/engineer') as typeof import('../../../audio/vocal/engineer');
/* eslint-enable @typescript-eslint/no-require-imports */

const take = (id: string): VocalRecording => ({
  id,
  uri: `file:///doc/recordings/${id}.m4a`,
  durationSec: 40,
  createdAt: 1,
  peaks: [],
  meteringAvg: -20,
});

const store = () => useAudioStore.getState();
const draft = () => {
  const d = store().draft;
  assert.ok(d, 'there is a draft');
  return d;
};
const ids = () => draft().takes?.map((t) => t.id);

beforeEach(() => {
  useAudioStore.setState({ draft: null, producedSongs: [] });
  deleted.length = 0;
  onDisk = [];
});

test('the voice-first draft starts in the booth, the old one on a beat', () => {
  store().startDraft(true);
  assert.equal(draft().step, 'booth');
  assert.equal(draft().voiceFirst, true);
  store().startDraft();
  assert.equal(draft().step, 'beat');
  assert.equal(draft().voiceFirst, false);
});

test('a new take is kept and used', () => {
  store().startDraft(true);
  store().addTake(take('a'));
  store().addTake(take('b'));
  assert.deepEqual(ids(), ['a', 'b']);
  assert.equal(draft().recording?.id, 'b');
  assert.deepEqual(deleted, []);
});

test('past three takes, the oldest unused one goes and its file with it', () => {
  store().startDraft(true);
  for (const id of ['a', 'b', 'c', 'd']) store().addTake(take(id));
  assert.deepEqual(ids(), ['b', 'c', 'd']);
  assert.deepEqual(deleted, [take('a').uri]);
});

test('the take in use is never the one thrown out', () => {
  store().startDraft(true);
  for (const id of ['a', 'b', 'c']) store().addTake(take(id));
  store().chooseTake('a');
  // Run it again: the new take comes in while the player was happily using the oldest.
  store().addTake(take('d'));
  assert.deepEqual(ids(), ['a', 'c', 'd']);
  assert.deepEqual(deleted, [take('b').uri]);
  assert.equal(draft().recording?.id, 'd');
});

test('choosing a take switches to it, and an unknown id changes nothing', () => {
  store().startDraft(true);
  store().addTake(take('a'));
  store().addTake(take('b'));
  store().chooseTake('a');
  assert.equal(draft().recording?.id, 'a');
  store().chooseTake('nope');
  assert.equal(draft().recording?.id, 'a');
});

test('deleting a take removes its file, and the song falls back to the newest left', () => {
  store().startDraft(true);
  for (const id of ['a', 'b', 'c']) store().addTake(take(id));
  store().removeTake('c');
  assert.deepEqual(deleted, [take('c').uri]);
  assert.equal(draft().recording?.id, 'b');
  store().chooseTake('a');
  store().removeTake('b');
  assert.equal(draft().recording?.id, 'a', 'deleting another take leaves the chosen one alone');
  store().removeTake('a');
  assert.equal(draft().recording, null, 'none left');
});

test('leaving the booth takes every file with it', () => {
  store().startDraft(true);
  for (const id of ['a', 'b']) store().addTake(take(id));
  store().discardDraft();
  assert.equal(store().draft, null);
  assert.deepEqual(new Set(deleted), new Set([take('a').uri, take('b').uri]));
});

test('starting over does too', () => {
  store().startDraft(true);
  store().addTake(take('a'));
  store().startDraft(true);
  assert.ok(deleted.includes(take('a').uri));
  assert.deepEqual(ids(), []);
});

test('releasing keeps the take the song used and deletes the rest', () => {
  store().startDraft(true);
  for (const id of ['a', 'b', 'c']) store().addTake(take(id));
  store().chooseTake('b');
  store().commitSong({ id: 's', recordingUri: take('b').uri } as ProducedSong);
  assert.equal(store().draft, null);
  assert.deepEqual(new Set(deleted), new Set([take('a').uri, take('c').uri]));
  assert.ok(!deleted.includes(take('b').uri), 'the released song keeps its voice');
});

test('restarting the app keeps every take in the draft, and clears files nothing points at', () => {
  store().startDraft(true);
  for (const id of ['a', 'b']) store().addTake(take(id));
  store().chooseTake('a');
  store().save();
  const orphan = 'file:///doc/recordings/orphan.m4a';
  onDisk = [take('a').uri, take('b').uri, orphan];
  useAudioStore.setState({ draft: null, producedSongs: [] });
  deleted.length = 0;
  store().load();
  assert.deepEqual(deleted, [orphan]);
  assert.deepEqual(ids(), ['a', 'b']);
  assert.equal(draft().recording?.id, 'a');
});

test('a released song keeps its file through a restart', () => {
  store().commitSong({ id: 's', recordingUri: take('old').uri } as ProducedSong);
  onDisk = [take('old').uri];
  deleted.length = 0;
  store().load();
  assert.deepEqual(deleted, []);
});

test('wiping the save removes every take', () => {
  store().startDraft(true);
  for (const id of ['a', 'b']) store().addTake(take(id));
  store().reset();
  assert.ok(deleted.includes(take('a').uri) && deleted.includes(take('b').uri));
});

test('the old flow still replaces a take the way it always did', () => {
  store().startDraft();
  store().setRecording(take('a'));
  store().setRecording(take('b'));
  assert.deepEqual(deleted, [take('a').uri]);
});

test('the old flow never deletes a take the booth is keeping', () => {
  store().startDraft(true);
  store().addTake(take('a'));
  store().setRecording(take('b'));
  assert.deepEqual(deleted, []);
});

// ─── The real catalog ───────────────────────────────────────────────────────

test('every real genre has free beats a new artist can use right now', () => {
  for (const genre of BEAT_GENRES) {
    const free = BEAT_CATALOG.filter((b) => b.genre === genre).filter((b) => {
      const deal = dealFor(b);
      return deal.cost === 0 && !deal.locked;
    });
    assert.equal(free.length, 2, `${genre} has ${free.length}`);
  }
});

test('every real beat has audio to try on, a key the key match can read, and a sound', () => {
  for (const beat of BEAT_CATALOG) {
    assert.ok(beat.asset != null, `${beat.id} has no audio`);
    assert.notEqual(scaleOfKey(beat.musicalKey), null, `${beat.id}: can't read "${beat.musicalKey}"`);
    assert.ok(vocalSoundFor(beat.genre).reverbSec > 0);
  }
});

test('the priciest real beat is a big purchase, not an impossible one', () => {
  const costs = BEAT_CATALOG.map((b) => dealFor(b).cost);
  const top = Math.max(...costs);
  assert.ok(top >= 5000 && top <= 25000, `top beat costs $${top}`);
});

test('the beat goes on the bill only in the voice-first flow', () => {
  const priced = BEAT_CATALOG.find((b) => dealFor(b).cost > 0);
  assert.ok(priced);
  store().startDraft(true);
  store().setBeat(priced.id);
  assert.equal(draftBeatCost(store().draft), dealFor(priced).cost);
  store().startDraft();
  store().setBeat(priced.id);
  assert.equal(draftBeatCost(store().draft), 0, 'the old flow never charged for beats');
  assert.equal(draftBeatCost(null), 0);
});
