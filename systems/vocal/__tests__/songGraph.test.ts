import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AudioBuffer, BaseAudioContext } from 'react-native-audio-api';
import { type Phrase } from '../../../audio/vocal/analysis';
import { DEFAULT_MIX } from '../../../constants/audioConfig';
import type { MixSettings } from '../../../types/audio';
import { softClipCurve, vocalSoundFor, type VocalSound } from '../../../audio/vocal/engineer';
import { buildSongGraph, renderSong, type NewOffline, type SongInput } from '../../../audio/vocal/songGraph';
import { duckCurve, planTiming } from '../../../audio/vocal/timing';
import { FakeContext, FakeNode, FakeParam } from './fakeEngine';

/** The song's audio graph, against the stand-in engine in fakeEngine.ts. */

const phrase = (startSec: number, endSec: number): Phrase => ({
  startSec,
  endSec,
  anchorSec: startSec + 0.04,
  levelDb: -20,
});

const VOICE = { duration: 40 } as unknown as AudioBuffer;
const BEAT = { duration: 16 } as unknown as AudioBuffer;
const ROOM = {} as unknown as AudioBuffer;

function input(sound: VocalSound = vocalSoundFor('pop'), beatRate = 1): SongInput {
  const plan = planTiming([phrase(0.5, 3), phrase(4, 7), phrase(9, 12), phrase(30, 36)], { beatSec: 0.5, lock: true });
  return {
    voice: VOICE,
    beat: BEAT,
    beatRate,
    plan,
    sound,
    room: ROOM,
    clipCurve: softClipCurve(9),
    duck: duckCurve(plan, sound.duckDb),
    voiceGain: 2,
    mix: null,
  };
}

function build(sound?: VocalSound, startAt = 11, from = 0, beatRate = 1) {
  const ctx = new FakeContext();
  const song = input(sound, beatRate);
  const handle = buildSongGraph(ctx as unknown as BaseAudioContext, song, startAt, from);
  return { ctx, song, handle };
}

test('voice and beat both reach the speakers', () => {
  const { ctx } = build();
  assert.ok(ctx.reaches(ctx.sourceOf(VOICE), ctx.destination), 'voice');
  assert.ok(ctx.reaches(ctx.sourceOf(BEAT), ctx.destination), 'beat');
});

test('the dry voice reaches the speakers on its own, with no effects to carry it', () => {
  const { ctx } = build({ ...vocalSoundFor('pop'), reverbSend: 0, echoSend: 0, doubleDb: null });
  assert.ok(ctx.reaches(ctx.sourceOf(VOICE), ctx.destination));
});

test('everything goes through the safety curve', () => {
  const { ctx } = build();
  const shaper = ctx.nodes.find((n) => n.kind === 'shaper')!;
  assert.deepEqual(shaper.outputs, [ctx.destination]);
  const intoSpeakers = ctx.nodes.filter((n) => n.outputs.includes(ctx.destination));
  assert.deepEqual(intoSpeakers, [shaper], 'nothing bypasses it');
});

test('from the top, both start together at the start of their files', () => {
  const { ctx } = build();
  assert.deepEqual(ctx.sourceOf(VOICE).started, { when: 11, offset: 0 });
  assert.deepEqual(ctx.sourceOf(BEAT).started, { when: 11, offset: 0 });
  assert.equal(ctx.sourceOf(BEAT).loop, true);
});

test('resuming mid-song lines both up to that moment', () => {
  const { ctx } = build(undefined, 11, 21);
  assert.deepEqual(ctx.sourceOf(VOICE).started, { when: 11, offset: 21 });
  // The beat is a 16-second loop, so 21 seconds in is 5 seconds into its second pass.
  assert.deepEqual(ctx.sourceOf(BEAT).started, { when: 11, offset: 5 });
});

test('a key-matched beat stays in step: its file moves at its own rate', () => {
  const rate = Math.pow(2, 1 / 12);
  const { ctx } = build(undefined, 11, 10, rate);
  assert.equal(ctx.sourceOf(BEAT).playbackRate.value, rate);
  const offset = ctx.sourceOf(BEAT).started!.offset;
  assert.ok(Math.abs(offset - (10 * rate) % 16) < 1e-9, `offset ${offset}`);
});

test('a voice that has already finished does not start', () => {
  const { ctx } = build(undefined, 11, 41);
  assert.equal(ctx.sourceOf(VOICE).started, null);
  assert.ok(ctx.sourceOf(BEAT).started);
});

