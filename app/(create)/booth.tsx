import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SimplePlayer } from '../../audio/playback/audioPlayer';
import { voiceEngineAvailable } from '../../audio/vocal/engine';
import { MIC_REFUSED } from '../../audio/vocal/takeRecorder';
import { Chip } from '../../components/audio/Chip';
import { PulseRing } from '../../components/audio/PulseRing';
import { StepHeader } from '../../components/audio/StepHeader';
import { WaveformView } from '../../components/audio/WaveformView';
import { Button } from '../../components/ui/Button';
import { ListGroup } from '../../components/ui/ListGroup';
import { PressableScale } from '../../components/ui/PressableScale';
import { RuleLabel } from '../../components/ui/RuleLabel';
import { Screen } from '../../components/ui/Screen';
import { Text } from '../../components/ui/Typography';
import { MAX_TAKES, MAX_TAKE_SEC } from '../../constants/audioConfig';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { useTakeRecorder } from '../../hooks/useTakeRecorder';
import { useAudioStore } from '../../store/audioStore';
import { trackOnce } from '../../systems/telemetry';
import type { VocalRecording } from '../../types/audio';

/**
 * The Booth: voice first. No beat plays while you record, which keeps the take
 * clean of speaker leak and Bluetooth lag. The ring keeps you in time, and the
 * beat comes after, on the Swipe.
 */

const COUNT_IN = 4;
const PACES = [
  { id: 'slow', label: 'Slow', bpm: 80 },
  { id: 'mid', label: 'Mid', bpm: 100 },
  { id: 'fast', label: 'Fast', bpm: 120 },
] as const;
type PaceId = (typeof PACES)[number]['id'];

