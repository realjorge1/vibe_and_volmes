import { useEffect, useMemo, useRef, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MixSettings } from '../types/audio';
import type { MomentSpec } from '../types/drama';
import type { CueGrade, ShowSong, ShowVenue, StageMoment } from '../types/show';
import { usePlayerStore } from '../store/playerStore';
import { useCareerStore } from '../store/careerStore';
import { getBeat } from '../data/beats/beatCatalog';
import { stageMomentsFor } from '../data/show/stageMoments';
import { DEFAULT_MIX } from '../constants/audioConfig';
import { useLayeredPlayback } from '../hooks/useLayeredPlayback';
import { completeShow, showSongs, showsTonight } from '../systems/show/showActions';
import {
  autoShowScore,
  barAt,
  beatInBar,
  CUE_POINTS,
  cuesForSong,
  DROP_BAR,
  finalScore,
  gradeOffset,
  judgeSetlist,
  nextCrowdEnergy,
  offsetToBar,
  reviewFor,
  resolveStageOption,
  secondsPerBeat,
  segmentSeconds,
  SEGMENT_BARS,
  starsFor,
} from '../systems/show/showEngine';
import { traitEffects } from '../systems/identity/traits';
import { Page } from '../components/kit/Page';
import { Surface, SurfaceButton } from '../components/kit/Surface';
import { SectionHeader } from '../components/kit/SectionHeader';
import { ProgressBar } from '../components/kit/Bits';
import { Icon } from '../components/kit/Icon';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { StageScene } from '../components/stage/StageScene';
import { BeatCounter, CrowdMeter, CueCall, CuePad, crowdMood } from '../components/stage/StageHud';
import { COLORS, FONTS, GAME, RADIUS, SPACING, withAlpha } from '../constants/theme';

type Phase = 'setlist' | 'ready' | 'playing' | 'moment' | 'between' | 'results';

const ENERGY_LABEL = { high: 'HIGH', mid: 'MID', low: 'SLOW' } as const;

/** How each effect pad bends the live mix for two beats. */
const FX_MIX: Record<'filter' | 'echo' | 'drive', Partial<MixSettings>> = {
  filter: { filter: 0.12 },
  echo: { echo: 0.9 },
  drive: { drive: 0.85 },
};

/**
 * A LIVE SHOW.
 *
 * Build the set (order matters), then play it. Each song is the real beat,
 * eight bars, with a counter that lights on the downbeat. Hit the drop on
 * the one; hit the effect cue on time and it really sweeps the filter,
 * throws the echo, slams the drive. Between songs the stage throws something
 * at you. The night scores out of 100.
 *
 * The night is played inside the room rather than on a form: from the moment
 * you take the stage every phase is drawn over a photograph of the venue,
 * lit by how hot the crowd is (components/stage). The maths underneath is
 * unchanged and still lives in systems/show.
 */
function ShowModalScreen() {
  const { key } = useLocalSearchParams<{ key?: string }>();
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const venue = useMemo(() => showsTonight().find((v) => v.key === key) ?? showsTonight()[0] ?? null, [key]);
  if (!player) return null;
  if (!venue) {
    return (
      <Page title="Tonight" back={() => router.back()}>
        <Surface tone="flat" radius={RADIUS.lg} style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No show tonight.</Text>
          <Text style={styles.emptyBody}>
            Book a club gig from the Studio, play your tour stops, or get on a festival poster.
          </Text>
        </Surface>
      </Page>
    );
  }
  return <ShowRunner venue={venue} onClose={() => router.back()} />;
}

