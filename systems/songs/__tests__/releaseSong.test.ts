import { resetFakeDb } from '../../__testing__/nativeMocks';
import type { Player } from '../../../types/player';
import type { Beat } from '../../../types/audio';
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSong } from '../../../audio/scoring/scoreEngine';
import { DEFAULT_MIX, METERING_INTERVAL_MS, VERDICTS } from '../../../constants/audioConfig';
import { normalizePeaks } from '../../../audio/waveform/waveform';
import { ENERGY_COST } from '../../../constants/liveConfig';
import { BEAT_CATALOG } from '../../../data/beats/beatCatalog';
import { dealFor } from '../../../data/beats/beatPrice';
import { releaseDraft, songEnergyCost } from '../releaseSong';
import { qualityLift } from '../../music/releaseCurve';
import { createTrack, simulateRelease } from '../../music/musicEngine';
import { initializeFirstWeek } from '../../weekEngine';
import { resolveClipSound } from '../../../components/visuals/useClipSound';
import { useAudioStore } from '../../../store/audioStore';
import { useGameStore } from '../../../store/gameStore';
import { useMusicStore } from '../../../store/musicStore';
import { usePlayerStore } from '../../../store/playerStore';
import type { VocalRecording } from '../../../types/audio';

const GOOD_TAKE: VocalRecording = {
  id: 'good',
  uri: 'good.m4a',
  durationSec: 90,
  createdAt: 0,
  peaks: Array.from({ length: 80 }, (_, i) => 0.55 + 0.1 * Math.sin(i / 2)),
  meteringAvg: -14,
};
const MUMBLE: VocalRecording = {
  id: 'mumble',
  uri: 'mumble.m4a',
  durationSec: 4,
  createdAt: 0,
  peaks: Array.from({ length: 80 }, (_, i) => (i % 9 === 0 ? 0.9 : 0.01)),
  meteringAvg: -55,
};

function fresh(fans = 5_000, energy = 100): void {
  resetFakeDb();
  useGameStore.getState().reset();
  useAudioStore.getState().reset();
  usePlayerStore.getState().createPlayer({
    artistName: 'Nova',
    realName: 'Sam Ade',
    gender: 'female',
    genre: 'pop' as never,
    city: 'lagos',
    archetype: 'street-hustler' as never,
    startAge: 21,
  });
  usePlayerStore.getState().setStatDirect('fans', fans);
  useGameStore.getState().startGame();
  initializeFirstWeek();
  usePlayerStore.getState().setStatDirect('energy', energy);
}

