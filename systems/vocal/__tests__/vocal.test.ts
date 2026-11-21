import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectPhrases, findLag, measureFrames, toDb, type Phrase } from '../../../audio/vocal/analysis';
import {
  centsToScale,
  classifyDelivery,
  estimateKey,
  keyFit,
  scaleOfKey,
  trackPitch,
  tuneCurve,
} from '../../../audio/vocal/pitch';
import { duckCurve, gridFor, placeVoice, planTiming, resumePoint } from '../../../audio/vocal/timing';
import { CLIP_PRE_GAIN, engineerCurves, makeImpulse, normalizeGain, peakOf, softClipCurve } from '../../../audio/vocal/engineer';
import { encodeWav } from '../../../audio/vocal/wav';

/**
 * Synthetic takes stand in for a voice: harmonics for sung notes, noise for
 * an "s", quiet noise for the room. They can't say how it sounds (that's the
 * phone test), only that the numbers come out where the maths says they must.
 */

const RATE = 48000;

/** A voice-like tone: a fundamental and a few falling harmonics. */
function tone(hz: number, sec: number, amp = 0.3, rate = RATE): Float32Array {
  const n = Math.floor(sec * rate);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    out[i] =
      amp *
      (Math.sin(2 * Math.PI * hz * t) +
        0.5 * Math.sin(4 * Math.PI * hz * t) +
        0.25 * Math.sin(6 * Math.PI * hz * t));
  }
  return out;
}