function ShowRunner({ venue, onClose }: { venue: ShowVenue; onClose: () => void }) {
  const player = usePlayerStore((s) => s.player)!;
  const pool = useMemo(() => [...showSongs()].sort((a, b) => b.heat - a.heat), []);
  const [set, setSet] = useState<ShowSong[]>([]);
  const [phase, setPhase] = useState<Phase>('setlist');
  const [index, setIndex] = useState(0);
  const [energy, setEnergy] = useState(45);
  const [energies, setEnergies] = useState<number[]>([]);
  const [cuePoints, setCuePoints] = useState(0);
  const [grades, setGrades] = useState<CueGrade[]>([]);
  const [highlights, setHighlights] = useState<string[]>([]);
  const [moment, setMoment] = useState<StageMoment | null>(null);
  const [momentLine, setMomentLine] = useState<string | null>(null);
  const [momentEnergy, setMomentEnergy] = useState(0);
  const [bigMoment, setBigMoment] = useState<MomentSpec | null>(null);
  const [score, setScore] = useState<number | null>(null);
  /** How the crowd moved on the last song, for the meter's delta. */
  const [lastSwing, setLastSwing] = useState(0);

  const want = Math.min(venue.setLength, pool.length);
  const verdict = judgeSetlist(set);

  // Which songs get a stage moment after them: one mid-set, one before the closer.
  const momentSlots = useMemo(() => {
    const n = Math.max(1, want);
    return new Set(n >= 3 ? [1, n - 2] : [0]);
  }, [want]);

  const toggleSong = (s: ShowSong) => {
    setSet((cur) => (cur.some((x) => x.trackId === s.trackId) ? cur.filter((x) => x.trackId !== s.trackId) : cur.length >= want ? cur : [...cur, s]));
  };

  const skip = () => {
    const s = autoShowScore(player.stats, useCareerStore.getState().mental.burnout, traitEffects().showBonus);
    completeShow(venue, { score: s, setlist: set.map((x) => x.title), highlights: ['You let the night happen.'], moment: null });
    setScore(s);
    setPhase('results');
  };

  const finishSong = (songPoints: number, songGrades: CueGrade[]) => {
    const song = set[index];
    const next = nextCrowdEnergy(energy, song, songPoints, 0);
    setLastSwing(next - energy);
    setEnergy(next);
    setEnergies((e) => [...e, next]);
    setCuePoints((p) => p + songPoints);
    setGrades((g) => [...g, ...songGrades]);
    if (songGrades.every((g) => g === 'perfect')) setHighlights((h) => [...h, `Every cue landed on "${song.title}".`]);
    if (momentSlots.has(index)) {
      const position = index === set.length - 2 ? 'closer' : song.energy === 'low' ? 'slow' : 'any';
      const options = stageMomentsFor(position, venue.crowd);
      if (options.length > 0) {
        setMoment(options[Math.floor(Math.random() * options.length)]);
        setMomentLine(null);
        setPhase('moment');
        return;
      }
    }
    setPhase('between');
  };

  const chooseMoment = (optionId: string) => {
    if (!moment) return;
    const option = moment.options.find((o) => o.id === optionId)!;
    const r = resolveStageOption(option, player.stats[option.stat] as number);
    setMomentLine(r.line);
    setMomentEnergy(r.energy);
    setEnergy((e) => Math.max(0, Math.min(100, e + r.energy)));
    setEnergies((list) => (list.length > 0 ? [...list.slice(0, -1), Math.max(0, Math.min(100, list[list.length - 1] + r.energy))] : list));
    setHighlights((h) => [...h, r.line]);
    const spec = r.worked ? option.goodMoment : option.badMoment;
    if (spec && (!bigMoment || spec.heat > bigMoment.heat)) setBigMoment(spec);
  };

  const nextSong = () => {
    if (index + 1 >= set.length) {
      const s = finalScore({
        stats: player.stats,
        burnout: useCareerStore.getState().mental.burnout,
        showBonus: traitEffects().showBonus,
        setBonus: verdict.bonus,
        cuePoints,
        energies,
      });
      completeShow(venue, {
        score: s,
        setlist: set.map((x) => x.title),
        highlights: [...verdict.notes, ...highlights].slice(0, 6),
        moment: bigMoment,
      });
      setScore(s);
      setPhase('results');
      return;
    }
    setIndex(index + 1);
    setMomentEnergy(0);
    setPhase('ready');
  };

  const kindLabel = venue.kind === 'festival' ? 'Festival' : venue.kind === 'tour' ? 'Tour stop' : 'Club gig';

  // ─── Setlist ───
  if (phase === 'setlist') {
    return (
      <Page
        title={venue.name}
        back={onClose}
        footer={
          <View style={styles.footer}>
            <Button
              label={set.length < want ? `Pick ${want - set.length} more` : 'Take the stage'}
              icon="mic"
              variant="brand"
              size="lg"
              fullWidth
              disabled={set.length < want || want === 0}
              onPress={() => {
                setEnergy(Math.round(40 + set.reduce((a, s) => a + s.heat, 0) / set.length / 5));
                setPhase('ready');
              }}
            />
            <Button label="Skip it — let the night happen" variant="ghost" fullWidth onPress={skip} disabled={want === 0} />
          </View>
        }
      >
        <Surface tone="raised" tint={COLORS.secondary} radius={RADIUS.lg} style={styles.billing}>
          <Text style={styles.billingKind}>
            {`${kindLabel.toUpperCase()} · ${venue.crowd.toLocaleString('en-US')} PEOPLE`}
          </Text>
          <Text style={styles.billingName}>{venue.name}</Text>
          <Text style={styles.billingCity}>{venue.city}</Text>
          <Text style={styles.billingHow}>
            {`Pick ${want} song${want === 1 ? '' : 's'}, in the order you'll play them. Open loud. Save the hit for last.`}
          </Text>
        </Surface>

        {set.length > 0 ? (
          <>
            <SectionHeader title="Tonight's set" meta={`${set.length} / ${want}`} />
            {set.map((s, i) => (
              <SurfaceButton
                key={s.trackId}
                tone="flat"
                tint={COLORS.secondary}
                radius={RADIUS.md}
                onPress={() => toggleSong(s)}
                accessibilityLabel={`Remove ${s.title} from the set`}
                style={styles.setRow}
              >
                <View style={styles.slotOn}>
                  <Text style={styles.slotOnText}>{i + 1}</Text>
                </View>
                <Text numberOfLines={1} style={styles.setTitle}>
                  {s.title}
                </Text>
                <Icon name="close" size={16} color={COLORS.textMuted} />
              </SurfaceButton>
            ))}
            {verdict.notes.length > 0 ? (
              <Text style={styles.verdict}>{verdict.notes.join(' ')}</Text>
            ) : null}
          </>
        ) : null}

        <SectionHeader title="Your songs" meta={`${pool.length} to choose from`} />
        {pool.map((s) => {
          const at = set.findIndex((x) => x.trackId === s.trackId);
          return (
            <SurfaceButton
              key={s.trackId}
              tone={at >= 0 ? 'raised' : 'flat'}
              focus={at >= 0 ? GAME.focus : undefined}
              radius={RADIUS.md}
              onPress={() => toggleSong(s)}
              accessibilityLabel={at >= 0 ? `${s.title}, number ${at + 1} in the set` : `Add ${s.title} to the set`}
              style={styles.songRow}
            >
              <View style={[styles.slot, at >= 0 && styles.slotOn]}>
                <Text style={[styles.slotText, at >= 0 && styles.slotOnText]}>{at >= 0 ? `${at + 1}` : '+'}</Text>
              </View>
              <View style={styles.songBody}>
                <Text numberOfLines={1} style={styles.songTitle}>
                  {s.title}
                </Text>
                <View style={styles.heatRow}>
                  <ProgressBar value={s.heat / 100} height={5} style={styles.heat} />
                  <Text style={styles.heatText}>{`${s.heat}% known`}</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.energyTag,
                  { color: s.energy === 'high' ? COLORS.secondary : s.energy === 'low' ? COLORS.accent : COLORS.textSecondary },
                ]}
              >
                {`${ENERGY_LABEL[s.energy]}\n${s.bpm}`}
              </Text>
            </SurfaceButton>
          );
        })}
      </Page>
    );
  }

  // ─── Results ───
  if (phase === 'results') {
    const s = score ?? 0;
    const stars = starsFor(s);
    const perfect = grades.filter((g) => g === 'perfect').length;
    return (
      <Page
        title={venue.name}
        back={onClose}
        footer={<Button label="Back home" variant="gold" size="lg" fullWidth onPress={onClose} />}
      >
        <Surface tone="raised" tint={COLORS.gold} radius={RADIUS.lg} style={styles.resultHero}>
          <Text style={styles.resultEyebrow}>{`LIVE AT ${venue.name.toUpperCase()}`}</Text>
          <Text style={styles.resultScore}>{`${s}`}</Text>
          <Text style={styles.resultOutOf}>out of 100</Text>
          <Text style={styles.stars}>{'★'.repeat(stars) + '☆'.repeat(5 - stars)}</Text>
        </Surface>

        <Surface tone="flat" radius={RADIUS.lg} style={styles.review}>
          <Text style={styles.reviewText}>{reviewFor(s)}</Text>
        </Surface>

        {grades.length > 0 ? (
          <View style={styles.cueTally}>
            <Tally label="Perfect" value={perfect} color={COLORS.gold} />
            <Tally label="Great" value={grades.filter((g) => g === 'great').length} color={COLORS.positive} />
            <Tally label="OK" value={grades.filter((g) => g === 'ok').length} color={COLORS.accent} />
            <Tally label="Missed" value={grades.filter((g) => g === 'miss').length} color={COLORS.negative} />
          </View>
        ) : null}

        {[...verdict.notes, ...highlights].length > 0 ? (
          <>
            <SectionHeader title="The night" />
            {[...verdict.notes, ...highlights].slice(0, 6).map((h) => (
              <View key={h} style={styles.noteRow}>
                <Icon name="ellipse" size={5} color={COLORS.primaryLight} style={styles.bullet} />
                <Text style={styles.noteText}>{h}</Text>
              </View>
            ))}
          </>
        ) : null}
      </Page>
    );
  }

  // ─── Stage moment: a choice, in the room, mid-set ───
  if (phase === 'moment' && moment) {
    return (
      <StageSceneFrame venue={venue} energy={energy} onBail={onClose}>
        <View style={styles.momentBody}>
          <Text style={styles.momentEyebrow}>MID-SET</Text>
          <Text style={styles.momentPrompt}>{moment.prompt}</Text>
        </View>
        <View style={styles.momentChoices}>
          {momentLine ? (
            <>
              <Surface tone="deep" radius={RADIUS.lg} style={styles.momentResult}>
                <Text style={styles.momentResultText}>{momentLine}</Text>
                <Text
                  style={[
                    styles.momentSwing,
                    { color: momentEnergy >= 0 ? COLORS.positive : COLORS.negative },
                  ]}
                >
                  {`CROWD ${momentEnergy >= 0 ? '+' : '−'}${Math.abs(momentEnergy)}`}
                </Text>
              </Surface>
              <Button label="Back to the music" icon="musical-notes" variant="brand" size="lg" fullWidth onPress={() => setPhase('between')} />
            </>
          ) : (
            moment.options.map((o) => (
              <Pressable
                key={o.id}
                onPress={() => chooseMoment(o.id)}
                accessibilityRole="button"
                accessibilityLabel={o.label}
                style={({ pressed }) => [styles.choice, pressed && styles.choicePressed]}
              >
                <Text style={styles.choiceText}>{o.label}</Text>
              </Pressable>
            ))
          )}
        </View>
      </StageSceneFrame>
    );
  }

  // ─── Between songs ───
  if (phase === 'between') {
    const last = index + 1 >= set.length;
    const mood = crowdMood(energy);
    return (
      <StageSceneFrame venue={venue} energy={energy} delta={lastSwing} onBail={onClose}>
        <View style={styles.betweenBody}>
          <Text style={styles.betweenEyebrow}>{`SONG ${index + 1} OF ${set.length} DONE`}</Text>
          <Text style={[styles.betweenMood, { color: mood.color }]}>{mood.label}</Text>
          <Text style={styles.betweenLine}>
            {last
              ? 'That’s the set. Walk off or go back out — either way, they’ll remember how it ended.'
              : `They’re at ${Math.round(energy)}. ${energy >= 60 ? 'Keep it there.' : 'Win them back.'}`}
          </Text>
        </View>
        <View style={styles.momentChoices}>
          <Button
            label={last ? 'Take a bow' : `Next: ${set[index + 1].title}`}
            icon={last ? 'star' : 'play'}
            variant={last ? 'gold' : 'brand'}
            size="lg"
            fullWidth
            onPress={nextSong}
          />
        </View>
      </StageSceneFrame>
    );
  }

  // ─── Ready / playing ───
  return (
    <SongStage
      key={set[index].trackId}
      song={set[index]}
      number={index + 1}
      total={set.length}
      energy={energy}
      venue={venue}
      playing={phase === 'playing'}
      onStart={() => setPhase('playing')}
      onDone={finishSong}
      onBail={onClose}
    />
  );
}

