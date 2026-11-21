import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { SimplePlayer } from '../audio/playback/audioPlayer';
import {
  clearCrashedStage,
  DEFAULT_TOGGLES,
  LAB_BEAT_IDS,
  LabRecorder,
  lastCrashedStage,
  loadAudioApi,
  MAX_TAKE_SEC,
  reportAsText,
  SoundLab,
  type LabToggles,
} from '../audio/vocal/soundLab';
import { Chip } from '../components/audio/Chip';
import { PulseRing } from '../components/audio/PulseRing';
import { Button } from '../components/ui/Button';
import { RuleLabel } from '../components/ui/RuleLabel';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { Text } from '../components/ui/Typography';
import { getBeat } from '../data/beats/beatCatalog';
import { isEnabled } from '../constants/featureFlags';
import { COLORS, SPACING } from '../constants/theme';

/**
 * Sound Lab: the go/no-go test for voice-first recording. Only reachable when
 * the `soundLab` flag is on, and it never touches the player's save. Sing or
 * talk for up to 100 seconds, then hear it on three beats and render it.
 */

const COUNT_IN = 4;
const TEMPOS = [80, 100, 120];
const RING_SIZE = 148;
const KEEP_AWAKE_TAG = 'sound-lab-take';

type Phase = 'idle' | 'countin' | 'recording' | 'preparing' | 'ready' | 'rendering';

const TOGGLE_LABELS: { key: keyof LabToggles; label: string }[] = [
  { key: 'lock', label: 'Phrase lock' },
  { key: 'engineer', label: 'Engineer' },
  { key: 'tune', label: 'Tune' },
  { key: 'keyMatch', label: 'Key match' },
];

function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The route exists in every build, so the flag has to be checked here too. */
export default function SoundLabRoute() {
  if (!isEnabled('soundLab')) return <Redirect href="/" />;
  return <SoundLabScreen />;
}

