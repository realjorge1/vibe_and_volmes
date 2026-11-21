import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VocalSession, DEFAULT_SETTINGS, type SessionApi, type VocalSettings } from '../../../audio/vocal/vocalSession';
import type { Beat } from '../../../types/audio';
import { FakeBuffer, FakeContext, FakeNode } from './fakeEngine';

/**
 * The session's decisions, run against a stand-in engine. Real analysis on a
 * synthetic take, fake rendering. How it sounds is still the phone's to judge.
 */

const RATE = 48000;
const TAKE_URI = 'file:///take.m4a';

/** A held note: enough to read as singing, and to have a key. */
function note(hz: number, sec: number): Float32Array {
  const out = new Float32Array(Math.floor(sec * RATE));
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    out[i] = 0.3 * (Math.sin(2 * Math.PI * hz * t) + 0.5 * Math.sin(4 * Math.PI * hz * t));
  }
  return out;
}

function join(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const gap = (sec: number) => new Float32Array(Math.floor(sec * RATE));

/** Sung phrases with silences, walking up a C major scale. */
const SUNG = join(
  gap(0.5),
  note(261.63, 1), gap(0.5),
  note(329.63, 1), gap(0.5),
  note(392, 1), gap(0.5),
  note(523.25, 1), gap(0.5)
);

const beat = (id: string, bpm: number, key: string, asset = 1, genre: Beat['genre'] = 'pop'): Beat => ({
  id,
  title: id,
  producer: 'Prod. Test',
  genre,
  mood: 'hype',
  bpm,
  musicalKey: key,
  durationSec: 16,
  quality: 80,
  producerReputation: 70,
  asset,
  flattersGenres: [],
  license: '',
});

const POP = beat('pop', 120, 'C maj');
const TRAP = beat('trap', 140, 'D maj', 2, 'trap');

class FakeLive extends FakeContext {
  decodeCalls: (number | string)[] = [];
  failAssets = false;
  samples = SUNG;
  /** Different audio, and how long it takes to open, by uri. */
  takes = new Map<string, { samples: Float32Array; delayMs?: number }>();
  async decodeAudioData(input: number | string) {
    this.decodeCalls.push(input);
    const known = typeof input === 'string' ? this.takes.get(input) : undefined;
    if (known) {
      if (known.delayMs) await new Promise((resolve) => setTimeout(resolve, known.delayMs));
      return new FakeBuffer(1, known.samples.length, RATE, known.samples);
    }
    if (typeof input === 'string' && input.includes('take')) {
      return new FakeBuffer(1, this.samples.length, RATE, this.samples);
    }
    if (typeof input === 'number' && this.failAssets) throw new Error('cannot open that asset');
    return new FakeBuffer(2, RATE * 16, RATE);
  }
  resume = async () => {};
  close = async () => {};
}

class FakeOffline extends FakeContext {
  constructor(public options: { numberOfChannels: number; length: number; sampleRate: number }) {
    super();
    FakeOffline.made.push(this);
  }
  static made: FakeOffline[] = [];
  async startRendering() {
    const source = this.nodes.find((n) => n.kind === 'source');
    const buffer = source?.buffer as FakeBuffer | undefined;
    const { numberOfChannels, length, sampleRate } = this.options;
    const out = new FakeBuffer(numberOfChannels, length, sampleRate);
    // Pass the voice through, as a real render of it would.
    if (buffer?.channels[0]) out.channels[0].set(buffer.channels[0].slice(0, length));
    return out;
  }
}

function makeSession() {
  let live!: FakeLive;
  const api = {
    AudioContext: class extends FakeLive {
      constructor() {
        super();
        live = this;
      }
    },
    OfflineAudioContext: FakeOffline,
  } as unknown as SessionApi;
  const timings: string[] = [];
  const session = new VocalSession({ api, onTiming: (label) => timings.push(label) });
  return { session, live, timings };
}

const settings = (over: Partial<VocalSettings> = {}): VocalSettings => ({ ...DEFAULT_SETTINGS, ...over });

async function prepared() {
  const made = makeSession();
  await made.session.prepare({ id: 'take-1', uri: TAKE_URI });
  return made;
}

/** The newest graph's voice source. */
function voiceSource(live: FakeContext): FakeNode {
  const sources = live.nodes.filter((n) => n.kind === 'source' && !n.loop && !n.stopped);
  return sources[sources.length - 1];
}

function beatSource(live: FakeContext): FakeNode {
  const sources = live.nodes.filter((n) => n.kind === 'source' && n.loop && !n.stopped);
  return sources[sources.length - 1];
}

test('hears the take: phrases, sung, and its key', async () => {
  const { session } = await prepared();
  const a = session.analysis!;
  assert.equal(a.phraseCount, 4);
  assert.equal(a.sung, true);
  assert.equal(a.scalePc, 0, 'C major');
  assert.equal(session.preparedTakeId, 'take-1');
});

test('reports each step as it goes, and how long it took', async () => {
  const made = makeSession();
  const stages: string[] = [];
  await made.session.prepare({ id: 't', uri: TAKE_URI }, (s) => stages.push(s));
  assert.ok(stages.includes('Cleaning up your voice'));
  assert.deepEqual(made.timings, stages);
});

test('preparing the same take twice does the work once', async () => {
  const made = makeSession();
  const take = { id: 't', uri: TAKE_URI };
  await Promise.all([made.session.prepare(take), made.session.prepare(take)]);
  await made.session.prepare(take);
  assert.equal(made.live.decodeCalls.filter((c) => c === TAKE_URI).length, 1);
});

test('a newer take replaces one still being prepared', async () => {
  const made = makeSession();
  const first = made.session.prepare({ id: 'old', uri: TAKE_URI });
  const second = made.session.prepare({ id: 'new', uri: TAKE_URI });
  await Promise.all([first, second]);
  assert.equal(made.session.preparedTakeId, 'new');
});

test('an older take that finishes opening late cannot replace the newer one', async () => {
  const made = makeSession();
  const newer = join(gap(0.5), note(261.63, 1), gap(0.5));
  made.live.takes.set('file:///slow.m4a', { samples: SUNG, delayMs: 60 });
  made.live.takes.set('file:///fast.m4a', { samples: newer });
  const first = made.session.prepare({ id: 'old', uri: 'file:///slow.m4a' });
  const second = made.session.prepare({ id: 'new', uri: 'file:///fast.m4a' });
  await Promise.all([first, second]);
  assert.equal(made.session.preparedTakeId, 'new');
  assert.equal(made.session.analysis!.durationSec, newer.length / RATE);

  // Tuning works from the take itself, so it has to be the newer one.
  const before = FakeOffline.made.length;
  await made.session.ensureTune('polished');
  const tuned = FakeOffline.made[before].nodes.find((n) => n.kind === 'source')!;
  assert.equal((tuned.buffer as FakeBuffer).length, newer.length);
});

test('a tuning pass still running when the take is replaced cannot land on the new take', async () => {
  const made = makeSession();
  const quiet = SUNG;
  const loud = SUNG.map((v) => v * 2);
  made.live.takes.set('file:///a.m4a', { samples: quiet });
  made.live.takes.set('file:///b.m4a', { samples: loud });
  await made.session.prepare({ id: 'a', uri: 'file:///a.m4a' });
  const tuning = made.session.ensureTune('hard');
  await made.session.prepare({ id: 'b', uri: 'file:///b.m4a' });
  await tuning;

  // Nothing has tuned B yet, so asking for tuned B must fall back to B itself, never to A.
  for (const engineer of [true, false]) {
    await made.session.swapTo(POP, settings({ tune: 'hard', engineer }), 0);
    const placed = voiceSource(made.live).buffer as FakeBuffer;
    const peak = placed.channels[0].reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(peak > 0.6, `engineer ${engineer}: the voice playing peaks at ${peak}, so it's the quiet old take`);
  }
});

test('a take replaced during tuning\'s very last step still cannot land on the new take', async () => {
  const made = makeSession();
  made.live.takes.set('file:///a.m4a', { samples: SUNG });
  made.live.takes.set('file:///b.m4a', { samples: SUNG.map((v) => v * 2) });
  await made.session.prepare({ id: 'a', uri: 'file:///a.m4a' });

  let replacing: Promise<void> | undefined;
  await made.session.ensureTune('hard', (stage) => {
    if (stage === 'Cleaning up the tuned take') {
      replacing = made.session.prepare({ id: 'b', uri: 'file:///b.m4a' });
    }
  });
  assert.ok(replacing, 'the take was replaced mid-tuning');
  await replacing;

  await made.session.swapTo(POP, settings({ tune: 'hard' }), 0);
  const placed = voiceSource(made.live).buffer as FakeBuffer;
  const peak = placed.channels[0].reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(peak > 0.6, `the voice playing peaks at ${peak}, so it's the quiet old take`);
});

test('a path with no file:// still opens as a file, not a bundled asset', async () => {
  const made = makeSession();
  await made.session.prepare({ id: 't', uri: '/data/take.m4a' });
  assert.ok(made.live.decodeCalls.includes('file:///data/take.m4a'));
});

test('the first beat starts a bar before the voice comes in, not at the top of the intro', async () => {
  const { session, live } = await prepared();
  await session.swapTo(POP, settings());
  const from = voiceSource(live).started!.offset;
  assert.ok(from > 0, `started at ${from}`);
  assert.ok(session.positionSec() < session.songSec());
});

test('each swipe brings the same phrase in on the new beat', async () => {
  const { session, live } = await prepared();
  await session.swapTo(POP, settings(), 12);
  await session.swapTo(TRAP, settings());
  // Fake clock hasn't moved, so 12 s in on the first beat is still in a phrase.
  const offset = voiceSource(live).started!.offset;
  assert.ok(offset > 0);
  assert.ok(beatSource(live).buffer !== null);
});

test('a burst of swipes settles on the last one', async () => {
  const { session, live } = await prepared();
  const results = await Promise.all([
    session.swapTo(POP, settings()),
    session.swapTo(TRAP, settings()),
  ]);
  assert.equal(results[0], null, 'the first was overtaken');
  assert.notEqual(results[1], null);
  const beats = live.nodes.filter((n) => n.kind === 'source' && n.loop);
  assert.equal(beats.length, 1, 'only the last one ever played');
  assert.equal(results[1] !== null, true);
});

test('swapping beats fades the old song out', async () => {
  const { session, live } = await prepared();
  await session.swapTo(POP, settings());
  const firstVoice = voiceSource(live);
  await session.swapTo(TRAP, settings());
  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.equal(firstVoice.stopped, true);
});

test('stopping cancels a swipe that is still opening its beat', async () => {
  const { session, live } = await prepared();
  const pending = session.swapTo(POP, settings());
  session.stop();
  assert.equal(await pending, null);
  assert.equal(live.nodes.filter((n) => n.kind === 'source').length, 0);
  assert.equal(session.isPlaying(), false);
});

test('a beat is opened once, and swiping back is free', async () => {
  const { session, live } = await prepared();
  await session.swapTo(POP, settings());
  await session.swapTo(TRAP, settings());
  await session.swapTo(POP, settings());
  assert.equal(live.decodeCalls.filter((c) => c === 1).length, 1);
});

test('old beats fall out of memory, but never the one playing', async () => {
  const { session, live } = await prepared();
  await session.swapTo(POP, settings());
  for (let i = 10; i < 18; i++) await session.loadBeat(beat(`b${i}`, 120, 'C maj', i));
  const opened = live.decodeCalls.filter((c) => c === 1).length;
  await session.swapTo(POP, settings());
  assert.equal(live.decodeCalls.filter((c) => c === 1).length, opened, 'the playing beat stayed');
  await session.loadBeat(beat('b10', 120, 'C maj', 10));
  assert.equal(live.decodeCalls.filter((c) => c === 10).length, 2, 'the oldest had to be opened again');
});

test('a beat with no audio file refuses clearly', async () => {
  const { session } = await prepared();
  await assert.rejects(session.loadBeat({ ...POP, id: 'silent', asset: null }), /no audio file/);
});

test('falls back to the asset path when the engine cannot open a bundled beat', async () => {
  const api = {
    AudioContext: class extends FakeLive {
      failAssets = true;
    },
    OfflineAudioContext: FakeOffline,
  } as unknown as SessionApi;
  const session = new VocalSession({ api, assetUri: async () => 'file:///assets/beat.m4a' });
  await session.prepare({ id: 't', uri: TAKE_URI });
  await assert.doesNotReject(session.loadBeat(POP));
});

test('a beat moves to fit a sung take, and stays put for a spoken one', async () => {
  const { session } = await prepared();
  assert.equal(session.describeFit(POP, settings()).semitones, 0, 'same key');
  const fit = session.describeFit(TRAP, settings());
  assert.ok(Math.abs(fit.semitones) <= 2 && fit.semitones !== 0, `moved ${fit.semitones}`);
  assert.equal(fit.bpm, Math.round(140 * Math.pow(2, fit.semitones / 12)));
  assert.equal(session.describeFit(TRAP, settings({ keyMatch: false })).semitones, 0, 'key match off');

  const speech = makeSession();
  speech.live.samples = join(gap(0.5), note(200, 0.2), gap(0.5), note(240, 0.2), gap(0.5));
  await speech.session.prepare({ id: 'spoken', uri: TAKE_URI });
  assert.equal(speech.session.analysis!.sung, false);
  assert.equal(speech.session.describeFit(TRAP, settings()).semitones, 0);
});

test('tuning bakes once per level, on request, through the pitch shifter', async () => {
  const { session } = await prepared();
  const before = FakeOffline.made.length;
  await Promise.all([session.ensureTune('polished'), session.ensureTune('polished')]);
  const bakes = FakeOffline.made.slice(before);
  assert.equal(bakes.length, 2, 'one tuning pass, one engineer pass');
  const shifter = bakes[0].nodes.find((n) => n.kind === 'source')!;
  assert.deepEqual(shifter.options, { pitchCorrection: true });
  assert.ok(shifter.detune.events.some((e) => e.kind === 'curve'));

  await session.ensureTune('polished');
  assert.equal(FakeOffline.made.length, before + 2);
  await session.ensureTune('off');
  assert.equal(FakeOffline.made.length, before + 2, 'off needs nothing');
});

test('a tuning level that is not ready yet plays the untuned voice rather than failing', async () => {
  const { session } = await prepared();
  await assert.doesNotReject(session.swapTo(POP, settings({ tune: 'hard' })));
  assert.equal(session.isPlaying(), true);
});

test('a take sung over a beat keeps its timing and the key it was sung in', async () => {
  const made = makeSession();
  const rate = Math.pow(2, 1 / 12);
  await made.session.prepare({
    id: 'synced',
    uri: TAKE_URI,
    sync: { beatId: 'trap', beatRate: rate, leadSec: 0.2 },
  });
  const fit = made.session.describeFit(TRAP, settings());
  assert.equal(fit.semitones, 1, 'the rate it was sung at, whatever key match would say');

  await made.session.swapTo(TRAP, settings(), 0);
  assert.equal(beatSource(made.live).playbackRate.value, rate);

  // On any other beat it's just a take: phrase lock and key match as normal.
  assert.equal(made.session.describeFit(POP, settings()).semitones, 0);
});

test('the bed plays the beat alone at the requested rate, and says when it starts', async () => {
  const { session, live } = await prepared();
  const entry = await session.loadBeat(TRAP);
  const before = Date.now();
  const startsAt = session.startBed(entry, 1.1);
  assert.ok(startsAt >= before);
  const sources = live.nodes.filter((n) => n.kind === 'source');
  assert.equal(sources.length, 1, 'beat only, no voice');
  assert.equal(sources[0].playbackRate.value, 1.1);
  assert.ok(session.songSec() >= 100, 'the bed outlasts the longest take');
});

test('the knobs reach whatever is playing', async () => {
  const { session, live } = await prepared();
  await session.swapTo(POP, settings({ mix: { vocalVolume: 0.85 } }));
  const level = voiceSource(live).outputs[0] as FakeNode;
  session.setMix({ vocalVolume: 0.425 });
  assert.ok(level.gain.events.some((e) => e.kind === 'target'));
  assert.doesNotThrow(() => {
    session.stop();
    session.setMix({ vocalVolume: 0.1 });
  });
});

test('the render is the song, sized to the plan, in stereo', async () => {
  const { session } = await prepared();
  const { song, plan } = await session.render(POP, settings());
  assert.equal(song.numberOfChannels, 2);
  assert.equal(song.length, Math.ceil(plan.songSec * RATE));
  assert.equal(session.isPlaying(), false, 'nothing plays over a render');
});

test('restart goes back to just before the voice, on the same beat', async () => {
  const { session, live } = await prepared();
  await session.swapTo(POP, settings());
  const entry = voiceSource(live).started!.offset;
  await session.swapTo(POP, settings(), 15);
  session.restart();
  assert.equal(voiceSource(live).started!.offset, entry);
});

test('playing before the take is ready says so', async () => {
  const { session } = makeSession();
  await assert.rejects(session.swapTo(POP, settings()), /not been prepared/);
});

test('the same array and engine buffer are reused from one swipe to the next', async () => {
  const { session, live } = await prepared();
  const created = () => live.nodes.length;
  await session.swapTo(TRAP, settings(), 0);
  const first = voiceSource(live).buffer;
  await session.swapTo(TRAP, settings(), 0);
  assert.equal(voiceSource(live).buffer, first);
  assert.ok(created() > 0);
});

test('dispose stops the sound and closes the context', async () => {
  const { session, live } = await prepared();
  let closed = false;
  live.close = async () => {
    closed = true;
  };
  await session.swapTo(POP, settings());
  session.dispose();
  assert.equal(session.isPlaying(), false);
  assert.equal(closed, true);
});