/** A cue-grade count on the results screen. */
function Tally({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Surface tone="flat" radius={RADIUS.md} style={styles.tally}>
      <Text style={[styles.tallyValue, { color }]}>{value}</Text>
      <Text style={styles.tallyLabel}>{label.toUpperCase()}</Text>
    </Surface>
  );
}

/**
 * The room, with the crowd meter up the side and a way out. Every phase of
 * the night after you take the stage is drawn inside one of these, so the
 * venue never cuts away and the crowd meter never jumps position.
 */
function StageSceneFrame({
  venue,
  energy,
  delta,
  beat,
  flash,
  onBail,
  children,
}: {
  venue: ShowVenue;
  energy: number;
  delta?: number;
  beat?: number | null;
  flash?: boolean;
  onBail: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <StageScene venueKey={venue.key} kind={venue.kind} energy={energy} beat={beat} flash={flash}>
      <View style={[styles.sceneTop, { paddingTop: insets.top + SPACING.sm }]}>
        <Pressable onPress={onBail} hitSlop={10} accessibilityRole="button" accessibilityLabel="Leave the stage">
          <Icon name="chevron-down" size={24} color={COLORS.text} />
        </Pressable>
        <View style={styles.sceneWhere}>
          <Text numberOfLines={1} style={[styles.sceneVenue, GAME.textShadow]}>
            {venue.name}
          </Text>
          <Text numberOfLines={1} style={[styles.sceneCity, GAME.textShadow]}>
            {venue.city}
          </Text>
        </View>
      </View>
      <View style={styles.sceneRow}>
        <View style={styles.sceneMain}>{children}</View>
        <CrowdMeter energy={energy} delta={delta} style={styles.sceneMeter} />
      </View>
      <View style={{ height: insets.bottom }} />
    </StageScene>
  );
}

