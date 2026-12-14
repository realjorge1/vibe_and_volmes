import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beatTightness, envelopeOf, phrasing, takeShape } from '../rhythm';
import { METERING_INTERVAL_MS, WAVEFORM_BUCKETS } from '../../../constants/audioConfig';

/**
 * The headline feature of this game is that the artist's real voice goes into
 * the record. Before this, the engine read a take through its average
 * loudness, its length and the variance of its envelope — none of which can
 * tell a performance from somebody holding one note at a good level, and none
 * of which ever compared the take against the beat's published tempo.
 *
 * These tests pin the two things that are now measured, and the refusals:
 * where the data cannot support a judgement, there must not be one.
 */

/** The rate the recorder actually samples the envelope at. */
const HZ = 1000 / METERING_INTERVAL_MS;

const samples = (sec: number) => Math.round(sec * HZ);

/** A flat wall of sound: loud, steady, no phrases. The old scorer's blind spot. */
function hum(sec = 60, level = 0.6): number[] {
  return new Array(samples(sec)).fill(level);
}

/**
 * A take with phrases, each starting on the beat grid: a sharp attack then a
 * decay, one phrase every two beats, `offsetSec` late.
 */
function performance(sec: number, bpm: number, offsetSec = 0): number[] {
  const env = new Array<number>(samples(sec)).fill(0.02);
  const beatSec = 60 / bpm;
  for (let t = offsetSec; t < sec; t += beatSec * 2) {
    const at = Math.round(t * HZ);
    if (at >= env.length) break;
    env[at] = 0.85;
    if (at + 1 < env.length) env[at + 1] = 0.5;
    if (at + 2 < env.length) env[at + 2] = 0.25;
  }
  return env;
}

test('takeShape: a performance has phrases, a held note has only its start', () => {
  assert.equal(takeShape(hum()).onsets.length, 1, 'a held note is one sound starting');
  assert.ok(takeShape(performance(60, 120)).onsets.length > 20, 'a performance is many');
  // A hum is fully voiced but doesn't move; a performance moves.
  assert.ok(takeShape(hum()).dynamics < 0.05);
  assert.ok(takeShape(performance(60, 120)).dynamics > 0.3);
});

test('phrasing: a performance beats a hum of the same loudness and length', () => {
  const sung = phrasing(performance(60, 120), HZ);
  const held = phrasing(hum(60), HZ);
  assert.ok(
    sung > held + 25,
    `a performance (${sung}) should clearly beat a held note (${held})`
  );
});

test('phrasing: silence is worth nothing, and a stutter is not a performance', () => {
  assert.equal(phrasing(new Array(samples(60)).fill(0), HZ), 0);
  // Every other sample an onset: noise, not phrasing.
  const stutter = Array.from({ length: samples(60) }, (_, i) => (i % 2 === 0 ? 0.9 : 0.05));
  assert.ok(
    phrasing(stutter, HZ) < phrasing(performance(60, 120), HZ),
    'a machine-gun envelope is not better phrased than a performance'
  );
});

test('beatTightness: on the grid scores high, off the grid scores lower', () => {
  const bpm = 100;
  const tight = beatTightness(performance(60, bpm), HZ, { bpm });
  // Shift every phrase to land squarely between the half-beats.
  const loose = beatTightness(performance(60, bpm, 30 / bpm / 2), HZ, { bpm });
  assert.ok(tight !== null && loose !== null, 'both are judgeable');
  assert.ok((tight as number) > 70, `on the grid should be tight, got ${tight}`);
  assert.ok(
    (tight as number) > (loose as number) + 20,
    `on the grid (${tight}) should clearly beat off it (${loose})`
  );
});

test('beatTightness: the beat\'s real tempo is what it is judged against', () => {
  // The same take read against the tempo it was sung to, and against one it
  // was not. The published bpm has to matter — that is the whole point.
  const take = performance(60, 100);
  const right = beatTightness(take, HZ, { bpm: 100 });
  const wrong = beatTightness(take, HZ, { bpm: 83 });
  assert.ok(right !== null && wrong !== null);
  assert.ok((right as number) > (wrong as number), `right tempo ${right} vs wrong ${wrong}`);
});

test('beatTightness: the lead-in is taken off before the grid is read', () => {
  // The booth records how long the mic ran before the beat came in. Without
  // subtracting it, a take sung perfectly over a beat can read as off-grid.
  const bpm = 100;
  const lead = 1.3;
  const take = performance(60, bpm, lead);
  const withLead = beatTightness(take, HZ, { bpm, leadSec: lead });
  const ignored = beatTightness(take, HZ, { bpm });
  assert.ok(withLead !== null && ignored !== null);
  assert.ok(
    (withLead as number) > (ignored as number),
    `accounting for the lead-in (${withLead}) should beat ignoring it (${ignored})`
  );
});

test('beatTightness: the playback rate moves the grid with it', () => {
  // A beat played at 1.5x is a faster beat; the take has to be judged against
  // what was actually heard, not the catalogue number.
  const heard = 150;
  const take = performance(60, heard);
  const atRate = beatTightness(take, HZ, { bpm: 100, beatRate: 1.5 });
  const atCatalogue = beatTightness(take, HZ, { bpm: 100 });
  assert.ok(atRate !== null && atCatalogue !== null);
  assert.ok(
    (atRate as number) > (atCatalogue as number),
    `the rate-adjusted grid (${atRate}) should fit better than the raw one (${atCatalogue})`
  );
});

test('beatTightness: no opinion when there is nothing to judge', () => {
  const take = performance(60, 100);
  assert.equal(beatTightness(take, HZ, null), null, 'no beat');
  assert.equal(beatTightness(take, HZ, { bpm: 0 }), null, 'no tempo');
  assert.equal(beatTightness(hum(), HZ, { bpm: 100 }), null, 'no phrases to place');
  assert.equal(beatTightness([], HZ, { bpm: 100 }), null, 'nothing recorded');
  // And the case that forced all this: the renderer's bucket count over a
  // long take is coarser than a beat, so it must refuse rather than guess.
  const coarseHz = WAVEFORM_BUCKETS / 60;
  assert.equal(beatTightness(take, coarseHz, { bpm: 100 }), null, 'too coarse to judge');
});

test('envelopeOf prefers the recorded rate and falls back honestly', () => {
  const real = envelopeOf({
    peaks: new Array(WAVEFORM_BUCKETS).fill(0.5),
    timing: performance(60, 100),
    timingHz: HZ,
    durationSec: 60,
  });
  assert.equal(real.real, true);
  assert.equal(real.hz, HZ);

  // A take from before `timing` was persisted: the coarse curve, at its own
  // honest rate, which beatTightness will then decline to judge.
  const old = envelopeOf({ peaks: new Array(WAVEFORM_BUCKETS).fill(0.5), durationSec: 60 });
  assert.equal(old.real, false);
  assert.ok(Math.abs(old.hz - WAVEFORM_BUCKETS / 60) < 1e-9);
  assert.equal(beatTightness(old.values, old.hz, { bpm: 100 }), null);
});
