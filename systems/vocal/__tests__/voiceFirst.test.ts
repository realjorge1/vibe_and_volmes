import { test } from 'node:test';
import assert from 'node:assert/strict';
import { headphoneState } from '../../../audio/vocal/devices';
import { vocalSoundFor } from '../../../audio/vocal/engineer';
import { djFilter, mixLevels } from '../../../audio/vocal/mixMap';
import { TUNE_LEVELS, tuneCurve } from '../../../audio/vocal/pitch';
import { bedPlan, fitOffset, gridFor, placeVoice, planSynced, planTiming, voiceEntrySec } from '../../../audio/vocal/timing';
import type { Phrase } from '../../../audio/vocal/analysis';
import { DEFAULT_MIX } from '../../../constants/audioConfig';
import { beatDeal, orderBeats } from '../../../systems/music/beatDeals';
import type { Beat, BeatGenre } from '../../../types/audio';

const RATE = 48000;

const phrase = (startSec: number, endSec: number): Phrase => ({
  startSec,
  endSec,
  anchorSec: startSec + 0.04,
  levelDb: -20,
});

function near(actual: number, expected: number, tolerance: number, label: string) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: got ${actual}, wanted ${expected} ±${tolerance}`);
}

// ─── Run it again: the take keeps its feel ──────────────────────────────────

test('a late take slides back onto the grid as one', () => {
  // Sung on the beat at 120 BPM, but everything arrives 180 ms late through headphones and mic.
  const grid = gridFor(0.5);
  const anchors = [2, 4, 6.5, 8, 10.5].map((t) => t + 0.18);
  near(fitOffset(anchors, grid), -0.18, 0.006, 'the delay');
});

test('a take already in time needs no correction', () => {
  near(fitOffset([2, 4, 6, 8], 0.5), 0, 0.006, 'on time');
});

test('a loose singer still gets the delay removed, not their looseness', () => {
  const human = [0.02, -0.03, 0.01, 0.04, -0.02, 0, 0.03, -0.01];
  const anchors = human.map((wobble, i) => 2 + i + wobble + 0.15);
  near(fitOffset(anchors, 0.5), -0.15, 0.03, 'the delay under the wobble');
});

test('between two equally good fits, the smaller correction wins', () => {
  // Dead on the grid. A whole grid line back fits just as well, but isn't what happened.
  assert.ok(Math.abs(fitOffset([1, 2, 3, 4], 0.4)) < 0.01);
});

test('no phrases, no correction', () => {
  assert.equal(fitOffset([], 0.5), 0);
});

test('a synced take keeps its phrasing exactly: the gaps between phrases never change', () => {
  const take = [phrase(5.2, 7), phrase(7.45, 9.1), phrase(10.13, 12)];
  const plan = planSynced(take, { beatSec: 0.5, leadSec: 0.3 });
  assert.equal(plan.locked, false);
  for (let i = 1; i < take.length; i++) {
    const sung = take[i].startSec - take[i - 1].startSec;
    const placed = plan.phrases[i].songStartSec - plan.phrases[i - 1].songStartSec;
    near(placed, sung, 1e-9, `gap ${i}`);
  }
});

test('a synced take counts the mic running before the beat', () => {
  // The mic ran 0.3 s before the beat, and the singer came in dead on 4 s of the song.
  const anchor = 4.3;
  const take: Phrase[] = [{ startSec: anchor - 0.04, endSec: anchor + 1, anchorSec: anchor, levelDb: -20 }];
  const plan = planSynced(take, { beatSec: 0.5, leadSec: 0.3 });
  near(plan.phrases[0].songStartSec + 0.04, 4, 0.006, 'lands on the beat it was sung on');
});

test('a long wait for the mic is counted, not mistaken for the singer being late', () => {
  // Further than the delay fit can reach on its own, so only the lead can explain it.
  const anchor = 4.8;
  const take: Phrase[] = [{ startSec: anchor - 0.04, endSec: anchor + 1, anchorSec: anchor, levelDb: -20 }];
  const plan = planSynced(take, { beatSec: 0.5, leadSec: 0.8 });
  near(plan.phrases[0].songStartSec + 0.04, 4, 0.006, 'lands on the beat it was sung on');
});

test('singing before the beat started cannot place a phrase before the song', () => {
  const plan = planSynced([phrase(0, 1)], { beatSec: 0.5, leadSec: 2 });
  assert.equal(plan.phrases[0].songStartSec, 0);
});

test('a synced song ends on a bar line, with room after the voice', () => {
  const plan = planSynced([phrase(6, 9)], { beatSec: 0.5, leadSec: 0 });
  const bars = plan.songSec / plan.barSec;
  near(bars, Math.round(bars), 1e-9, 'whole bars');
  assert.ok(plan.songSec > 9);
  assert.ok(planSynced([], { beatSec: 0.5, leadSec: 0 }).songSec > 0, 'an empty take still has a length');
});

test('the bed lasts as long as asked, on a bar line, with the same intro the song will have', () => {
  const bed = bedPlan(0.5, 130);
  assert.ok(bed.songSec >= 130);
  near(bed.songSec / bed.barSec, Math.round(bed.songSec / bed.barSec), 1e-9, 'whole bars');
  assert.equal(bed.introSec, planTiming([], { beatSec: 0.5, lock: true }).introSec);
  assert.equal(bed.phrases.length, 0);
});

test('hearing a song starts a bar before the voice', () => {
  const plan = planTiming([phrase(1, 3)], { beatSec: 0.5, lock: true });
  near(voiceEntrySec(plan), plan.phrases[0].songStartSec - plan.barSec, 1e-9, 'one bar early');
  assert.equal(voiceEntrySec(planTiming([], { beatSec: 0.5, lock: true })), 0);
});

test('reusing the voice array clears the last beat out of it', () => {
  const source = new Float32Array(RATE * 4).fill(0.5);
  const a = planTiming([phrase(1, 2)], { beatSec: 0.5, lock: true });
  const reused = placeVoice(source, RATE, a);
  const at = Math.round(a.phrases[0].songStartSec * RATE);
  assert.equal(reused[at + 1000], 0.5);

  const b = planTiming([phrase(3, 3.1)], { beatSec: 0.5, lock: true });
  const again = placeVoice(source, RATE, b, reused);
  assert.equal(again, reused, 'the same array');
  const slice = Math.round(b.phrases[0].songStartSec * RATE);
  // The first slice ran a full second. The new one is a tenth of that, so what's past it must be gone.
  assert.equal(again[slice + RATE / 2], 0, 'nothing left from the last beat');
  assert.equal(again[slice + 1000], 0.5, 'the new slice is there');
});

test('too small an array is not overrun', () => {
  const source = new Float32Array(RATE * 4).fill(0.5);
  const plan = planTiming([phrase(1, 2)], { beatSec: 0.5, lock: true });
  const out = placeVoice(source, RATE, plan, new Float32Array(10));
  assert.equal(out.length, Math.ceil(plan.songSec * RATE));
});

// ─── Tune levels ────────────────────────────────────────────────────────────

test('a harder tune pulls further and settles faster', () => {
  const flatA = 440 * Math.pow(2, -30 / 1200);
  const track = { hopSec: 0.03, hz: new Float32Array(60).fill(flatA) };
  const levels = [TUNE_LEVELS.natural, TUNE_LEVELS.polished, TUNE_LEVELS.hard].map((l) =>
    tuneCurve(track, 0, l.strength, l.retuneSec)
  );
  near(levels[0][59], 15, 0.5, 'natural settles at half');
  near(levels[1][59], 24, 0.5, 'polished at 80%');
  near(levels[2][59], 30, 0.5, 'hard all the way');
  // How much of the way each one gets in the first frame, whatever its target is.
  const firstStep = levels.map((curve) => curve[0] / curve[59]);
  assert.ok(firstStep[2] > firstStep[1] && firstStep[1] > firstStep[0], `first steps: ${firstStep.join(', ')}`);
  assert.ok(firstStep[2] > 0.9, 'hard snaps almost at once');
  assert.ok(firstStep[0] < 0.3, 'natural eases in');
});

// ─── The mix knobs ──────────────────────────────────────────────────────────

test('the default mix is exactly the genre sound, with no saturation on a mastered beat', () => {
  const sound = vocalSoundFor('trap');
  const levels = mixLevels(DEFAULT_MIX, sound);
  near(levels.voice, sound.vocalGain, 1e-9, 'voice');
  near(levels.beat, sound.beatGain, 1e-9, 'beat');
  near(levels.reverbSend, sound.reverbSend, 1e-9, 'room');
  near(levels.echoSend, sound.echoSend, 1e-9, 'echo');
  assert.equal(levels.driveWet, 0);
  assert.equal(levels.driveDry, 1);
  assert.equal(levels.filter.type, 'lowpass');
  assert.ok(levels.filter.hz >= 17000, 'wide open');
});

test('no knobs at all is the sound as designed', () => {
  const sound = vocalSoundFor('pop');
  assert.deepEqual(mixLevels(null, sound), mixLevels(DEFAULT_MIX, sound));
});

test('turning a knob up means more of that sound, within limits', () => {
  const sound = vocalSoundFor('pop');
  const up = mixLevels({ ...DEFAULT_MIX, space: 1, echo: 1, drive: 1 }, sound);
  assert.ok(up.reverbSend > sound.reverbSend && up.reverbSend <= 0.9);
  assert.ok(up.echoSend > sound.echoSend && up.echoSend <= 0.7);
  assert.equal(up.driveWet, 1);
  assert.equal(up.driveDry, 0);
  const off = mixLevels({ ...DEFAULT_MIX, space: 0, echo: 0 }, sound);
  assert.equal(off.reverbSend, 0);
  assert.equal(off.echoSend, 0);
});

test('the room and echo knobs have ceilings, even on the wettest sounds', () => {
  const all = { ...DEFAULT_MIX, space: 1, echo: 1 };
  const room = mixLevels(all, vocalSoundFor('r&b'));
  assert.equal(room.reverbSend, 0.9, 'R&B has the most room, and would pass 1 uncapped');
  const echo = mixLevels(all, vocalSoundFor('trap'));
  assert.equal(echo.echoSend, 0.7, 'trap has the most echo, and would pass 1 uncapped');
});

test('a half-saved old mix still works', () => {
  assert.doesNotThrow(() => mixLevels({ vocalVolume: 0.5 }, vocalSoundFor('pop')));
});

test('the DJ filter closes one way and thins the other', () => {
  assert.equal(djFilter(0).type, 'lowpass');
  near(djFilter(0).hz, 180, 0.01, 'closed');
  near(djFilter(0.5).hz, 18000, 0.01, 'open');
  assert.equal(djFilter(1).type, 'highpass');
  near(djFilter(1).hz, 3000, 0.01, 'thin');
  assert.ok(djFilter(0.55).hz < 40, 'just past the middle, barely touching the sound');
});

test('every genre in the catalog has its own sound', () => {
  const genres: BeatGenre[] = ['trap', 'drill', 'afrobeats', 'r&b', 'pop', 'indie', 'hyperpop'];
  const labels = genres.map((g) => vocalSoundFor(g).label);
  assert.equal(new Set(labels).size, genres.length);
  assert.ok(!labels.includes('Studio'), 'none falls through to the default');
});

// ─── Headphones ─────────────────────────────────────────────────────────────

test('the speaker and earpiece are not headphones', () => {
  const state = headphoneState([{ type: 'Built-in Speaker' }, { type: 'Built-in Earpiece' }, { type: 'Telephony' }]);
  assert.deepEqual(state, { connected: false, bluetooth: false });
  assert.deepEqual(headphoneState(null), { connected: false, bluetooth: false });
  assert.deepEqual(headphoneState([]), { connected: false, bluetooth: false });
});

test('wired headphones are found, whichever field the platform uses', () => {
  assert.deepEqual(headphoneState([{ type: 'Wired Headset' }]), { connected: true, bluetooth: false });
  assert.deepEqual(headphoneState([{ type: 'Wired Headphones' }]), { connected: true, bluetooth: false });
  assert.deepEqual(headphoneState([{ type: 'USB Headset' }]), { connected: true, bluetooth: false });
  assert.deepEqual(headphoneState([{ category: 'Wired Headphones' }]), { connected: true, bluetooth: false });
});

test('Bluetooth counts, and gets the delay warning, unless wired is in too', () => {
  assert.deepEqual(headphoneState([{ type: 'Bluetooth A2DP' }]), { connected: true, bluetooth: true });
  assert.deepEqual(headphoneState([{ type: 'Bluetooth SCO' }]), { connected: true, bluetooth: true });
  assert.deepEqual(headphoneState([{ type: 'Bluetooth A2DP' }, { type: 'Wired Headset' }]), {
    connected: true,
    bluetooth: false,
  });
});

// ─── What a beat costs ──────────────────────────────────────────────────────

const GENRES: BeatGenre[] = ['trap', 'pop', 'indie'];

function makeBeat(genre: BeatGenre, rep: number, i: number): Beat {
  return {
    id: `${genre}-${i}`,
    title: `${genre} ${i}`,
    producer: `Prod. ${i}`,
    genre,
    mood: 'hype',
    bpm: 120,
    musicalKey: 'C maj',
    durationSec: 16,
    quality: 70 + i,
    producerReputation: rep,
    asset: 1,
    flattersGenres: [],
    license: '',
  };
}

/** Pop is the catalog's priciest genre, so it's what would lock a novice out. */
const REPS: Record<string, number[]> = {
  trap: [62, 66, 70, 70, 78, 79],
  pop: [74, 75, 81, 82, 88, 88],
  indie: [50, 51, 55, 56, 61, 62],
};
const CATALOG: Beat[] = GENRES.flatMap((g) => REPS[g].map((rep, i) => makeBeat(g, rep, i)));

test('a broke novice can use any genre: every genre has free beats', () => {
  for (const genre of GENRES) {
    const free = CATALOG.filter((b) => b.genre === genre).filter((b) => {
      const deal = beatDeal(b, CATALOG, 'novice');
      return deal.cost === 0 && !deal.locked;
    });
    assert.equal(free.length, 2, `${genre} has ${free.length} free beats`);
  }
});

test('a better producer costs more within a genre', () => {
  for (const genre of GENRES) {
    const costs = CATALOG.filter((b) => b.genre === genre).map((b) => beatDeal(b, CATALOG, 'legend').cost);
    for (let i = 1; i < costs.length; i++) assert.ok(costs[i] >= costs[i - 1], `${genre}: ${costs.join(', ')}`);
    assert.ok(costs[5] > costs[2] && costs[2] > costs[0]);
  }
});

test('the top producers will not work with an unknown, and say why', () => {
  const best = CATALOG.filter((b) => b.genre === 'pop')[5];
  const novice = beatDeal(best, CATALOG, 'novice');
  assert.equal(novice.tier, 'exclusive');
  assert.equal(novice.locked, true);
  assert.ok(novice.lockReason?.includes(best.producer));
  assert.equal(beatDeal(best, CATALOG, 'amateur').locked, true);
  const ok = beatDeal(best, CATALOG, 'emerging');
  assert.equal(ok.locked, false);
  assert.equal(ok.lockReason, null);
});

test('a lease is open to anyone with the money', () => {
  const mid = CATALOG.filter((b) => b.genre === 'pop')[2];
  const deal = beatDeal(mid, CATALOG, 'novice');
  assert.equal(deal.tier, 'lease');
  assert.equal(deal.locked, false);
  assert.ok(deal.cost >= 500 && deal.cost <= 2000, `$${deal.cost}`);
});

test('a genre with only a couple of beats is simply free', () => {
  const few = [makeBeat('drill', 90, 0), makeBeat('drill', 95, 1)];
  for (const b of few) assert.equal(beatDeal(b, few, 'novice').cost, 0);
});

test('the swipe order deals out every genre in turn, your own lane first', () => {
  const ordered = orderBeats(CATALOG, (b) => b.genre === 'indie');
  assert.equal(ordered.length, CATALOG.length);
  assert.equal(new Set(ordered.map((b) => b.id)).size, CATALOG.length, 'no beat twice');
  assert.equal(ordered[0].genre, 'indie');
  assert.equal(new Set(ordered.slice(0, 3).map((b) => b.genre)).size, 3, 'the first three swipes are three genres');
});

test('within a genre, the free beats come up first', () => {
  const ordered = orderBeats(CATALOG, () => false);
  const pop = ordered.filter((b) => b.genre === 'pop');
  assert.ok(beatDeal(pop[0], CATALOG, 'novice').cost === 0);
  assert.ok(beatDeal(pop[1], CATALOG, 'novice').cost === 0);
});

test('one genre on its own still lists every beat', () => {
  const pop = CATALOG.filter((b) => b.genre === 'pop');
  assert.equal(orderBeats(pop, () => false).length, 6);
  assert.deepEqual(orderBeats([], () => false), []);
});