test('the graph stays far under the engine\'s 1024-change queue', () => {
  const heavy: VocalSound = { ...vocalSoundFor('pop'), doubleDb: -9, reverbSend: 0.2, echoSend: 0.1 };
  const { ctx } = build(heavy);
  assert.ok(ctx.changes < 120, `${ctx.changes} changes`);
});

test('the duck curve starts where the song does, and owns its buffer', () => {
  // The fake param asserts ownership: this throws if the slice ever becomes a subarray.
  const { ctx, song } = build(undefined, 11, 20);
  const duck = ctx.nodes.filter((n) => n.gain.events.some((e) => e.kind === 'curve'));
  assert.equal(duck.length, 1);
  const event = duck[0].gain.events.find((e) => e.kind === 'curve')!;
  assert.equal(event.at, 11);
  assert.equal(event.length, song.duck.length - Math.floor(20 / 0.02));
});

test('the beat opens over the intro, and only from the point the song starts', () => {
  // The first filter made is the master's DJ filter, the second is the beat's intro.
  const introFilter = (ctx: FakeContext) => ctx.nodes.filter((n) => n.kind === 'filter')[1];
  const top = build();
  const events = introFilter(top.ctx).frequency.events;
  assert.equal(events[0].value, 500);
  assert.equal(events[0].at, 11);
  assert.equal(events[1].value, 18000);
  assert.equal(events[1].at, 11 + top.song.plan.introSec);

  const partway = build(undefined, 11, top.song.plan.introSec / 2);
  const midEvents = introFilter(partway.ctx).frequency.events;
  assert.ok(midEvents[0].value! > 500 && midEvents[0].value! < 18000, 'already part open');

  const past = build(undefined, 11, top.song.plan.introSec + 1);
  const pastFilter = introFilter(past.ctx);
  assert.equal(pastFilter.frequency.events.length, 0);
  assert.equal(pastFilter.frequency.value, 18000);
});

test('the song fades out over its last bar and a resume fades in', () => {
  const { ctx, song } = build(undefined, 11, 0);
  const out = ctx.nodes.find((n) => n.gain.events.some((e) => e.kind === 'linear'))!;
  const fade = out.gain.events.filter((e) => e.kind === 'linear');
  assert.equal(fade.length, 1, 'no fade-in from the top');
  assert.equal(fade[0].value, 0);
  assert.equal(fade[0].at, 11 + song.plan.songSec);

  const resumed = build(undefined, 11, 5);
  const resumedOut = resumed.ctx.nodes.find((n) => n.gain.events.some((e) => e.kind === 'linear'))!;
  assert.equal(resumedOut.gain.events[0].value, 0, 'starts silent');
  assert.equal(resumedOut.gain.events[1].value, 1, 'then comes up');
});

test('a doubled sound adds a quiet copy each side; a single voice has none', () => {
  const doubled = build({ ...vocalSoundFor('pop'), doubleDb: -9 });
  const pans = doubled.ctx.nodes.filter((n) => n.kind === 'panner').map((n) => n.pan.value);
  assert.deepEqual(pans, [-0.7, 0.7]);
  const single = build({ ...vocalSoundFor('pop'), doubleDb: null });
  assert.equal(single.ctx.nodes.filter((n) => n.kind === 'panner').length, 0);
});

test('a dry sound has no room and no echo', () => {
  const dry = build({ ...vocalSoundFor('pop'), reverbSend: 0, echoSend: 0, doubleDb: null });
  assert.equal(dry.ctx.nodes.filter((n) => n.kind === 'convolver').length, 0);
  assert.equal(dry.ctx.nodes.filter((n) => n.kind === 'delay').length, 0);
});

// ─── The player's knobs ─────────────────────────────────────────────────────

function buildWith(mix: Partial<MixSettings> | null, voice: AudioBuffer | null = VOICE) {
  const ctx = new FakeContext();
  const song: SongInput = { ...input(), mix, voice };
  const handle = buildSongGraph(ctx as unknown as BaseAudioContext, song, 11, 0);
  return { ctx, song, handle };
}

const targets = (param: FakeParam) => param.events.filter((e) => e.kind === 'target').map((e) => e.value);

test('leaving every knob alone sounds the same as no knobs at all', () => {
  const plain = buildWith(null).ctx;
  const knobs = buildWith(DEFAULT_MIX).ctx;
  const gains = (ctx: FakeContext) => ctx.nodes.map((n) => Number(n.gain.value.toFixed(6)));
  assert.deepEqual(gains(knobs), gains(plain));
});

