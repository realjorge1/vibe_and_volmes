import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { deleteRecording, isUsableTake, persistRecording } from '../audio/recording/recorder';
import { loadAudioApi } from '../audio/vocal/engine';
import { toDb } from '../audio/vocal/analysis';
import { MIC_REFUSED, TakeRecorder } from '../audio/vocal/takeRecorder';
import { normalizePeaks } from '../audio/waveform/waveform';
import type { VocalRecording } from '../types/audio';

const KEEP_AWAKE_TAG = 'recording-take';
const TICK_MS = 100;
/** The waveform redraws at this rate. The level meter keeps up with the mic. */
const WAVE_EVERY_TICKS = 3;

export interface UseTakeRecorder {
  recording: boolean;
  saving: boolean;
  elapsedSec: number;
  /** The mic's level right now, 0..1. */
  level: number;
  peaks: number[];
  error: string | null;
  /** Ask for the mic ahead of time, so the prompt never lands in the middle of a count-in. */
  askForMic: () => Promise<boolean>;
  /** Rolls the mic. Returns the wall-clock moment it started, or null if it didn't. */
  start: () => Promise<number | null>;
  stop: () => Promise<void>;
  clearError: () => void;
}

/**
 * One take on the mic: the hard time limit, the live level, keeping the screen
 * on, saving what was sung if the app gets interrupted, and moving the finished
 * file somewhere safe. A 100-second take outlasts most screen timeouts.
 */
export function useTakeRecorder(opts: {
  maxSec: number;
  onFinished: (take: VocalRecording) => void;
}): UseTakeRecorder {
  const { maxSec } = opts;
  const onFinished = useRef(opts.onFinished);
  useEffect(() => {
    onFinished.current = opts.onFinished;
  });

  const [recording, setRecording] = useState(false);
  const [saving, setSaving] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [level, setLevel] = useState(0);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const recorder = useRef<TakeRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const levels = useRef<number[]>([]);
  const startedAt = useRef(0);
  const live = useRef(false);

  const clearTimer = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const finish = useCallback(async () => {
    if (!live.current) return;
    live.current = false;
    clearTimer();
    deactivateKeepAwake(KEEP_AWAKE_TAG);
    setRecording(false);
    setLevel(0);
    setSaving(true);
    try {
      const result = recorder.current?.stop();
      recorder.current = null;
      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }
      const uri = result.path.startsWith('file://') ? result.path : `file://${result.path}`;
      const durationSec = result.durationSec > 0 ? result.durationSec : (Date.now() - startedAt.current) / 1000;
      if (!isUsableTake(durationSec)) {
        deleteRecording(uri);
        setError('That was too short to keep. Try another take.');
        return;
      }
      const id = `take-${Date.now()}`;
      const saved = persistRecording(uri, id);
      deleteRecording(uri);
      if (!saved) {
        setError('The take could not be saved. Check your storage and try again.');
        return;
      }
      const heard = levels.current;
      const meteringAvg = heard.length > 0 ? heard.reduce((sum, v) => sum + toDb(v), 0) / heard.length : -45;
      onFinished.current({
        id: saved.id,
        uri: saved.uri,
        durationSec: Math.round(durationSec),
        createdAt: Date.now(),
        peaks: normalizePeaks(heard),
        // Keep the envelope at its real rate too: see VocalRecording.timing.
        timing: heard.map((v) => Math.round(v * 1000) / 1000),
        timingHz: 1000 / TICK_MS,
        meteringAvg,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The take could not be saved.');
    } finally {
      setSaving(false);
    }
  }, [clearTimer]);

  const askForMic = useCallback(async (): Promise<boolean> => {
    const api = loadAudioApi();
    if (!api) {
      setError('This build has no audio engine.');
      return false;
    }
    const permission = await api.AudioManager.requestRecordingPermissions();
    if (permission === 'Granted') return true;
    setError(MIC_REFUSED);
    return false;
  }, []);

  const start = useCallback(async (): Promise<number | null> => {
    if (live.current) return null;
    setError(null);
    const api = loadAudioApi();
    if (!api) {
      setError('This build has no audio engine.');
      return null;
    }
    const mic = new TakeRecorder(api);
    levels.current = [];
    setPeaks([]);
    setElapsedSec(0);
    let problem: string | null;
    try {
      problem = await mic.start(
        (peak) => {
          levels.current.push(peak);
          setLevel(peak);
        },
        (message) => setError(message)
      );
    } catch (e) {
      problem = e instanceof Error ? e.message : 'The microphone would not start.';
    }
    if (problem) {
      setError(problem);
      return null;
    }
    recorder.current = mic;
    live.current = true;
    const began = Date.now();
    startedAt.current = began;
    setRecording(true);
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG);

    let ticks = 0;
    timer.current = setInterval(() => {
      const sec = (Date.now() - began) / 1000;
      setElapsedSec(sec);
      ticks += 1;
      if (ticks % WAVE_EVERY_TICKS === 0) setPeaks(normalizePeaks(levels.current));
      if (sec >= maxSec) void finish();
    }, TICK_MS);
    return began;
  }, [finish, maxSec]);

  // A call or the app going to the background: keep what was sung so far.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void finish();
    });
    return () => sub.remove();
  }, [finish]);

  useEffect(() => {
    return () => {
      clearTimer();
      if (live.current) {
        live.current = false;
        recorder.current?.cancel();
      }
      deactivateKeepAwake(KEEP_AWAKE_TAG);
    };
  }, [clearTimer]);

  return {
    recording,
    saving,
    elapsedSec,
    level,
    peaks,
    error,
    askForMic,
    start,
    stop: finish,
    clearError: () => setError(null),
  };
}
