import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { vocalSession } from '../../audio/vocal/activeSession';
import { TUNE_LEVELS } from '../../audio/vocal/pitch';
import { DEFAULT_SETTINGS, type VocalSettings } from '../../audio/vocal/vocalSession';
import { BeatPager } from '../../components/audio/BeatPager';
import { Chip } from '../../components/audio/Chip';
import { MixControls } from '../../components/audio/MixControls';
import { Tile3D } from '../../components/fx/Tile3D';
import { Vinyl3D } from '../../components/fx/Vinyl3D';
import { Button } from '../../components/ui/Button';
import { PressableScale } from '../../components/ui/PressableScale';
import { Screen } from '../../components/ui/Screen';
import { Text } from '../../components/ui/Typography';
import { COLORS, RADIUS, SPACING, shade, withAlpha } from '../../constants/theme';
import { BEAT_CATALOG, BEAT_GENRES } from '../../data/beats/beatCatalog';
import { dealFor } from '../../data/beats/beatPrice';
import { premiumBeatsForPacks } from '../../data/premium/premiumBeats';
import { useAudioStore } from '../../store/audioStore';
import { usePlayerStore } from '../../store/playerStore';
import { usePremiumStore } from '../../store/premiumStore';
import { orderBeats } from '../../systems/music/beatDeals';
import type { Beat, BeatGenre, MixSettings, TuneLevel } from '../../types/audio';

/**
 * The Swipe: your voice stays, the world changes around it. One take, heard on
 * blues, on pop, on afrobeats, a swipe apart. This is the moment the Studio
 * exists for. Trying a beat is always free; paying for it comes at the release.
 */

const GENRE_TINT: Record<BeatGenre, string> = {
  trap: '#7C5CFF',
  drill: '#4C6FFF',
  afrobeats: '#FF9F43',
  'r&b': '#E0559C',
  pop: '#FF5C8A',
  indie: '#3CCFA5',
  hyperpop: '#36D6FF',
};

const TUNE_OPTIONS: { id: TuneLevel; label: string }[] = [
  { id: 'off', label: 'No tune' },
  { id: 'natural', label: TUNE_LEVELS.natural.label },
  { id: 'polished', label: TUNE_LEVELS.polished.label },
  { id: 'hard', label: TUNE_LEVELS.hard.label },
];

const END_MARGIN_SEC = 0.05;
const TICK_MS = 250;

type Phase = 'preparing' | 'ready' | 'empty' | 'failed';