function draftWith(take: VocalRecording | null) {
  const audio = useAudioStore.getState();
  audio.startDraft(true);
  const free = BEAT_CATALOG.find((b) => dealFor(b).cost === 0) ?? BEAT_CATALOG[0];
  audio.patchDraft({ recording: take, beatId: free.id, title: 'Test' });
  return useAudioStore.getState().draft!;
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

test('a song you sang costs less energy than a quick drop', () => {
  assert.ok(ENERGY_COST.song < ENERGY_COST.quickDrop);
  assert.equal(songEnergyCost({ recording: GOOD_TAKE }), ENERGY_COST.song);
  assert.equal(songEnergyCost({ recording: null }), ENERGY_COST.songNoTake);
});

test('releasing takes energy, and keeps your take if you are short', () => {
  fresh(5_000, ENERGY_COST.song - 1);
  const draft = draftWith(GOOD_TAKE);
  assert.equal(releaseDraft(draft), null);
  assert.ok(useAudioStore.getState().draft, 'the song is still there to finish later');
  assert.equal(useMusicStore.getState().discography.length, 0);

  usePlayerStore.getState().setStatDirect('energy', ENERGY_COST.song);
  const out = releaseDraft(useAudioStore.getState().draft!);
  assert.ok(out);
  assert.equal(usePlayerStore.getState().player!.stats.energy, 0);
  assert.equal(useAudioStore.getState().draft, null);
  assert.equal(useAudioStore.getState().producedSongs[0].id, out.song.id);
  assert.equal(out.song.recordingUri, GOOD_TAKE.uri);
});

test('quality decides how far a song travels', () => {
  assert.equal(qualityLift(55), 1);
  assert.ok(Math.abs(qualityLift(70) - 2) < 0.001, 'fifteen points doubles it');
  assert.ok(qualityLift(40) < 0.51);
  assert.equal(qualityLift(1), 0.5);
  assert.equal(qualityLift(100), 4);
});

test('a real song clearly beats a one-tap drop at every size', () => {
  for (const fans of [100, 5_000, 100_000, 2_000_000]) {
    fresh(fans);
    const player = usePlayerStore.getState().player!;
    const beat = BEAT_CATALOG.find((b) => b.flattersGenres.includes('pop' as never)) ?? BEAT_CATALOG[0];
    const quick: number[] = [];
    const real: number[] = [];
    for (let i = 0; i < 80; i++) {
      quick.push(simulateRelease(player, createTrack(player, 5)).streamCount);
      const score = evaluateSong({
        player,
        beat,
        lyrics: { theme: 'love', source: 'written', wordCount: 150, sections: [] },
        recording: GOOD_TAKE,
        mix: DEFAULT_MIX,
      });
      const track = { ...createTrack(player, 5), quality: score.overall, replayValue: score.replayability, originality: score.authenticity };
      real.push(simulateRelease(player, track).streamCount);
    }
    assert.ok(median(real) > median(quick) * 1.6, `${fans} fans: real ${median(real)} vs quick ${median(quick)}`);
  }
});

test('a real voice can only help: never a low mark, never a harsh word', () => {
  fresh(100);
  const usePlayer = usePlayerStore.getState();
  // The worst case: a weak artist and the quietest, shortest take there is.
  usePlayer.updateStats([
    { stat: 'vocalSkill', delta: -35 },
    { stat: 'charisma', delta: -40 },
    { stat: 'discipline', delta: -45 },
  ]);
  const player = usePlayerStore.getState().player!;
  const harsh = VERDICTS.filter((v) => v.min < 45).map((v) => v.label);
  let withTake = 0;
  let without = 0;
  for (let i = 0; i < 300; i++) {
    const take = evaluateSong({ player, beat: null, lyrics: null, recording: MUMBLE, mix: DEFAULT_MIX });
    const none = evaluateSong({ player, beat: null, lyrics: null, recording: null, mix: DEFAULT_MIX });
    assert.ok(take.breakdown.performance >= 55, `performance ${take.breakdown.performance}`);
    assert.ok(!harsh.includes(take.verdict), `verdict "${take.verdict}"`);
    withTake += take.overall;
    without += none.overall;
  }
  assert.ok(withTake > without, 'on average a take raises the song');
});

test('your voice stays under Released Songs: clips carry only the beat', () => {
  fresh(5_000);
  const out = releaseDraft(draftWith(GOOD_TAKE))!;
  const sound = resolveClipSound({ kind: 'own', trackId: out.song.trackId, rate: 1 } as never, 'seed', 'me');
  assert.equal(sound.vocal, null);
  assert.equal(sound.mine, true);
});

// ── The take itself has to matter ─────────────────────────────────────────────

/** The envelope rate the booth records at, which is what the engine reads. */
const TAKE_HZ = 1000 / METERING_INTERVAL_MS;

/** A take of `sec` seconds: phrases on the beat grid of `bpm`. */
function sungTake(sec: number, bpm: number, offsetSec = 0): VocalRecording {
  const n = Math.round(sec * TAKE_HZ);
  const timing = new Array<number>(n).fill(0.02);
  const beatSec = 60 / bpm;
  for (let t = offsetSec; t < sec; t += beatSec * 2) {
    const at = Math.round(t * TAKE_HZ);
    if (at >= n) break;
    timing[at] = 0.85;
    if (at + 1 < n) timing[at + 1] = 0.5;
    if (at + 2 < n) timing[at + 2] = 0.25;
  }
  return {
    id: `sung-${bpm}-${offsetSec}`,
    uri: 'sung.m4a',
    durationSec: sec,
    createdAt: 0,
    peaks: normalizePeaks(timing),
    timing,
    timingHz: TAKE_HZ,
    meteringAvg: -14,
  };
}

/** The same length and loudness, held on one sound. */
function heldTake(sec: number): VocalRecording {
  const n = Math.round(sec * TAKE_HZ);
  const timing = new Array<number>(n).fill(0.62);
  return {
    id: 'held',
    uri: 'held.m4a',
    durationSec: sec,
    createdAt: 0,
    peaks: normalizePeaks(timing),
    timing,
    timingHz: TAKE_HZ,
    meteringAvg: -14,
  };
}

/** Mean performance pillar over enough runs to see past the jitter. */
function meanPerformance(player: Player, rec: VocalRecording, beat: Beat | null): number {
  let total = 0;
  const runs = 400;
  for (let i = 0; i < runs; i++) {
    total += evaluateSong({ player, beat, lyrics: null, recording: rec, mix: DEFAULT_MIX }).breakdown.performance;
  }
  return total / runs;
}

test('a performance beats holding one note at the same length and volume', () => {
  // The regression: the engine read a take through loudness, duration and
  // envelope variance, so a steady hum at a good level scored exactly like a
  // verse. Nothing about the recording distinguished singing from a drone.
  fresh(5_000);
  const player = usePlayerStore.getState().player!;
  const beat = BEAT_CATALOG[0];
  const sung = meanPerformance(player, sungTake(50, beat.bpm), beat);
  const held = meanPerformance(player, heldTake(50), beat);
  assert.ok(sung > held, `a performance (${sung.toFixed(1)}) should beat a hum (${held.toFixed(1)})`);
});

test('a take on the beat beats the same take off it', () => {
  // Every beat publishes a real bpm and the booth records the lead-in and
  // playback rate; none of it was ever compared against the take.
  fresh(5_000);
  const player = usePlayerStore.getState().player!;
  const beat = BEAT_CATALOG[0];
  const onGrid = meanPerformance(player, sungTake(50, beat.bpm), beat);
  const offGrid = meanPerformance(player, sungTake(50, beat.bpm, 30 / beat.bpm / 2), beat);
  assert.ok(
    onGrid > offGrid,
    `on the beat (${onGrid.toFixed(1)}) should beat off it (${offGrid.toFixed(1)})`
  );
});

test('and none of that can make a real voice score badly', () => {
  // The house rule still holds over the new readings: the worst possible
  // take — off-beat, droning, quiet — still never drops below the floor.
  fresh(100);
  usePlayerStore.getState().updateStats([
    { stat: 'vocalSkill', delta: -35 },
    { stat: 'charisma', delta: -40 },
    { stat: 'discipline', delta: -45 },
  ]);
  const player = usePlayerStore.getState().player!;
  const beat = BEAT_CATALOG[0];
  for (const rec of [heldTake(4), sungTake(5, beat.bpm, 30 / beat.bpm / 2), MUMBLE]) {
    for (let i = 0; i < 100; i++) {
      const score = evaluateSong({ player, beat, lyrics: null, recording: rec, mix: DEFAULT_MIX });
      assert.ok(score.breakdown.performance >= 55, `${rec.id}: performance ${score.breakdown.performance}`);
    }
  }
});