/** One song on stage: the beat, the counter, the cues. */
function SongStage({
  song,
  number,
  total,
  energy,
  venue,
  playing,
  onStart,
  onDone,
  onBail,
}: {
  song: ShowSong;
  number: number;
  total: number;
  energy: number;
  venue: ShowVenue;
  playing: boolean;
  onStart: () => void;
  onDone: (points: number, grades: CueGrade[]) => void;
  onBail: () => void;
}) {
  const beat = getBeat(song.beatId);
  const [mix, setMix] = useState<MixSettings>({ ...DEFAULT_MIX, beatVolume: 0.9 });
  const playback = useLayeredPlayback(beat?.asset ?? null, null, mix);
  const cues = useMemo(() => cuesForSong(song), [song]);
  const [graded, setGraded] = useState<(CueGrade | null)[]>(cues.map(() => null));
  const [clock, setClock] = useState(0);
  const startedAt = useRef<number | null>(null);
  const finished = useRef(false);
  const [mountedAt] = useState(() => Date.now());
  const [, force] = useState(0);
  const length = segmentSeconds(song.bpm);
  const loaded = playback.durationSec > 0 || Date.now() - mountedAt > 1800;

  // A steady clock while waiting for the beat to load and while playing.
  useEffect(() => {
    const t = setInterval(() => {
      if (startedAt.current !== null) setClock((Date.now() - startedAt.current) / 1000);
      else force((n) => n + 1);
    }, 60);
    return () => clearInterval(t);
  }, []);

  const pos = startedAt.current !== null ? clock : 0;
  const bar = barAt(pos, song.bpm);
  const beatNow = beatInBar(pos, song.bpm);
  const nextCue = cues.findIndex((_, i) => graded[i] === null);
  const cue = nextCue >= 0 ? cues[nextCue] : null;
  const cueLive = !!cue && bar >= cue.bar - 1;

  // Before the drop, the filter closes for a bar of tension.
  useEffect(() => {
    if (startedAt.current === null) return;
    if (bar === 3) setMix((m) => ({ ...m, filter: 0.28 }));
    if (bar === 4) setMix((m) => ({ ...m, filter: 0.5 }));
  }, [bar]);

  // A cue nobody hit is a miss once its moment has passed.
  useEffect(() => {
    if (!cue || startedAt.current === null) return;
    if (pos > cue.bar * (secondsPerBeat(song.bpm) * 4) + 0.6) {
      setGraded((g) => g.map((x, i) => (i === nextCue ? 'miss' : x)));
    }
  }, [pos, cue, nextCue, song.bpm]);

  // The segment ends: stop the band, score the song.
  useEffect(() => {
    if (startedAt.current === null || finished.current) return;
    if (pos >= length) {
      finished.current = true;
      playback.stop();
      const final = graded.map((g) => g ?? 'miss');
      onDone(final.reduce((a, g) => a + CUE_POINTS[g], 0), final);
    }
  }, [pos, length, graded, onDone, playback]);

  const start = () => {
    startedAt.current = Date.now();
    setClock(0);
    if (!playback.playing) playback.toggle();
    onStart();
  };

  const hit = () => {
    if (!cue || !cueLive) return;
    const grade = gradeOffset(offsetToBar(pos, song.bpm, cue.bar));
    setGraded((g) => g.map((x, i) => (i === nextCue ? grade : x)));
    if (cue.kind !== 'drop') {
      const fx = FX_MIX[cue.kind];
      setMix((m) => ({ ...m, ...fx }));
      setTimeout(() => setMix((m) => ({ ...m, filter: 0.5, echo: DEFAULT_MIX.echo, drive: DEFAULT_MIX.drive })), secondsPerBeat(song.bpm) * 2000);
    } else {
      setMix((m) => ({ ...m, filter: 0.5 }));
    }
  };

  const lastGrade = [...graded].reverse().find((g) => g !== null) ?? null;
  const call = !playing
    ? 'Count yourself in. Tap the pad on the ONE when the cue lights up.'
    : cue
      ? cueLive
        ? cue.prompt
        : 'Feel it…'
      : 'Ride it out.';
  // The room goes white on the downbeat of the drop bar, and only there.
  const flash = playing && bar === DROP_BAR && beatNow === 0;

  return (
    <StageSceneFrame venue={venue} energy={energy} beat={playing ? beatNow : null} flash={flash} onBail={onBail}>
      <View style={styles.songHead}>
        <Text style={[styles.songNumber, GAME.textShadow]}>{`SONG ${number} OF ${total}`}</Text>
        <Text numberOfLines={1} style={[styles.songName, GAME.textShadow]}>
          {song.title}
        </Text>
        <Text style={[styles.songMeta, GAME.textShadow]}>{`${song.bpm} BPM · ${SEGMENT_BARS} bars`}</Text>
      </View>

      <View style={styles.songMiddle}>
        <BeatCounter beat={beatNow} bar={bar} bars={SEGMENT_BARS} playing={playing} />
        <CueCall text={call} live={cueLive} />
      </View>

      <View style={styles.songBottom}>
        {!playing ? (
          <Button
            label={loaded ? 'Start the song' : 'Tuning up…'}
            icon="play"
            variant="brand"
            size="lg"
            fullWidth
            disabled={!loaded}
            onPress={start}
          />
        ) : (
          <CuePad cue={cue} live={cueLive} lastGrade={lastGrade} onPress={hit} />
        )}
      </View>
    </StageSceneFrame>
  );
}