function clock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function BoothStep() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const draft = useAudioStore((s) => s.draft);
  const startDraft = useAudioStore((s) => s.startDraft);
  const discardDraft = useAudioStore((s) => s.discardDraft);
  const addTake = useAudioStore((s) => s.addTake);
  const chooseTake = useAudioStore((s) => s.chooseTake);
  const removeTake = useAudioStore((s) => s.removeTake);
  const setStep = useAudioStore((s) => s.setStep);

  const [pace, setPace] = useState<PaceId>('mid');
  const [countIn, setCountIn] = useState<number | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const player = useRef<SimplePlayer | null>(null);
  const countTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const bpm = PACES.find((p) => p.id === pace)?.bpm ?? 100;
  const takes = draft?.takes ?? [];
  const full = takes.length >= MAX_TAKES;

  const rec = useTakeRecorder({
    maxSec: MAX_TAKE_SEC,
    onFinished: (take) => {
      addTake(take);
      trackOnce('first_song_recorded');
    },
  });

  // Opened by a direct link, there's no song yet.
  useEffect(() => {
    if (!useAudioStore.getState().draft) startDraft(true);
  }, [startDraft]);

  const stopPreview = useCallback(() => {
    player.current?.release();
    player.current = null;
    setPreviewing(null);
  }, []);

  useEffect(() => {
    return () => {
      player.current?.release();
      if (countTimer.current) clearInterval(countTimer.current);
    };
  }, []);

  const beginCountIn = async () => {
    stopPreview();
    rec.clearError();
    if (!(await rec.askForMic())) return;
    let left = COUNT_IN;
    setCountIn(left);
    countTimer.current = setInterval(() => {
      left -= 1;
      if (left > 0) {
        setCountIn(left);
        return;
      }
      if (countTimer.current) clearInterval(countTimer.current);
      countTimer.current = null;
      setCountIn(null);
      void rec.start();
    }, 60000 / bpm);
  };

  const togglePreview = (take: VocalRecording) => {
    if (previewing === take.id) {
      stopPreview();
      return;
    }
    stopPreview();
    const next = new SimplePlayer();
    next.load({ uri: take.uri });
    next.setStatusListener((status) => {
      if (status.didJustFinish) stopPreview();
    });
    next.play();
    player.current = next;
    setPreviewing(take.id);
  };

  const leave = () => {
    const finishLeaving = () => {
      stopPreview();
      discardDraft();
      router.back();
    };
    if (takes.length === 0) {
      finishLeaving();
      return;
    }
    Alert.alert('Leave the booth?', 'Your takes will be thrown away.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Throw them away', style: 'destructive', onPress: finishLeaving },
    ]);
  };

  const findBeat = () => {
    if (!draft?.recording) return;
    stopPreview();
    setStep('swipe');
    router.push('/(create)/swipe');
  };

  const openLyrics = () => {
    stopPreview();
    router.push('/(create)/lyrics');
  };

  if (!voiceEngineAvailable()) {
    return (
      <Screen>
        <StepHeader step="booth" title="The booth" onBack={() => router.back()} />
        <Text variant="body" muted>
          Recording needs a build with the audio engine, which Expo Go doesn&apos;t have.
        </Text>
      </Screen>
    );
  }

  const live = rec.recording || countIn !== null;
  const lines = draft?.lyrics?.sections.flatMap((s) => s.lines) ?? [];
  const micBlocked = rec.error === MIC_REFUSED;

  return (
    <Screen>
      <StepHeader
        step="booth"
        title="Get it on the mic"
        subtitle={`Up to ${MAX_TAKE_SEC} seconds. Sing or rap in time with the ring. You'll pick the beat after.`}
        onBack={leave}
      />

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false} contentContainerStyle={styles.bodyInner}>
        <View style={styles.booth}>
          <PulseRing bpm={bpm} pulsing={live}>
            {countIn !== null ? (
              <Text variant="display" center>
                {countIn}
              </Text>
            ) : (
              <>
                <Text variant="display" center>
                  {clock(rec.recording ? MAX_TAKE_SEC - rec.elapsedSec : MAX_TAKE_SEC)}
                </Text>
                <Text variant="label" center color={rec.recording ? COLORS.primary : COLORS.textMuted}>
                  {rec.recording ? 'RECORDING' : rec.saving ? 'SAVING' : 'LEFT'}
                </Text>
              </>
            )}
          </PulseRing>

          {rec.recording ? (
            <View style={styles.wave}>
              <WaveformView peaks={rec.peaks} height={44} activeColor={COLORS.primary} />
              <View style={styles.levelTrack}>
                <View
                  style={[
                    styles.levelFill,
                    {
                      width: `${Math.min(100, Math.round(rec.level * 100))}%`,
                      backgroundColor: rec.level > 0.95 ? COLORS.negative : COLORS.accent,
                    },
                  ]}
                />
              </View>
            </View>
          ) : (
            <View style={styles.chips}>
              {PACES.map((p) => (
                <Chip key={p.id} label={p.label} on={pace === p.id} onPress={() => setPace(p.id)} />
              ))}
            </View>
          )}
        </View>

        {lines.length > 0 ? (
          <View style={styles.words}>
            {lines.map((line, i) => (
              <Text key={`${i}-${line}`} variant="body" center style={styles.wordLine}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}

        {rec.error ? (
          <View style={styles.problem}>
            <Text variant="caption" center color={COLORS.negative}>
              {rec.error}
            </Text>
            {micBlocked ? (
              <Button label="Open settings" variant="outline" onPress={() => void Linking.openSettings()} />
            ) : null}
          </View>
        ) : null}

        {takes.length > 0 ? (
          <>
            <RuleLabel>{`YOUR TAKES · ${takes.length} OF ${MAX_TAKES}`}</RuleLabel>
            <ListGroup>
              {takes.map((take, i) => {
                const chosen = draft?.recording?.id === take.id;
                return (
                  <PressableScale key={take.id} scaleTo={0.99} onPress={() => chooseTake(take.id)} style={styles.take}>
                    <PressableScale
                      hitSlop={8}
                      onPress={() => togglePreview(take)}
                      accessibilityLabel={`Play take ${i + 1}`}
                      style={styles.round}
                    >
                      <Ionicons name={previewing === take.id ? 'pause' : 'play'} size={16} color={COLORS.text} />
                    </PressableScale>
                    <View style={styles.takeMid}>
                      <Text variant="caption" weight="bold" color={chosen ? COLORS.primary : COLORS.text}>
                        {`Take ${i + 1}${take.sync ? ' · over the beat' : ''} · ${clock(take.durationSec)}`}
                      </Text>
                      <WaveformView peaks={take.peaks} height={22} activeColor={chosen ? COLORS.primary : COLORS.textMuted} />
                    </View>
                    <PressableScale
                      hitSlop={8}
                      onPress={() => {
                        if (previewing === take.id) stopPreview();
                        removeTake(take.id);
                      }}
                      accessibilityLabel={`Delete take ${i + 1}`}
                      style={styles.round}
                    >
                      <Ionicons name="trash-outline" size={15} color={COLORS.textSecondary} />
                    </PressableScale>
                  </PressableScale>
                );
              })}
            </ListGroup>
          </>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: SPACING.base + insets.bottom }]}>
        {rec.recording ? (
          <Button label="Stop" icon="stop" variant="danger" size="lg" onPress={() => void rec.stop()} fullWidth />
        ) : (
          <>
            <Button
              label={countIn !== null ? 'Get ready' : full ? 'Delete a take to record another' : takes.length > 0 ? 'Record another take' : 'Record'}
              icon="mic"
              variant={takes.length > 0 ? 'secondary' : 'brand'}
              size={takes.length > 0 ? 'md' : 'lg'}
              disabled={countIn !== null || rec.saving || full}
              onPress={() => void beginCountIn()}
              fullWidth
            />
            {takes.length > 0 ? (
              <Button
                label="Find the beat"
                icon="musical-notes"
                variant="brand"
                size="lg"
                onPress={findBeat}
                disabled={!draft?.recording || countIn !== null}
                fullWidth
                style={styles.cta}
              />
            ) : (
              <Button
                label={lines.length > 0 ? 'Change the words' : 'Need words?'}
                variant="ghost"
                onPress={openLyrics}
                disabled={countIn !== null}
                fullWidth
                style={styles.cta}
              />
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  bodyInner: { paddingBottom: SPACING.base },
  booth: { alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
  wave: { alignSelf: 'stretch', gap: SPACING.xs },
  levelTrack: { height: 5, borderRadius: RADIUS.full, backgroundColor: COLORS.surface2, overflow: 'hidden' },
  levelFill: { height: 5 },
  chips: { flexDirection: 'row', justifyContent: 'center', gap: SPACING.sm },
  words: {
    marginTop: SPACING.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.md,
    backgroundColor: withAlpha(COLORS.primary, 0.08),
  },
  wordLine: { lineHeight: 24 },
  problem: { gap: SPACING.sm, marginTop: SPACING.md },
  take: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  takeMid: { flex: 1, gap: 4 },
  round: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  footer: { paddingTop: SPACING.base },
  cta: { marginTop: SPACING.sm },
});