test('dragging a knob moves the live graph without restarting anything', () => {
  const { ctx, handle } = buildWith(DEFAULT_MIX);
  const voice = ctx.sourceOf(VOICE);
  const started = { ...voice.started };
  const before = ctx.nodes.length;
  handle.setMix({ ...DEFAULT_MIX, vocalVolume: DEFAULT_MIX.vocalVolume / 2 });
  assert.equal(ctx.nodes.length, before, 'no new nodes');
  assert.deepEqual(voice.started, started, 'the song carries on');
  const voiceLevel = voice.outputs[0] as FakeNode;
  assert.deepEqual(targets(voiceLevel.gain), [vocalSoundFor('pop').vocalGain * 2 * 0.5], 'half the volume');
});

test('every knob starts from an event, so its first move does not jump', () => {
  // The engine starts a param's first ramp from its default, ignoring `.value`.
  const { ctx, handle } = buildWith(DEFAULT_MIX);
  handle.setMix({ ...DEFAULT_MIX, vocalVolume: 0.5, beatVolume: 0.5, space: 0.5, echo: 0.5, drive: 0.5, filter: 0.3 });
  const moved: FakeParam[] = [];
  for (const node of ctx.nodes) {
    for (const param of [node.gain, node.frequency, node.Q]) {
      if (param.events.some((e) => e.kind === 'target')) moved.push(param);
    }
  }
  assert.ok(moved.length >= 10, `${moved.length} params moved`);
  for (const param of moved) {
    const first = param.events[0];
    assert.equal(first.kind, 'set', 'starts from an event');
    assert.equal(first.at, 11, 'at the moment the song starts');
    assert.equal(first.value, param.value, 'holding the level it was set to');
  }
});

test('the DJ filter sweeps from low-pass to high-pass as it crosses the middle', () => {
  const { ctx, handle } = buildWith(DEFAULT_MIX);
  // The first filter made is the master's; the second is the beat's intro.
  const dj = ctx.nodes.filter((n) => n.kind === 'filter')[0];
  assert.equal(dj.type, 'lowpass');
  handle.setMix({ ...DEFAULT_MIX, filter: 0.9 });
  assert.equal(dj.type, 'highpass');
});

test('knobs are ignored after the song has stopped', () => {
  const { ctx, handle } = buildWith(DEFAULT_MIX);
  const voiceLevel = ctx.sourceOf(VOICE).outputs[0] as FakeNode;
  handle.stop(0.001);
  handle.setMix({ ...DEFAULT_MIX, vocalVolume: 0.1 });
  assert.deepEqual(targets(voiceLevel.gain), []);
});

test('the beat can play on its own, for singing over', () => {
  const { ctx } = buildWith(null, null);
  assert.ok(ctx.reaches(ctx.sourceOf(BEAT), ctx.destination));
  assert.equal(ctx.nodes.filter((n) => n.kind === 'source').length, 1, 'no voice source');
});

test('stopping twice is safe, and the sources end', async () => {
  const { ctx, handle } = build();
  const voice = ctx.sourceOf(VOICE);
  const beat = ctx.sourceOf(BEAT);
  handle.stop(0.001);
  handle.stop(0.001);
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(voice.stopped, true);
  assert.equal(beat.stopped, true);
});

test('stopping lets go of the audio and the whole graph, or every swipe would leak', async () => {
  const { ctx, handle } = build({ ...vocalSoundFor('pop'), doubleDb: -9, reverbSend: 0.2, echoSend: 0.1 });
  const sources = ctx.nodes.filter((n) => n.kind === 'source');
  handle.stop(0.001);
  await new Promise((resolve) => setTimeout(resolve, 40));
  for (const source of sources) assert.equal(source.buffer, null, 'each source holds a full copy of its audio');
  const stillWired = ctx.nodes.filter((n) => n !== ctx.destination && n.outputs.length > 0);
  assert.deepEqual(stillWired.map((n) => n.kind), [], 'nothing left connected, feedback loop included');
});

test('the render is exactly the planned song length, in stereo', async () => {
  const song = input();
  let asked: number[] = [];
  const ctx = new FakeContext();
  const newOffline = ((channels: number, length: number, rate: number) => {
    asked = [channels, length, rate];
    return Object.assign(ctx, { startRendering: async () => 'rendered' });
  }) as unknown as NewOffline;
  const result = await renderSong(newOffline, song, 48000);
  assert.equal(result as unknown as string, 'rendered');
  assert.deepEqual(asked, [2, Math.ceil(song.plan.songSec * 48000), 48000]);
  assert.deepEqual(ctx.sourceOf(VOICE).started, { when: 0, offset: 0 });
});