export default ShowModalScreen;

const styles = StyleSheet.create({
  // Empty.
  emptyCard: { padding: SPACING.lg, marginTop: SPACING.base },
  emptyTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 18, lineHeight: 24 },
  emptyBody: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 14, lineHeight: 21, marginTop: SPACING.sm },

  // Setlist.
  footer: { gap: SPACING.sm },
  billing: { padding: SPACING.lg, marginBottom: SPACING.base },
  billingKind: { color: COLORS.secondary, fontFamily: FONTS.families.body['800'], fontSize: 10, lineHeight: 14, letterSpacing: 1 },
  billingName: { color: COLORS.text, fontFamily: FONTS.families.display['800'], fontSize: 27, lineHeight: 33, letterSpacing: -0.8, marginTop: 4 },
  billingCity: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 14, lineHeight: 19 },
  billingHow: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 13.5, lineHeight: 20, marginTop: SPACING.md },

  setRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, marginBottom: 6 },
  setTitle: { flex: 1, color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14.5, lineHeight: 20 },
  verdict: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 13, lineHeight: 19, marginTop: SPACING.xs, marginBottom: SPACING.sm },

  songRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, marginBottom: 6 },
  slot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: GAME.well },
  slotOn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary },
  slotText: { color: COLORS.textMuted, fontFamily: FONTS.families.body['700'], fontSize: 14, lineHeight: 18 },
  slotOnText: { color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 14, lineHeight: 18 },
  songBody: { flex: 1, minWidth: 0 },
  songTitle: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 15, lineHeight: 20 },
  heatRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: 5 },
  heat: { flex: 1 },
  heatText: { color: COLORS.textMuted, fontFamily: FONTS.families.body['500'], fontSize: 10.5, lineHeight: 14 },
  energyTag: { fontFamily: FONTS.families.body['800'], fontSize: 10, lineHeight: 13, letterSpacing: 0.5, textAlign: 'right' },

  // The room.
  sceneTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingHorizontal: SPACING.base, paddingBottom: SPACING.sm },
  sceneWhere: { flex: 1, minWidth: 0 },
  sceneVenue: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 14, lineHeight: 18 },
  sceneCity: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 11.5, lineHeight: 15 },
  sceneRow: { flex: 1, flexDirection: 'row', paddingHorizontal: SPACING.base, paddingBottom: SPACING.base, gap: SPACING.sm },
  sceneMain: { flex: 1, justifyContent: 'space-between' },
  sceneMeter: { paddingTop: SPACING.base, paddingBottom: SPACING.lg },

  // Playing.
  songHead: { paddingTop: SPACING.sm },
  songNumber: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['800'], fontSize: 10, lineHeight: 14, letterSpacing: 1.2 },
  songName: { color: COLORS.text, fontFamily: FONTS.families.display['800'], fontSize: 28, lineHeight: 34, letterSpacing: -0.9, marginTop: 2 },
  songMeta: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12.5, lineHeight: 17 },
  songMiddle: { alignItems: 'center', gap: SPACING.lg },
  songBottom: { alignItems: 'center', paddingBottom: SPACING.sm },

  // Mid-set moment.
  momentBody: { paddingTop: SPACING.base },
  momentEyebrow: { color: COLORS.secondary, fontFamily: FONTS.families.body['800'], fontSize: 10, lineHeight: 14, letterSpacing: 1.2, ...GAME.textShadow },
  momentPrompt: { color: COLORS.text, fontFamily: FONTS.families.display['700'], fontSize: 24, lineHeight: 31, letterSpacing: -0.6, marginTop: SPACING.sm, ...GAME.textShadow },
  momentChoices: { gap: SPACING.sm, paddingBottom: SPACING.sm },
  choice: {
    borderRadius: RADIUS.full,
    paddingVertical: 15,
    paddingHorizontal: SPACING.lg,
    backgroundColor: 'rgba(255,255,255,0.93)',
    borderWidth: 1.5,
    borderColor: withAlpha(COLORS.primaryLight, 0.5),
  },
  choicePressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
  choiceText: { color: '#1B1535', fontFamily: FONTS.families.body['700'], fontSize: 15.5, lineHeight: 21, textAlign: 'center' },
  momentResult: { padding: SPACING.base },
  momentResultText: { color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 15, lineHeight: 22 },
  momentSwing: { fontFamily: FONTS.families.body['800'], fontSize: 11, lineHeight: 15, letterSpacing: 0.8, marginTop: SPACING.sm },

  // Between.
  betweenBody: { paddingTop: SPACING.lg },
  betweenEyebrow: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['800'], fontSize: 10, lineHeight: 14, letterSpacing: 1.2, ...GAME.textShadow },
  betweenMood: { fontFamily: FONTS.families.display['800'], fontSize: 34, lineHeight: 41, letterSpacing: -1, marginTop: 4, ...GAME.textShadow },
  betweenLine: { color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 15, lineHeight: 22, marginTop: SPACING.sm, ...GAME.textShadow },

  // Results.
  resultHero: { padding: SPACING.lg, alignItems: 'center', marginBottom: SPACING.base },
  resultEyebrow: { color: COLORS.gold, fontFamily: FONTS.families.body['800'], fontSize: 10, lineHeight: 14, letterSpacing: 1 },
  resultScore: { color: COLORS.text, fontFamily: FONTS.families.display['900'], fontSize: 64, lineHeight: 72, letterSpacing: -2.5, marginTop: SPACING.sm },
  resultOutOf: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18 },
  stars: { color: COLORS.gold, fontSize: 28, lineHeight: 36, marginTop: SPACING.md, letterSpacing: 3 },
  review: { padding: SPACING.base },
  reviewText: { color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 15, lineHeight: 22 },
  cueTally: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.base },
  tally: { flex: 1, alignItems: 'center', paddingVertical: SPACING.md },
  tallyValue: { fontFamily: FONTS.families.display['800'], fontSize: 21, lineHeight: 26, fontVariant: ['tabular-nums'] },
  tallyLabel: { color: COLORS.textMuted, fontFamily: FONTS.families.body['600'], fontSize: 8.5, lineHeight: 12, letterSpacing: 0.6 },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  bullet: { marginTop: 7 },
  noteText: { flex: 1, color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 14, lineHeight: 20 },
});