function SoundLabScreen() {
  const api = useMemo(() => loadAudioApi(), []);
  // The ref is only for letting go on the way out. The screen reads the state.
  const labRef = useRef<SoundLab | null>(null);
  const [lab, setLab] = useState<SoundLab | null>(null);
  const recorderRef = useRef<LabRecorder | null>(null);
  const filePlayerRef = useRef<SimplePlayer | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [phase, setPhase] = useState<Phase>('idle');
  const [tempo, setTempo] = useState(100);
  const [count, setCount] = useState(COUNT_IN);
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [crashed, setCrashed] = useState<string | null>(() => lastCrashedStage());
  const [beatId, setBeatId] = useState<string>(LAB_BEAT_IDS[0]);
  const [toggles, setToggles] = useState<LabToggles>(DEFAULT_TOGGLES);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [lastSwap, setLastSwap] = useState<number | null>(null);
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [filePlaying, setFilePlaying] = useState(false);
  const [, refreshReport] = useState(0);

  const clearTick = useCallback(() => {
    if (tickRef.current) clearInterval(tickRef.current);
    tickRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      clearTick();
      recorderRef.current?.cancel();
      labRef.current?.dispose();
      filePlayerRef.current?.release();
      deactivateKeepAwake(KEEP_AWAKE_TAG);
    };
  }, [clearTick]);

  // The playhead, only while something is playing.
  useEffect(() => {
    if (!playing || !lab) return;
    const timer = setInterval(() => {
      const at = lab.positionSec();
      setPosition(at);
      if (lab.songSec() > 0 && at >= lab.songSec()) {
        lab.stop();
        setPlaying(false);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [playing, lab]);

  const finishTake = useCallback(async () => {
    clearTick();
    deactivateKeepAwake(KEEP_AWAKE_TAG);
    const result = recorderRef.current?.stop();
    if (!result || 'error' in result) {
      setError(result && 'error' in result ? result.error : 'Nothing was recording.');
      setPhase('idle');
      return;
    }
    if (!api) return;
    setPhase('preparing');
    labRef.current?.dispose();
    labRef.current = null;
    try {
      const next = new SoundLab();
      labRef.current = next;
      setLab(next);
      await next.prepare(result.path, setStage);
      if (next.phraseCount === 0) {
        setError('No voice heard on that take. Try again closer to the mic.');
        setPhase('idle');
        return;
      }
      setPhase('ready');
    } catch (e) {
      setError(`Stopped during "${lastCrashedStage() ?? 'preparing'}": ${e instanceof Error ? e.message : String(e)}`);
      setPhase('idle');
    }
  }, [api, clearTick]);

  const beginTake = useCallback(async () => {
    if (!api) return;
    const recorder = new LabRecorder(api);
    recorderRef.current = recorder;
    const problem = await recorder.start((peak) => setLevel(peak));
    if (problem) {
      setError(problem);
      setPhase('idle');
      return;
    }
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    setPhase('recording');
    const startedAt = Date.now();
    tickRef.current = setInterval(() => {
      const sec = (Date.now() - startedAt) / 1000;
      setElapsed(sec);
      if (sec >= MAX_TAKE_SEC) void finishTake();
    }, 100);
  }, [api, finishTake]);

  const startCountIn = useCallback(() => {
    setError(null);
    setFileUri(null);
    setElapsed(0);
    setLevel(0);
    labRef.current?.dispose();
    labRef.current = null;
    setLab(null);
    setPlaying(false);
    setPosition(0);
    setPhase('countin');
    setCount(COUNT_IN);
    let left = COUNT_IN;
    tickRef.current = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearTick();
        void beginTake();
        return;
      }
      setCount(left);
    }, 60000 / tempo);
  }, [beginTake, clearTick, tempo]);

  const togglePlay = async () => {
    if (!lab) return;
    filePlayerRef.current?.pause();
    setFilePlaying(false);
    if (playing) {
      lab.stop();
      setPlaying(false);
      return;
    }
    try {
      await lab.play(beatId, toggles);
      setPlaying(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  /** A new beat or setting: if it's playing, swap it in on the spot and time that. */
  const apply = async (nextBeat: string, nextToggles: LabToggles) => {
    setBeatId(nextBeat);
    setToggles(nextToggles);
    setFileUri(null);
    if (lab && playing) {
      try {
        setLastSwap(await lab.change(nextBeat, nextToggles));
        refreshReport((n) => n + 1);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    }
  };

  const render = async () => {
    if (!lab) return;
    setPlaying(false);
    setPhase('rendering');
    setError(null);
    try {
      setFileUri(await lab.render(beatId, toggles, setStage));
    } catch (e) {
      setError(`Render failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    setPhase('ready');
  };

  const playFile = () => {
    if (!fileUri) return;
    if (filePlaying) {
      filePlayerRef.current?.pause();
      setFilePlaying(false);
      return;
    }
    lab?.stop();
    setPlaying(false);
    const player = filePlayerRef.current ?? new SimplePlayer();
    filePlayerRef.current = player;
    player.load({ uri: fileUri });
    player.setStatusListener((s) => {
      if (s.didJustFinish) setFilePlaying(false);
    });
    player.play();
    setFilePlaying(true);
  };

  const shareFile = async () => {
    if (!fileUri) return;
    try {
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(fileUri);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const report = lab?.report() ?? [];
  const shareReport = () => {
    void Share.share({ message: reportAsText(report) });
  };

  if (!api) {
    return (
      <Screen>
        <ScreenHeader eyebrow="TEST BUILD ONLY" title="Sound Lab" />
        <Text variant="body" muted>
          This build has no audio engine. It needs a native build that includes react-native-audio-api.
        </Text>
      </Screen>
    );
  }

  const busy = phase === 'preparing' || phase === 'rendering';
  const live = phase === 'countin' || phase === 'recording';
  const levelWidth = `${Math.min(100, Math.round(level * 100))}%` as const;

  return (
    <Screen scroll>
      <ScreenHeader eyebrow="TEST BUILD ONLY" title="Sound Lab" subtitle="Voice first, then the beat" />

      {crashed ? (
        <View style={styles.notice}>
          <Text variant="caption" color={COLORS.warning}>
            The last run crashed during: {crashed}
          </Text>
          <Button
            label="Dismiss"
            variant="outline"
            onPress={() => {
              clearCrashedStage();
              setCrashed(null);
            }}
          />
        </View>
      ) : null}

      <RuleLabel>1 · RECORD</RuleLabel>
      <View style={styles.booth}>
        <PulseRing size={RING_SIZE} bpm={tempo} pulsing={live}>
          <Text variant="display" center>
            {phase === 'countin' ? count : clock(elapsed)}
          </Text>
          {phase === 'recording' ? (
            <Text variant="label" center color={COLORS.primary}>
              RECORDING
            </Text>
          ) : null}
        </PulseRing>
        {phase === 'recording' ? (
          <View style={styles.levelTrack}>
            <View
              style={[
                styles.levelFill,
                { width: levelWidth, backgroundColor: level > 0.95 ? COLORS.negative : COLORS.accent },
              ]}
            />
          </View>
        ) : null}
        <Text variant="caption" muted center>
          {phase === 'recording'
            ? `Keep time with the ring. Up to ${MAX_TAKE_SEC} seconds.`
            : 'No beat plays while you record. Sing or rap in time with the ring.'}
        </Text>
      </View>
      {live ? null : (
        <View style={styles.chips}>
          {TEMPOS.map((t) => (
            <Chip key={t} label={`${t} BPM`} on={tempo === t} onPress={() => setTempo(t)} />
          ))}
        </View>
      )}
      <Button
        label={phase === 'recording' ? 'Stop' : phase === 'countin' ? 'Get ready' : lab ? 'Record again' : 'Record'}
        icon={phase === 'recording' ? 'stop' : 'mic'}
        variant={phase === 'recording' ? 'danger' : 'brand'}
        disabled={busy || phase === 'countin'}
        onPress={phase === 'recording' ? () => void finishTake() : startCountIn}
        fullWidth
      />

      {busy ? (
        <Text variant="caption" center color={COLORS.accent} style={styles.stage}>
          {stage}…
        </Text>
      ) : null}
      {error ? (
        <Text variant="caption" center color={COLORS.negative} style={styles.stage}>
          {error}
        </Text>
      ) : null}

      {phase === 'ready' || phase === 'rendering' ? (
        <>
          <RuleLabel>2 · LISTEN</RuleLabel>
          <View style={styles.chips}>
            {LAB_BEAT_IDS.map((id) => {
              const beat = getBeat(id);
              return (
                <Chip key={id} label={beat?.genre.toUpperCase() ?? id} on={beatId === id} onPress={() => void apply(id, toggles)} />
              );
            })}
          </View>
          <Text variant="caption" muted center style={styles.line}>
            {lab?.describeBeat(beatId, toggles)}
          </Text>
          <View style={styles.chips}>
            {TOGGLE_LABELS.map(({ key, label }) => (
              <Chip
                key={key}
                label={label}
                on={toggles[key]}
                onPress={() => void apply(beatId, { ...toggles, [key]: !toggles[key] })}
              />
            ))}
          </View>
          <Button
            label={playing ? `Stop · ${clock(position)}` : 'Play'}
            icon={playing ? 'stop' : 'play'}
            variant="secondary"
            disabled={busy}
            onPress={() => void togglePlay()}
            fullWidth
          />
          {lastSwap !== null ? (
            <Text variant="caption" muted center style={styles.line}>
              Last change took {lastSwap} ms
            </Text>
          ) : null}

          <RuleLabel>3 · RENDER</RuleLabel>
          <Button
            label={phase === 'rendering' ? 'Rendering…' : 'Render this version to a file'}
            icon="disc"
            variant="secondary"
            disabled={busy}
            onPress={() => void render()}
            fullWidth
          />
          {fileUri ? (
            <View style={styles.row}>
              <Button
                label={filePlaying ? 'Pause file' : 'Play file'}
                icon={filePlaying ? 'pause' : 'play'}
                variant="outline"
                onPress={playFile}
                style={styles.half}
              />
              <Button label="Send file" icon="share-outline" variant="outline" onPress={() => void shareFile()} style={styles.half} />
            </View>
          ) : null}
        </>
      ) : null}

      {report.length > 0 ? (
        <>
          <RuleLabel>4 · THE NUMBERS</RuleLabel>
          {report.map((section) => (
            <View key={section.heading} style={styles.section}>
              <Text variant="label" muted>
                {section.heading.toUpperCase()}
              </Text>
              {section.lines.map((line) => (
                <View key={line.label} style={styles.metric}>
                  <Text variant="caption" muted style={styles.flex}>
                    {line.label}
                  </Text>
                  <Text variant="caption" weight="bold">
                    {line.value}
                  </Text>
                </View>
              ))}
            </View>
          ))}
          <Button label="Send the numbers" icon="share-outline" variant="outline" onPress={shareReport} fullWidth />
        </>
      ) : null}
      <View style={styles.bottom} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  notice: { gap: SPACING.sm, paddingVertical: SPACING.sm },
  booth: { alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.base },
  levelTrack: { alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: COLORS.surface2, overflow: 'hidden' },
  levelFill: { height: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: SPACING.sm, paddingVertical: SPACING.sm },
  stage: { marginTop: SPACING.sm },
  line: { marginVertical: SPACING.xs },
  row: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm },
  half: { flex: 1 },
  section: { gap: 4, marginBottom: SPACING.md },
  metric: { flexDirection: 'row', gap: SPACING.md },
  flex: { flex: 1 },
  bottom: { height: SPACING.xl },
});