/** Repeatable noise, so a test can't fail one run in a hundred. */
function noise(sec: number, amp: number, seed = 1, rate = RATE): Float32Array {
  const n = Math.floor(sec * rate);
  const out = new Float32Array(n);
  let s = seed >>> 0 || 1;
  for (let i = 0; i < n; i++) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    out[i] = ((s / 0xffffffff) * 2 - 1) * amp;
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

/** Room noise under the whole thing. */
function withRoom(voice: Float32Array, amp = 0.001): Float32Array {
  const room = noise(voice.length / RATE, amp, 7);
  return voice.map((v, i) => v + room[i]);
}

const phrase = (startSec: number, endSec: number, levelDb = -20): Phrase => ({
  startSec,
  endSec,
  anchorSec: startSec + 0.04,
  levelDb,
});

function near(actual: number, expected: number, tolerance: number, label: string) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: got ${actual}, wanted ${expected} ±${tolerance}`);
}

// ─── Finding the phrases ────────────────────────────────────────────────────

test('finds each phrase and where the voice comes in', () => {
  const take = withRoom(
    join(new Float32Array(RATE), tone(220, 1), new Float32Array(RATE * 0.5), tone(220, 1.5), new Float32Array(RATE))
  );
  const { phrases } = detectPhrases(measureFrames(take, RATE));
  assert.equal(phrases.length, 2);
  near(phrases[0].anchorSec, 1, 0.03, 'first anchor');
  near(phrases[1].anchorSec, 2.5, 0.03, 'second anchor');
  assert.ok(phrases[0].startSec < phrases[0].anchorSec, 'room before the voice');
  assert.ok(phrases[0].endSec <= phrases[1].startSec, 'slices never overlap');
});

test('a short breath between words stays inside one phrase', () => {
  const take = withRoom(join(tone(220, 0.8), new Float32Array(RATE * 0.1), tone(220, 0.8), new Float32Array(RATE)));
  assert.equal(detectPhrases(measureFrames(take, RATE)).phrases.length, 1);
});

test('a click on the mic is not a phrase', () => {
  const take = withRoom(join(new Float32Array(RATE), tone(220, 0.05), new Float32Array(RATE), tone(220, 1), new Float32Array(RATE)));
  const { phrases } = detectPhrases(measureFrames(take, RATE));
  assert.equal(phrases.length, 1);
  near(phrases[0].anchorSec, 2.05, 0.03, 'the real phrase');
});

test('an empty room has no phrases', () => {
  assert.equal(detectPhrases(measureFrames(noise(3, 0.001), RATE)).phrases.length, 0);
  assert.equal(detectPhrases(measureFrames(new Float32Array(RATE), RATE)).phrases.length, 0);
  assert.equal(detectPhrases(measureFrames(new Float32Array(0), RATE)).phrases.length, 0);
});

test('a faint hum is not a voice, however much it stands out from silence', () => {
  // Near-digital silence with a very quiet hum over it: a clear jump, but nobody singing.
  const take = withRoom(join(new Float32Array(RATE), tone(220, 1, 0.0005), new Float32Array(RATE)), 0.00001);
  assert.equal(detectPhrases(measureFrames(take, RATE)).phrases.length, 0);
});

test('findLag measures a fixed delay from the loudness shape', () => {
  const a = withRoom(join(new Float32Array(RATE), tone(220, 1), new Float32Array(RATE), tone(330, 0.5), new Float32Array(RATE)));
  const delayed = join(new Float32Array(Math.round(RATE * 0.12)), a);
  const lag = findLag(measureFrames(a, RATE).rms, measureFrames(delayed, RATE).rms, 50);
  near(lag, 12, 1, 'frames of delay');
});

// ─── Phrase lock ────────────────────────────────────────────────────────────

const VERSE = [phrase(0.4, 2.1), phrase(2.45, 3.3), phrase(3.71, 6.2), phrase(6.33, 7.9), phrase(8.9, 10)];

function anchorsOnGrid(plan: ReturnType<typeof planTiming>, source: Phrase[]) {
  plan.phrases.forEach((p, i) => {
    const anchor = p.songStartSec + (source[i].anchorSec - source[i].startSec);
    const beats = anchor / plan.gridSec;
    near(beats, Math.round(beats), 1e-6, `phrase ${i} on the grid`);
  });
}

test('every phrase lands on the grid, at any tempo', () => {
  for (const bpm of [72, 88, 100, 124, 140, 170]) {
    const plan = planTiming(VERSE, { beatSec: 60 / bpm, lock: true });
    anchorsOnGrid(plan, VERSE);
    assert.ok(plan.gridSec >= 0.3 && plan.gridSec <= 0.6, `grid at ${bpm} bpm is ${plan.gridSec}`);
  }
});

test('locked phrases keep their order and never overlap', () => {
  for (const bpm of [72, 100, 170]) {
    const plan = planTiming(VERSE, { beatSec: 60 / bpm, lock: true });
    for (let i = 1; i < plan.phrases.length; i++) {
      const prev = plan.phrases[i - 1];
      const prevEnd = prev.songStartSec + (prev.sourceEndSec - prev.sourceStartSec);
      assert.ok(plan.phrases[i].songStartSec >= prevEnd, `phrase ${i} at ${bpm} bpm overlaps`);
    }
  }
});

test('waiting for a grid line once does not push the rest of the take back', () => {
  // A long phrase, a tiny gap, then the rest: the second has to wait, the third must not drift.
  const take = [phrase(0, 3.01), phrase(3.02, 4), phrase(9, 10)];
  const plan = planTiming(take, { beatSec: 0.5, lock: true });
  const natural = plan.introSec + (take[2].anchorSec - take[0].anchorSec);
  const anchor = plan.phrases[2].songStartSec + 0.04;
  near(anchor, natural, plan.gridSec / 2 + 1e-6, 'third phrase stays where the take put it');
});

test('moves are small: at most half a grid line unless a phrase has to wait', () => {
  const take = [phrase(0.4, 1), phrase(2.45, 3), phrase(4.71, 5), phrase(7.33, 8)];
  const plan = planTiming(take, { beatSec: 60 / 100, lock: true });
  plan.phrases.forEach((p, i) => {
    const natural = plan.introSec + (take[i].anchorSec - take[0].anchorSec);
    near(p.songStartSec + 0.04, natural, plan.gridSec / 2 + 1e-6, `phrase ${i}`);
  });
});

test('lock off keeps the take exactly as sung', () => {
  const plan = planTiming(VERSE, { beatSec: 60 / 100, lock: false });
  assert.equal(plan.locked, false);
  plan.phrases.forEach((p, i) => {
    near(p.songStartSec + 0.04 - plan.introSec, VERSE[i].anchorSec - VERSE[0].anchorSec, 1e-9, `phrase ${i}`);
  });
});

test('the song has an intro and ends on a bar line after the voice', () => {
  const plan = planTiming(VERSE, { beatSec: 60 / 140, lock: true });
  assert.ok(plan.introSec >= 5);
  const introBars = plan.introSec / plan.barSec;
  near(introBars, Math.round(introBars), 1e-9, 'intro is whole bars');
  const bars = plan.songSec / plan.barSec;
  near(bars, Math.round(bars), 1e-9, 'song is whole bars');
  const last = plan.phrases[plan.phrases.length - 1];
  assert.ok(plan.songSec >= last.songStartSec + (last.sourceEndSec - last.sourceStartSec));
});

test('a take with no phrases still gives a playable plan', () => {
  const plan = planTiming([], { beatSec: 0.5, lock: true });
  assert.equal(plan.phrases.length, 0);
  assert.ok(plan.songSec > 0);
  assert.equal(resumePoint(plan, plan, 3), 0);
});

test('a full 100-second take stays a sensible song length', () => {
  const take: Phrase[] = [];
  for (let t = 0.5; t < 99; t += 2.9) take.push(phrase(t, t + 2.4));
  for (const bpm of [72, 124, 170]) {
    const plan = planTiming(take, { beatSec: 60 / bpm, lock: true });
    assert.ok(plan.songSec < 135, `${bpm} bpm made a ${plan.songSec}s song`);
  }
});

test('gridFor halves wide beats and leaves comfortable ones', () => {
  near(gridFor(60 / 72), 60 / 72 / 2, 1e-9, '72 bpm');
  near(gridFor(60 / 124), 60 / 124, 1e-9, '124 bpm');
});

test('placeVoice lays each slice at its spot and leaves the rest silent', () => {
  const source = new Float32Array(RATE * 4).fill(0.5);
  const plan = planTiming([phrase(1, 2)], { beatSec: 0.5, lock: true });
  const out = placeVoice(source, RATE, plan);
  assert.equal(out.length, Math.ceil(plan.songSec * RATE));
  const at = Math.round(plan.phrases[0].songStartSec * RATE);
  assert.equal(out[at - 1], 0, 'silent before');
  assert.equal(out[at + RATE / 2], 0.5, 'the voice in the middle');
  assert.equal(out[at + RATE + 10], 0, 'silent after');
});

test('placeVoice fades the edges, so a raw slice cannot click', () => {
  const source = new Float32Array(RATE * 4).fill(0.5);
  const plan = planTiming([phrase(1, 2)], { beatSec: 0.5, lock: true });
  const out = placeVoice(source, RATE, plan);
  const at = Math.round(plan.phrases[0].songStartSec * RATE);
  assert.equal(out[at], 0, 'starts from nothing');
  let biggestJump = 0;
  for (let i = at - 2; i < at + RATE + 2; i++) biggestJump = Math.max(biggestJump, Math.abs(out[i + 1] - out[i]));
  assert.ok(biggestJump < 0.01, `jump of ${biggestJump}`);
});

test('placeVoice survives a slice running past the end of the take', () => {
  const source = new Float32Array(RATE).fill(0.5);
  const plan = planTiming([phrase(0.5, 5)], { beatSec: 0.5, lock: true });
  assert.doesNotThrow(() => placeVoice(source, RATE, plan));
});

test('the beat leans back under the voice and recovers after', () => {
  const plan = planTiming([phrase(1, 3)], { beatSec: 0.5, lock: true });
  const curve = duckCurve(plan, 6);
  const at = (sec: number) => curve[Math.round(sec / 0.02)];
  const start = plan.phrases[0].songStartSec;
  near(at(0.5), 1, 1e-6, 'untouched in the intro');
  near(at(start + 1), 0.5, 0.01, 'down 6 dB under the voice');
  near(at(plan.songSec), 1, 0.01, 'back up by the end');
});

test('changing beats picks up the same phrase, one beat early', () => {
  const a = planTiming(VERSE, { beatSec: 60 / 88, lock: true });
  const b = planTiming(VERSE, { beatSec: 60 / 140, lock: true });
  const during = a.phrases[2].songStartSec + 0.5;
  near(resumePoint(a, b, during), b.phrases[2].songStartSec - b.beatSec, 1e-9, 'same phrase');
  near(resumePoint(a, b, 1), 1, 1e-9, 'same point in the intro');
});

// ─── Pitch and key ──────────────────────────────────────────────────────────

const held = (hz: number, sec = 1) => phrase(0, sec, -15);

test('tracks the pitch of a held note, low and high', () => {
  for (const hz of [98, 110, 220, 440, 620]) {
    const track = trackPitch(tone(hz, 1), RATE, [held(hz)]);
    const voiced = Array.from(track.hz).filter((v) => v > 0);
    assert.ok(voiced.length > 15, `${hz} Hz: only ${voiced.length} frames`);
    const mid = voiced.sort((x, y) => x - y)[Math.floor(voiced.length / 2)];
    const cents = 1200 * Math.log2(mid / hz);
    near(cents, 0, 15, `${hz} Hz in cents`);
  }
});

test('finds no pitch in noise', () => {
  const track = trackPitch(noise(1, 0.3), RATE, [held(0)]);
  const voiced = Array.from(track.hz).filter((v) => v > 0).length;
  assert.ok(voiced < track.hz.length * 0.2, `${voiced} of ${track.hz.length} frames had a pitch`);
});

test('skips the silence between phrases entirely', () => {
  const take = join(tone(220, 1), new Float32Array(RATE), tone(220, 1));
  const track = trackPitch(take, RATE, [phrase(0, 1), phrase(2, 3)]);
  const gapFrame = Math.round(1.5 / track.hopSec);
  assert.equal(track.hz[gapFrame], 0);
});

/** Pitch frames for a run of notes, each held a while. */
function trackOf(midiNotes: number[], framesEach = 12) {
  const hz = new Float32Array(midiNotes.length * framesEach);
  midiNotes.forEach((m, i) => hz.fill(440 * Math.pow(2, (m - 69) / 12), i * framesEach, (i + 1) * framesEach));
  return { hopSec: 0.03, hz };
}

test('held notes read as singing, sliding pitch as speech', () => {
  assert.equal(classifyDelivery(trackOf([60, 62, 64, 65, 67, 69, 71, 72])).sung, true);
  const slide = new Float32Array(200);
  for (let i = 0; i < slide.length; i++) slide[i] = 120 * Math.pow(2, (i % 20) / 12);
  assert.equal(classifyDelivery({ hopSec: 0.03, hz: slide }).sung, false);
  assert.equal(classifyDelivery({ hopSec: 0.03, hz: new Float32Array(100) }).sung, false);
});

test('names the scale of a melody, major or relative minor', () => {
  const cMajor = [60, 62, 64, 65, 67, 69, 71, 72, 67, 64, 60, 67, 65, 62, 60];
  assert.equal(estimateKey(trackOf(cMajor)).scalePc, 0);
  // The same melody up a tone: D major.
  assert.equal(estimateKey(trackOf(cMajor.map((m) => m + 2))).scalePc, 2);
  // A minor uses C major's notes, so it names the same scale.
  const aMinor = [57, 59, 60, 62, 64, 65, 67, 69, 64, 60, 57, 64, 62, 59, 57];
  assert.equal(estimateKey(trackOf(aMinor)).scalePc, 0);
});

test('a flat note is pulled up to the scale, and a note off the scale to its neighbour', () => {
  const flatA = 440 * Math.pow(2, -30 / 1200);
  near(centsToScale(flatA, 0), 30, 0.01, 'flat A in C major');
  // C sharp isn't in C major: it goes to C or D, one semitone away.
  near(Math.abs(centsToScale(277.18, 0)), 100, 0.5, 'C sharp in C major');
});

test('tuneCurve settles on the correction, scaled by strength, and rests between notes', () => {
  const flatA = 440 * Math.pow(2, -30 / 1200);
  const hz = new Float32Array(100).fill(flatA);
  hz.fill(0, 60);
  const curve = tuneCurve({ hopSec: 0.03, hz }, 0, 0.8);
  near(curve[50], 24, 0.5, 'settled at 80% of 30 cents');
  assert.ok(curve[99] < 1, 'lets go when the note ends');
  assert.ok(curve.every((v) => v !== 0), 'exactly 0 would leave the last correction stuck on in the engine');
});

test('tuneCurve never sends exactly 0, even through a silence or a note already in tune', () => {
  const silent = tuneCurve({ hopSec: 0.03, hz: new Float32Array(50) }, 0, 0.8);
  assert.ok(silent.every((v) => v !== 0), 'a silent stretch');
  const inTune = tuneCurve({ hopSec: 0.03, hz: new Float32Array(50).fill(440) }, 0, 0.8);
  assert.ok(inTune.every((v) => v !== 0), 'a note dead on');
});

test('reads every way the catalog writes a key', () => {
  assert.equal(scaleOfKey('C maj'), 0);
  assert.equal(scaleOfKey('A min'), 0);
  assert.equal(scaleOfKey('F# min'), 9);
  assert.equal(scaleOfKey('Db maj'), 1);
  assert.equal(scaleOfKey('D# min'), 6);
  assert.equal(scaleOfKey('B maj'), 11);
  assert.equal(scaleOfKey('nonsense'), null);
});

test('any beat fits any voice within 2 semitones', () => {
  for (let voice = 0; voice < 12; voice++) {
    for (let beat = 0; beat < 12; beat++) {
      const fit = keyFit(voice, beat);
      assert.ok(Math.abs(fit.semitones) <= 2, `voice ${voice}, beat ${beat}: moved ${fit.semitones}`);
      const moved = ((beat + fit.semitones) % 12 + 12) % 12;
      const distance = ((voice - moved) % 12 + 12) % 12;
      assert.ok([0, 5, 7].includes(distance), `voice ${voice}, beat ${beat}: lands ${distance} away`);
    }
  }
});

test('a beat already in key does not move, and the rate matches the shift', () => {
  assert.deepEqual(keyFit(3, 3), { semitones: 0, rate: 1 });
  near(keyFit(2, 0).rate, Math.pow(2, 2 / 12), 1e-9, 'up a tone');
});

// ─── The engineer ───────────────────────────────────────────────────────────

test('the gate shuts out the room between phrases', () => {
  const take = withRoom(join(new Float32Array(RATE), tone(220, 1), new Float32Array(RATE)));
  const frames = measureFrames(take, RATE);
  const { phrases } = detectPhrases(frames);
  const { gain } = engineerCurves(frames, phrases);
  assert.equal(gain[20], 0, 'silent before');
  assert.equal(gain[270], 0, 'silent after');
  assert.ok(gain[150] > 0, 'open on the voice');
});

test('a quiet line comes up to meet a loud one', () => {
  const take = withRoom(join(tone(220, 1, 0.02), new Float32Array(RATE), tone(220, 1, 0.3), new Float32Array(RATE)));
  const frames = measureFrames(take, RATE);
  const { phrases } = detectPhrases(frames);
  assert.equal(phrases.length, 2);
  const { gain } = engineerCurves(frames, phrases);
  const out = (f: number) => toDb(frames.rms[f] * gain[f]);
  assert.ok(gain[50] > gain[250], 'the quiet line got more gain');
  const before = toDb(frames.rms[250]) - toDb(frames.rms[50]);
  const after = out(250) - out(50);
  assert.ok(after < before / 3, `spread went from ${before} dB to ${after} dB`);
});

test('loud peaks are compressed more than the rest of the phrase', () => {
  const take = withRoom(join(tone(220, 1, 0.05), tone(220, 0.5, 0.4), tone(220, 1, 0.05), new Float32Array(RATE)));
  const frames = measureFrames(take, RATE);
  const { phrases } = detectPhrases(frames);
  assert.equal(phrases.length, 1);
  const { gain } = engineerCurves(frames, phrases);
  assert.ok(gain[125] < gain[60], `peak gain ${gain[125]} vs body gain ${gain[60]}`);
});

test('the de-esser leaves vowels alone and catches an s', () => {
  const take = withRoom(join(tone(220, 1), noise(0.3, 0.2, 3), tone(220, 1), new Float32Array(RATE)));
  const frames = measureFrames(take, RATE);
  const { phrases } = detectPhrases(frames);
  const { deEssDb } = engineerCurves(frames, phrases);
  near(deEssDb[50], 0, 0.01, 'vowel');
  assert.ok(deEssDb[115] < -3, `s got ${deEssDb[115]} dB`);
  assert.ok(deEssDb[115] >= -10, 'never more than the maximum cut');
});

test('normalizing reaches the target and leaves silence alone', () => {
  near(0.5 * normalizeGain(0.5, -6), 0.5012, 0.001, '-6 dB');
  assert.equal(normalizeGain(0), 1);
  assert.equal(peakOf(new Float32Array([0.1, -0.7, 0.3])), Number(new Float32Array([0.7])[0]));
});

test('the safety curve is clean at normal levels and never passes full scale', () => {
  const curve = softClipCurve();
  const shape = (actual: number) => {
    const x = actual * CLIP_PRE_GAIN;
    const i = Math.round(((x + 1) / 2) * (curve.length - 1));
    return curve[i];
  };
  near(shape(0), 0, 1e-6, 'silence');
  near(shape(0.3), 0.3, 0.002, 'quiet passes through');
  near(shape(0.7), 0.7, 0.002, 'normal passes through');
  near(shape(-0.7), -0.7, 0.002, 'both ways');
  assert.ok(shape(1.5) < 0.99 && shape(1.5) > 0.8, `over-loud gives ${shape(1.5)}`);
  for (let i = 1; i < curve.length; i++) assert.ok(curve[i] >= curve[i - 1], 'never folds back');
});

test('the room fades to nothing and starts after a small gap', () => {
  const [left, right] = makeImpulse(RATE, 1.2, 0.5);
  assert.equal(left.length, Math.floor(RATE * 1.2));
  assert.equal(left[10], 0);
  assert.notDeepEqual(left.slice(1000, 1100), right.slice(1000, 1100));
  assert.ok(peakOf(left.subarray(left.length - 2000)) < peakOf(left.subarray(1000, 5000)) / 10);
});

// ─── The file ───────────────────────────────────────────────────────────────

test('writes a valid 16-bit stereo WAV', () => {
  const bytes = encodeWav([new Float32Array([0, 1, -1, 2]), new Float32Array([0.5, -0.5, 0, -2])], 44100);
  assert.equal(bytes.length, 44 + 4 * 2 * 2);
  const text = (from: number, len: number) => String.fromCharCode(...bytes.subarray(from, from + len));
  assert.equal(text(0, 4), 'RIFF');
  assert.equal(text(8, 4), 'WAVE');
  assert.equal(text(36, 4), 'data');
  const view = new DataView(bytes.buffer);
  assert.equal(view.getUint16(22, true), 2, 'channels');
  assert.equal(view.getUint32(24, true), 44100, 'rate');
  assert.equal(view.getUint32(40, true), 16, 'data size');
  const pcm = new Int16Array(bytes.buffer, 44);
  assert.deepEqual(Array.from(pcm), [0, 16383, 32767, -16384, -32768, 0, 32767, -32768]);
});