function money(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

export default function SwipeStep() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const player = usePlayerStore((s) => s.player);
  const draft = useAudioStore((s) => s.draft);
  const patchDraft = useAudioStore((s) => s.patchDraft);
  const setBeat = useAudioStore((s) => s.setBeat);
  const setStep = useAudioStore((s) => s.setStep);
  const setMix = useAudioStore((s) => s.setMix);
  const ownedPacks = usePremiumStore((s) => s.ownedBeatPackIds());

  const session = useMemo(() => vocalSession(), []);
  const [phase, setPhase] = useState<Phase>('preparing');
  const [stage, setStage] = useState('Opening your take');
  const [problem, setProblem] = useState<string | null>(null);
  const [filter, setFilter] = useState<BeatGenre | 'all'>('all');
  const [index, setIndex] = useState(0);
  const [wantPlay, setWantPlay] = useState(true);
  const [position, setPosition] = useState(0);
  const [songSec, setSongSec] = useState(0);
  const [baking, setBaking] = useState(false);
  const [mixOpen, setMixOpen] = useState(false);

  const take = draft?.recording ?? null;
  const tune: TuneLevel = draft?.tune ?? 'off';
  const lock = draft?.lock ?? true;
  const pausedAt = useRef<number | undefined>(undefined);
  const mix = draft?.mix ?? null;
  const settings = useMemo<VocalSettings>(() => ({ ...DEFAULT_SETTINGS, tune, lock, mix }), [tune, lock, mix]);

  const beats = useMemo(() => {
    // Beats with no audio file can't be tried on, so they can't be here.
    const playable = [...BEAT_CATALOG, ...premiumBeatsForPacks(ownedPacks)].filter((b) => b.asset != null);
    const chosen = filter === 'all' ? playable : playable.filter((b) => b.genre === filter);
    return orderBeats(chosen, (b) => !!player && b.flattersGenres.includes(player.genre));
  }, [filter, ownedPacks, player]);
  const activeBeat: Beat | null = beats[index] ?? beats[0] ?? null;

  // Listen to the take whenever this screen comes up. It's quick if nothing changed,
  // and a run-through comes back here with a new take.
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const current = useAudioStore.getState().draft?.recording;
      if (!session || !current) {
        setPhase('failed');
        setProblem(session ? 'There is no take to work with.' : 'This build has no audio engine.');
        return;
      }
      setPhase('preparing');
      setProblem(null);
      const run = async () => {
        await session.prepare(
          { id: current.id, uri: current.uri, sync: current.sync },
          (label) => live && setStage(label)
        );
        if (!live) return;
        const heard = session.analysis;
        if (!heard || heard.phraseCount === 0) {
          setPhase('empty');
          return;
        }
        // Coming back with tuning already chosen. If it can't be done, the song still can.
        const level = useAudioStore.getState().draft?.tune ?? 'off';
        try {
          await session.ensureTune(level, (label) => live && setStage(label));
        } catch {
          useAudioStore.getState().patchDraft({ tune: 'off' });
        }
        if (!live) return;
        setPhase('ready');
        setWantPlay(true);
      };
      run().catch((e: unknown) => {
        if (!live) return;
        setPhase('failed');
        setProblem(e instanceof Error ? e.message : String(e));
      });
      return () => {
        live = false;
        session.stop();
        setPhase('preparing');
      };
    }, [session])
  );

  // The beat you've settled on is the beat you hear.
  const activeId = activeBeat?.id;
  useEffect(() => {
    if (phase !== 'ready' || !wantPlay || !session || !activeBeat) return;
    const from = pausedAt.current;
    pausedAt.current = undefined;
    session.swapTo(activeBeat, settings, from).catch((e: unknown) => {
      setProblem(e instanceof Error ? e.message : String(e));
    });
    // Have the neighbours ready, so the next swipe is instant. Failing here costs nothing.
    for (const near of [beats[index + 1], beats[index - 1]]) {
      if (near) session.loadBeat(near).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, wantPlay, activeId, session]);

  // The playhead, and looping back round while the player is still deciding.
  useEffect(() => {
    if (phase !== 'ready' || !wantPlay || !session) return;
    const timer = setInterval(() => {
      const at = session.positionSec();
      const end = session.songSec();
      setPosition(at);
      setSongSec(end);
      if (end > 0 && at >= end - END_MARGIN_SEC) session.restart();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [phase, wantPlay, session]);

  const pause = useCallback(() => {
    if (session?.isPlaying()) pausedAt.current = session.positionSec();
    session?.stop();
    setWantPlay(false);
  }, [session]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pause();
    });
    return () => sub.remove();
  }, [pause]);

  const togglePlay = () => {
    if (wantPlay) pause();
    else setWantPlay(true);
  };

  /** A setting that changes the voice itself: re-lay it and carry on from the same phrase. */
  const applySettings = async (next: VocalSettings) => {
    if (!session || !activeBeat) return;
    if (session.isPlaying()) await session.swapTo(activeBeat, next);
  };

  const pickTune = async (level: TuneLevel) => {
    if (!session || level === tune) return;
    patchDraft({ tune: level });
    setBaking(true);
    try {
      await session.ensureTune(level, setStage);
      await applySettings({ ...settings, tune: level });
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    } finally {
      setBaking(false);
    }
  };

  const toggleLock = () => {
    patchDraft({ lock: !lock });
    void applySettings({ ...settings, lock: !lock });
  };

  const changeMix = (next: MixSettings) => {
    setMix(next);
    session?.setMix(next);
  };

  const pickFilter = (next: BeatGenre | 'all') => {
    setFilter(next);
    setIndex(0);
  };

  const runItAgain = () => {
    if (!activeBeat) return;
    router.push({ pathname: '/(create)/retake', params: { beat: activeBeat.id } });
  };

  const deal = activeBeat ? dealFor(activeBeat) : null;
  const short = !!deal && !!player && deal.cost > player.money;

  const useThisBeat = () => {
    if (!activeBeat || !deal || deal.locked || short) return;
    setBeat(activeBeat.id);
    setStep('release');
    router.push('/(create)/release');
  };

  const renderPage = useCallback(
    (beat: Beat, active: boolean) => {
      const pageDeal = dealFor(beat);
      const tint = GENRE_TINT[beat.genre];
      const fit = session?.describeFit(beat, settings);
      const vinylSize = Math.min(240, width - 130, height * 0.28);
      const spinning = active && wantPlay && phase === 'ready';
      return (
        <Pressable style={styles.page} onPress={togglePlay} accessibilityLabel={`${beat.title}, tap to play or pause`}>
          <LinearGradient
            colors={[withAlpha(shade(tint, -0.25), 0.55), withAlpha(tint, 0.1), 'transparent']}
            style={StyleSheet.absoluteFill}
          />
          <Vinyl3D
            size={vinylSize}
            label={beat.genre.toUpperCase().slice(0, 3)}
            colors={[shade(tint, 0.4), tint, shade(tint, -0.35)]}
            spinning={spinning}
          />
          <Text variant="label" color={tint} style={styles.genre}>
            {beat.genre.toUpperCase()}
          </Text>
          <Text variant="title" center numberOfLines={1}>
            {beat.title}
          </Text>
          <Text variant="caption" muted center>
            {`${beat.producer} · ${fit?.bpm ?? beat.bpm} BPM · ${beat.mood}`}
          </Text>
          <View style={styles.tags}>
            <Tag
              label={pageDeal.tier === 'free' ? 'Free' : money(pageDeal.cost)}
              color={pageDeal.locked ? COLORS.textMuted : pageDeal.tier === 'free' ? COLORS.positive : COLORS.gold}
            />
            {player && beat.flattersGenres.includes(player.genre) ? <Tag label="Your lane" color={COLORS.accent} /> : null}
            {take?.sync?.beatId === beat.id ? <Tag label="Sung over this" color={COLORS.primary} /> : null}
            {fit && fit.semitones !== 0 ? (
              <Tag label={`Moved ${fit.semitones > 0 ? '+' : ''}${fit.semitones} to your key`} color={COLORS.textSecondary} />
            ) : null}
          </View>
          {active && !wantPlay && phase === 'ready' ? (
            <View style={styles.paused}>
              <Ionicons name="play" size={26} color={COLORS.text} />
            </View>
          ) : null}
        </Pressable>
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [height, phase, player, session, settings, take?.sync?.beatId, wantPlay, width]
  );

  if (phase === 'failed' || phase === 'empty') {
    return (
      <Screen>
        <View style={styles.message}>
          <Text variant="title" center>
            {phase === 'empty' ? 'No voice on that take' : 'That didn’t work'}
          </Text>
          <Text variant="caption" muted center style={styles.messageLine}>
            {phase === 'empty'
              ? 'Nothing came through the mic. Get closer and try another take.'
              : problem ?? 'Something went wrong with the audio.'}
          </Text>
          <Button label="Back to the booth" onPress={() => router.back()} fullWidth />
        </View>
      </Screen>
    );
  }

  if (phase === 'preparing') {
    return (
      <Screen>
        <View style={styles.message}>
          <Tile3D icon="options" color={COLORS.primary} size={58} />
          <Text variant="title" center>
            The engineer’s on it
          </Text>
          <Text variant="caption" center color={COLORS.accent} style={styles.messageLine}>
            {stage}…
          </Text>
        </View>
      </Screen>
    );
  }

  const progress = songSec > 0 ? Math.min(1, position / songSec) : 0;

  return (
    <Screen padded={false}>
      <View style={styles.fill}>
        <View style={styles.topBar}>
          <PressableScale onPress={() => router.back()} hitSlop={10} scaleTo={0.9} style={styles.back} accessibilityLabel="Back to the booth">
            <Ionicons name="chevron-back" size={20} color={COLORS.text} />
          </PressableScale>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            <Chip label="All" on={filter === 'all'} onPress={() => pickFilter('all')} />
            {BEAT_GENRES.map((g) => (
              <Chip key={g} label={g} on={filter === g} onPress={() => pickFilter(g)} />
            ))}
          </ScrollView>
        </View>

        <BeatPager key={filter} beats={beats} startIndex={index} onSettle={setIndex} renderPage={renderPage} />

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        <View style={[styles.dock, { paddingBottom: SPACING.base + insets.bottom }]}>
          <View style={styles.tune}>
            {TUNE_OPTIONS.map((option) => (
              <Chip
                key={option.id}
                label={option.label}
                on={tune === option.id}
                onPress={() => void pickTune(option.id)}
              />
            ))}
          </View>

          <View style={styles.actions}>
            <PressableScale onPress={runItAgain} style={styles.action} accessibilityLabel="Run it again over this beat">
              <Tile3D icon="mic" color={COLORS.secondary} size={38} />
              <Text variant="caption" muted>
                Run it again
              </Text>
            </PressableScale>
            <PressableScale onPress={() => setMixOpen(true)} style={styles.action} accessibilityLabel="Open the mix">
              <Tile3D icon="options" color={COLORS.primary} size={38} />
              <Text variant="caption" muted>
                Mix
              </Text>
            </PressableScale>
          </View>

          {problem ? (
            <Text variant="caption" center color={COLORS.negative} style={styles.problem}>
              {problem}
            </Text>
          ) : null}

          <Button
            label={
              baking
                ? `${stage}…`
                : deal?.locked
                  ? deal.lockReason ?? 'Not available yet'
                  : short && deal && player
                    ? `Costs ${money(deal.cost)}. You have ${money(player.money)}`
                    : deal && deal.cost > 0
                      ? `Use this beat · ${money(deal.cost)}`
                      : 'Use this beat'
            }
            variant="brand"
            size="lg"
            disabled={baking || !deal || deal.locked || short}
            onPress={useThisBeat}
            fullWidth
          />
        </View>
      </View>

      <Modal visible={mixOpen} transparent animationType="none" onRequestClose={() => setMixOpen(false)}>
        <Pressable style={styles.sheetBack} onPress={() => setMixOpen(false)} accessibilityLabel="Close the mix" />
        <View style={styles.sheet}>
          <View style={styles.sheetHead}>
            <Text variant="heading">The mix</Text>
            <PressableScale onPress={() => setMixOpen(false)} hitSlop={10} accessibilityLabel="Close the mix">
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </PressableScale>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.lockRow}>
              <View style={styles.flex}>
                <Text variant="caption" weight="bold">
                  Snap to the beat
                </Text>
                <Text variant="caption" muted>
                  Moves each phrase onto the nearest beat. Takes sung over the beat keep their own timing.
                </Text>
              </View>
              <Chip label={lock ? 'On' : 'Off'} on={lock} onPress={toggleLock} />
            </View>
            {draft ? <MixControls mix={draft.mix} onChange={changeMix} /> : null}
          </ScrollView>
        </View>
      </Modal>
    </Screen>
  );
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.tag, { borderColor: withAlpha(color, 0.5), backgroundColor: withAlpha(color, 0.12) }]}>
      <Text variant="caption" color={color} style={styles.tagText}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  back: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filters: { gap: SPACING.sm, paddingRight: SPACING.md },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: SPACING.lg },
  genre: { marginTop: SPACING.md, letterSpacing: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: SPACING.xs, marginTop: SPACING.sm },
  tag: { borderWidth: 1, borderRadius: RADIUS.full, paddingHorizontal: SPACING.sm, paddingVertical: 3 },
  tagText: { fontSize: 11 },
  paused: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  progressTrack: { height: 3, backgroundColor: 'rgba(255,255,255,0.08)' },
  progressFill: { height: 3, backgroundColor: COLORS.primary },
  dock: { paddingHorizontal: SPACING.lg - 4, paddingTop: SPACING.sm, gap: SPACING.sm },
  tune: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: SPACING.xs },
  actions: { flexDirection: 'row', justifyContent: 'space-evenly' },
  action: { alignItems: 'center', gap: 4 },
  problem: { lineHeight: 18 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  messageLine: { lineHeight: 18, paddingHorizontal: SPACING.base },
  sheetBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    maxHeight: '72%',
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg - 4,
    paddingTop: SPACING.base,
    paddingBottom: SPACING.xl,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.lg },
});
