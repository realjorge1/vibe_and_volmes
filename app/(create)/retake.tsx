import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { headphoneState, type HeadphoneState, type OutputDevice } from '../../audio/vocal/devices';
import { currentVocalSession, vocalSession } from '../../audio/vocal/activeSession';
import { loadAudioApi } from '../../audio/vocal/engine';
import { DEFAULT_SETTINGS } from '../../audio/vocal/vocalSession';
import { PulseRing } from '../../components/audio/PulseRing';
import { StepHeader } from '../../components/audio/StepHeader';
import { WaveformView } from '../../components/audio/WaveformView';
import { Button } from '../../components/ui/Button';
import { Screen } from '../../components/ui/Screen';
import { Text } from '../../components/ui/Typography';
import { MAX_TAKE_SEC } from '../../constants/audioConfig';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { getBeat } from '../../data/beats/beatCatalog';
import { useTakeRecorder } from '../../hooks/useTakeRecorder';
import { useAudioStore } from '../../store/audioStore';

/**
 * Run it again over this beat. Singers will want to, once they've found the one.
 * The take keeps its phrasing exactly as sung. Afterwards the whole take slides
 * as one to cancel whatever delay the headphones and mic added.
 */

const CHECK_EVERY_MS = 2000;

function clock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function RetakeStep() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { beat: beatId } = useLocalSearchParams<{ beat: string }>();
  const beat = getBeat(beatId ?? null);
  const draft = useAudioStore((s) => s.draft);
  const addTake = useAudioStore((s) => s.addTake);

  const [phones, setPhones] = useState<HeadphoneState>({ connected: false, bluetooth: false });
  const [insisted, setInsisted] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const sync = useRef({ leadSec: 0, beatRate: 1 });

  const rec = useTakeRecorder({
    maxSec: MAX_TAKE_SEC,
    onFinished: (take) => {
      if (beat) addTake({ ...take, sync: { beatId: beat.id, ...sync.current } });
      router.back();
    },
  });

  // People plug headphones in on this very screen, so keep looking.
  useEffect(() => {
    let live = true;
    const look = () => {
      loadAudioApi()
        ?.AudioManager.getDevicesInfo()
        .then((info) => {
          if (live) setPhones(headphoneState(info.availableOutputs as OutputDevice[]));
        })
        .catch(() => {
          if (live) setPhones({ connected: false, bluetooth: false });
        });
    };
    look();
    const timer = setInterval(look, CHECK_EVERY_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);

  // The beat only ever plays under a take, however that take ends. A take can
  // end with nothing to keep (too short, or the mic failed).
  useEffect(() => {
    if (!rec.recording) currentVocalSession()?.stop();
  }, [rec.recording]);

  useEffect(() => {
    return () => currentVocalSession()?.stop();
  }, []);

  const start = async () => {
    const session = vocalSession();
    if (!session || !beat) return;
    setProblem(null);
    try {
      session.stop();
      const entry = await session.loadBeat(beat);
      const fit = session.describeFit(beat, { ...DEFAULT_SETTINGS, lock: draft?.lock ?? true });
      const micStart = await rec.start();
      if (micStart === null) return;
      const bedStart = session.startBed(entry, fit.rate);
      sync.current = { leadSec: (bedStart - micStart) / 1000, beatRate: fit.rate };
    } catch (e) {
      session.stop();
      void rec.stop();
      setProblem(e instanceof Error ? e.message : String(e));
    }
  };

  const ready = phones.connected || insisted;
  const lines = draft?.lyrics?.sections.flatMap((s) => s.lines) ?? [];
  const pace = beat?.bpm ?? 100;

  return (
    <Screen>
      <StepHeader
        step="booth"
        title="Run it again"
        subtitle={beat ? `Over ${beat.title}. It opens up first, then come in when it feels right.` : undefined}
        onBack={() => router.back()}
      />

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false} contentContainerStyle={styles.inner}>
        <PulseRing bpm={pace} pulsing={rec.recording}>
          <Text variant="display" center>
            {clock(rec.recording ? MAX_TAKE_SEC - rec.elapsedSec : MAX_TAKE_SEC)}
          </Text>
          <Text variant="label" center color={rec.recording ? COLORS.primary : COLORS.textMuted}>
            {rec.recording ? 'RECORDING' : rec.saving ? 'SAVING' : 'LEFT'}
          </Text>
        </PulseRing>

        {rec.recording ? (
          <View style={styles.wave}>
            <WaveformView peaks={rec.peaks} height={44} activeColor={COLORS.primary} />
          </View>
        ) : !phones.connected ? (
          <View style={styles.notice}>
            <Text variant="subheading" center>
              Headphones first
            </Text>
            <Text variant="caption" muted center style={styles.noticeLine}>
              Through the speaker, the beat leaks into the mic and stays in your take.
            </Text>
            {!insisted ? (
              <Button label="My headphones are in" variant="ghost" onPress={() => setInsisted(true)} />
            ) : null}
          </View>
        ) : phones.bluetooth ? (
          <Text variant="caption" muted center style={styles.noticeLine}>
            Bluetooth adds a little delay. It gets lined back up after the take, but wired feels tighter while you sing.
          </Text>
        ) : null}

        {lines.length > 0 ? (
          <View style={styles.words}>
            {lines.map((line, i) => (
              <Text key={`${i}-${line}`} variant="body" center style={styles.wordLine}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}

        {rec.error || problem ? (
          <Text variant="caption" center color={COLORS.negative}>
            {rec.error ?? problem}
          </Text>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: SPACING.base + insets.bottom }]}>
        {rec.recording ? (
          <Button label="Stop" icon="stop" variant="danger" size="lg" onPress={() => void rec.stop()} fullWidth />
        ) : (
          <Button
            label={ready ? 'Start the beat' : 'Plug in headphones'}
            icon="mic"
            variant="brand"
            size="lg"
            disabled={!ready || rec.saving || !beat}
            onPress={() => void start()}
            fullWidth
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  inner: { alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
  wave: { alignSelf: 'stretch' },
  notice: { alignItems: 'center', gap: SPACING.xs },
  noticeLine: { lineHeight: 18, paddingHorizontal: SPACING.base },
  words: {
    alignSelf: 'stretch',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.md,
    backgroundColor: withAlpha(COLORS.primary, 0.08),
  },
  wordLine: { lineHeight: 24 },
  footer: { paddingTop: SPACING.base },
});
