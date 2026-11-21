import { useEffect, useState } from 'react';
import {
  View,
  TextInput,
  ScrollView,
  Pressable,
  BackHandler,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { Gender, MusicGenre, PlayerArchetype } from '../types/player';
import { ARCHETYPES, getArchetype } from '../data/archetypes';
import { STARTING_AGES } from '../data/life/lifeStages';
import { GENRES } from '../data/genres';
import { CITIES, REGION_GROUPS } from '../data/cities';
import { ERA_AESTHETICS } from '../data/eras/eraStyles';
import { ROSTER, GENRE_ICON, fighterFor, type RosterFighter } from '../data/roster';
import { randomRealName, randomStageName } from '../data/life/startNames';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useMetaStore } from '../store/metaStore';
import { STARTING_PERKS } from '../data/meta/perks';
import { BLOODLINES, getBloodline } from '../data/meta/bloodlines';
import { applyPendingInheritance } from '../systems/meta/applyInheritance';
import { applyHeir } from '../systems/meta/applyHeir';
import { formatMoney } from '../utils/formatters';
import { initializeFirstWeek } from '../systems/weekEngine';
import { saveAll } from '../systems/persistence';
import { SCENARIOS, getScenario } from '../data/meta/scenarios';
import { applyScenario, finishScenario } from '../systems/meta/applyScenario';
import { PERSONALITY_PENDING_TAG } from '../systems/identity/personality';
import { castFor, facePage, faceByKey, hasLook, heirFaces, randomFace } from '../systems/look/faces';
import { FacePicker } from '../components/look/FacePicker';
import { ArtistPortrait } from '../components/look/ArtistPortrait';
import { COLORS, FONTS, GAME, RADIUS, SPACING, ifAnimated, withAlpha } from '../constants/theme';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { Grid } from '../components/ui/Grid';
import { RuleLabel } from '../components/ui/RuleLabel';
import { PressableScale } from '../components/ui/PressableScale';
import { SegmentedControl, type Segment } from '../components/ui/SegmentedControl';
import { AmbientBackground } from '../components/fx/AmbientBackground';
import { RosterSelect } from '../components/select/RosterSelect';
import { SelectTopBar } from '../components/select/SelectTopBar';
import { StylePicker } from '../components/select/StylePicker';
import { VsSplash } from '../components/select/VsSplash';
import { FighterArt } from '../components/select/FighterArt';
import { KeyboardSpacer, useKeyboardOpen } from '../components/phone/KeyboardSpacer';
import { track } from '../systems/telemetry';

type Glyph = keyof typeof Ionicons.glyphMap;
type Stage = 'select' | 'customize' | 'vs';
type Tab = 'face' | 'style' | 'name' | 'sound' | 'start';

const GENDERS: Gender[] = ['female', 'male'];

const TABS: readonly Segment<Tab>[] = [
  { key: 'face', label: 'Face' },
  { key: 'style', label: 'Outfit' },
  { key: 'name', label: 'Name' },
  { key: 'sound', label: 'Sound' },
  { key: 'start', label: 'Start' },
];

/** What the big button asks for while a tab is still missing something. */
const TAB_TODO: Record<Tab, string> = {
  face: 'Pick a face',
  style: 'Pick an outfit',
  name: 'Name your artist',
  sound: 'Pick your sound',
  start: 'Pick a home and age',
};

const PAD = SPACING.lg - 4;

/**
 * Character creation, as a fighting game does it:
 *
 * 1. SELECT: a roster of six artists (one per archetype), each with a
 *    signature face, outfit and stats. Pick one.
 * 2. CUSTOMIZE: make them yours: face, outfit, names, sound, and where and
 *    how the life starts. The dice randomize the tab you're on.
 * 3. VERSUS: you against the industry. One tap starts the career.
 *
 * The dice on the select screen roll a whole person and go straight to the
 * versus screen. A child continuing the family name keeps their family
 * name, city, age and family-resemblance faces.
 */
export default function Onboarding() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  const [stage, setStage] = useState<Stage>('select');
  const [tab, setTab] = useState<Tab>('face');
  const [focusedField, setFocusedField] = useState<'real' | 'artist' | null>(null);

  // Continuing as the last artist's child: the family name, city, genre
  // leaning and age come pre-filled (all but the age can still be changed).
  const [heir] = useState(() => useMetaStore.getState().pendingHeir);

  const [realName, setRealName] = useState(heir ? `${heir.childName} ${heir.surname}` : '');
  const [artistName, setArtistName] = useState('');
  const [gender, setGender] = useState<Gender | null>(
    heir && heir.gender !== 'nonbinary' ? heir.gender : null
  );
  const [genre, setGenre] = useState<MusicGenre | null>(heir?.genre ?? null);
  const [city, setCity] = useState<string | null>(heir?.city ?? null);
  const [archetype, setArchetype] = useState<PlayerArchetype | null>(null);
  const [focused, setFocused] = useState<RosterFighter>(ROSTER[0]);
  const [startLook, setStartLook] = useState<string | null>(null);
  const [startAge, setStartAge] = useState<number | null>(heir?.startAge ?? null);
  const [scenarioId, setScenarioId] = useState<string>('classic');
  // The face: six synthetic portraits for the gender at a time; an heir's look like family.
  const [faceSeed] = useState(() => `faces:${Date.now()}`);
  const [facePageN, setFacePageN] = useState(0);
  const parentFace = heir?.parent.portraitId ?? null;
  const facesFor = (g: Gender, page: number) => (heir ? heirFaces(g, parentFace, faceSeed, page) : facePage(g, faceSeed, page));
  const [portraitId, setPortraitId] = useState<string | null>(() =>
    heir && heir.gender !== 'nonbinary' ? (facesFor(heir.gender, 0)[0]?.key ?? null) : null
  );
  // The picked face always stays on the page, first, so shuffling never loses it.
  const faces = (() => {
    if (!gender) return [];
    const page = facesFor(gender, facePageN);
    const picked = faceByKey(portraitId);
    if (!picked || page.some((f) => f.key === picked.key) || !castFor(gender).some((f) => f.key === picked.key)) return page;
    return [picked, ...page.slice(0, page.length - 1)];
  })();
  const pickGender = (g: Gender) => {
    setGender(g);
    if (!portraitId || !castFor(g).some((f) => f.key === portraitId)) {
      setFacePageN(0);
      setPortraitId(facesFor(g, 0)[0]?.key ?? null);
    }
  };
  const shuffleFaces = () => {
    if (!gender) return;
    const next = facePageN + 1;
    setFacePageN(next);
    setPortraitId(facesFor(gender, next)[0]?.key ?? portraitId);
  };
  const scenario = getScenario(scenarioId);
  const ageOptions = heir
    ? [
        {
          age: heir.startAge,
          label: `${heir.startAge} · ${heir.parent.artistName}'s kid`,
          backstory: 'You grew up backstage. Now it is your name on the poster.',
        },
      ]
    : scenario?.age !== undefined
      ? [{ age: scenario.age, label: `${scenario.age} · ${scenario.label}`, backstory: scenario.blurb }]
      : STARTING_AGES;
  const pickScenario = (id: string) => {
    setScenarioId(id);
    const def = getScenario(id);
    if (def?.age !== undefined) setStartAge(def.age);
    else if (startAge !== null && !STARTING_AGES.some((a) => a.age === startAge)) setStartAge(null);
  };
  const [expandedRegion, setExpandedRegion] = useState<string | null>(null);

  const unlockedPerkIds = useMetaStore((s) => s.unlockedPerkIds);
  const unlockedBloodlineIds = useMetaStore((s) => s.unlockedBloodlineIds);
  const lifetimeLegacy = useMetaStore((s) => s.lifetimeLegacy);
  const availablePerks = STARTING_PERKS.filter((p) => unlockedPerkIds.includes(p.id));
  const availableBloodlines = BLOODLINES.filter((b) => unlockedBloodlineIds.includes(b.id));
  const hasInheritance = availablePerks.length > 0 || availableBloodlines.length > 0 || heir !== null;

  const [selectedPerks, setSelectedPerks] = useState<string[]>([]);
  const [selectedBloodline, setSelectedBloodline] = useState<string | null>(null);

  const fighter = fighterFor(archetype) ?? focused;
  // The outfit only shows when this face has it made.
  const look = portraitId && startLook && hasLook(portraitId, startLook) ? startLook : null;

  const done: Record<Tab, boolean> = {
    face: gender !== null && portraitId !== null,
    style: true,
    name: realName.trim().length > 0 && artistName.trim().length > 0,
    sound: genre !== null,
    start: city !== null && startAge !== null,
  };
  const ready = archetype !== null && TABS.every((t) => done[t.key]);
  /** Where the big button goes next: the following tab, or from the last one, the first still missing something. */
  const nextTab = (() => {
    const i = TABS.findIndex((t) => t.key === tab);
    if (i < TABS.length - 1) return TABS[i + 1].key;
    return TABS.find((t) => !done[t.key])?.key ?? null;
  })();

  // Android's back key steps back through the screens instead of leaving.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stage === 'vs') {
        setStage('customize');
        return true;
      }
      if (stage === 'customize') {
        setStage('select');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stage]);

  /** SELECT: lock in the fighter. A new fighter brings their face and outfit. */
  const lockIn = () => {
    const f = focused;
    if (archetype !== f.archetype) {
      setStartLook(f.look);
      if (heir) {
        if (!portraitId && gender) setPortraitId(facesFor(gender, 0)[0]?.key ?? null);
      } else {
        const g: Gender = faceByKey(f.face)?.gender === 'man' ? 'male' : 'female';
        setGender(g);
        setFacePageN(0);
        setPortraitId(f.face);
      }
      setArchetype(f.archetype);
    }
    setTab('face');
    setStage('customize');
    track('onboarding_step', { step: 1 });
  };

  /**
   * The dice on the select screen: a whole person in one roll (an heir
   * keeps their family name, city and age), straight to the versus screen.
   */
  const randomizeAll = () => {
    const rng = Math.random;
    const f = ROSTER[Math.floor(rng() * ROSTER.length)];
    const g: Gender = heir && heir.gender !== 'nonbinary' ? heir.gender : rng() < 0.5 ? 'male' : 'female';
    const gn = (heir?.genre ?? GENRES[Math.floor(rng() * GENRES.length)].id) as MusicGenre;
    const real = heir ? `${heir.childName} ${heir.surname}` : randomRealName(g, rng);
    setFocused(f);
    setArchetype(f.archetype);
    setGender(g);
    const face = heir ? (facesFor(g, Math.floor(rng() * 3))[0]?.key ?? null) : randomFace(g, rng);
    setFacePageN(0);
    setPortraitId(face);
    setStartLook(ERA_AESTHETICS[Math.floor(rng() * ERA_AESTHETICS.length)].id);
    setGenre(gn);
    setRealName(real);
    setArtistName(randomStageName(gn, real, rng));
    if (!heir) {
      setCity(CITIES[Math.floor(rng() * CITIES.length)].id);
      setScenarioId('classic');
      setStartAge(STARTING_AGES[Math.floor(rng() * STARTING_AGES.length)].age);
    }
    setStage('vs');
  };

  /** The dice on the customize screen roll only the tab that's open. */
  const randomizeTab = () => {
    const rng = Math.random;
    if (tab === 'face') {
      const g: Gender = heir && heir.gender !== 'nonbinary' ? heir.gender : rng() < 0.5 ? 'male' : 'female';
      setGender(g);
      setFacePageN(0);
      setPortraitId(heir ? (facesFor(g, Math.floor(rng() * 3))[0]?.key ?? null) : randomFace(g, rng));
    } else if (tab === 'style') {
      setStartLook(ERA_AESTHETICS[Math.floor(rng() * ERA_AESTHETICS.length)].id);
    } else if (tab === 'name') {
      const g: Gender = gender ?? 'female';
      const real = heir ? `${heir.childName} ${heir.surname}` : randomRealName(g, rng);
      setRealName(real);
      setArtistName(randomStageName(genre ?? 'pop', real, rng));
    } else if (tab === 'sound') {
      setGenre(GENRES[Math.floor(rng() * GENRES.length)].id as MusicGenre);
    } else if (!heir) {
      setCity(CITIES[Math.floor(rng() * CITIES.length)].id);
      if (scenario?.age === undefined) setStartAge(STARTING_AGES[Math.floor(rng() * STARTING_AGES.length)].age);
    }
  };

  const finish = () => {
    if (!gender || !genre || !city || !archetype || startAge === null) return;
    usePlayerStore.getState().createPlayer({
      artistName: artistName.trim(),
      realName: realName.trim(),
      gender,
      genre,
      city,
      archetype,
      startAge,
      portraitId: portraitId ?? undefined,
      startLook: look ?? undefined,
    });
    const def = ARCHETYPES.find((a) => a.id === archetype);
    const game = useGameStore.getState();
    for (const tag of def?.startingTags ?? []) game.addTag(tag);

    // The situation this life starts in (an heir's start is their parent).
    applyScenario(heir ? 'classic' : scenarioId);

    // A child run takes what the last career left (and its bloodline).
    const inherited = heir ? useMetaStore.getState().consumeHeir() : null;
    if (inherited) applyHeir(inherited);

    // Phase 5: layer the chosen cross-save inheritance on top of the
    // archetype before the first week is generated.
    if (hasInheritance) {
      const meta = useMetaStore.getState();
      meta.setPendingPerks(selectedPerks);
      if (!inherited) meta.setPendingBloodline(selectedBloodline);
      applyPendingInheritance();
    }

    // Who they are, really, is asked inside the game (You, from week two).
    game.addTag(PERSONALITY_PENDING_TAG);

    game.startGame();
    initializeFirstWeek();
    finishScenario();
    saveAll();
    track('onboarding_done');
    router.replace('/(game)');
  };

  const primary = () => {
    if (ready) {
      setStage('vs');
      track('onboarding_step', { step: 2 });
    } else if (done[tab] && nextTab) {
      setTab(nextTab);
    }
  };
  const primaryLabel = ready
    ? 'Ready'
    : !done[tab]
      ? TAB_TODO[tab]
      : `Next: ${TABS.find((t) => t.key === nextTab)?.label ?? ''}`;

  const cityName = [...CITIES, ...REGION_GROUPS.flatMap((r) => r.cities)].find((c) => c.id === city)?.name ?? '';
  const genreLabel = GENRES.find((g) => g.id === genre)?.label ?? '';

  // --- VERSUS ------------------------------------------------------------------------
  if (stage === 'vs') {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <VsSplash
            faceKey={portraitId}
            look={look}
            color={fighter.color}
            artistName={artistName.trim() || 'You'}
            line={[getArchetype(fighter.archetype).label, genreLabel, cityName].filter(Boolean).join(' · ')}
            round={`AGE ${startAge ?? ''}`}
            onStart={finish}
            onBack={() => setStage('customize')}
          />
        </SafeAreaView>
      </View>
    );
  }

  // --- SELECT ------------------------------------------------------------------------
  if (stage === 'select') {
    return (
      <View style={styles.root}>
        <AmbientBackground tint={focused.color} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <RosterSelect
            roster={ROSTER}
            focused={focused}
            onFocus={setFocused}
            onSelect={lockIn}
            onRandom={randomizeAll}
            banner={heir ? `Child of ${heir.parent.artistName}. Pick how you carry the name.` : undefined}
          />
        </SafeAreaView>
      </View>
    );
  }

  // --- CUSTOMIZE ---------------------------------------------------------------------
  const previewH = Math.round(Math.max(150, Math.min(220, width * 0.5)));
  const previewW = Math.min(width, 560) - PAD * 2;

  return (
    <View style={styles.root}>
      <AmbientBackground tint={fighter.color} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <SelectTopBar title="CUSTOMIZE" onBack={() => setStage('select')} onRandom={randomizeTab} />

        {/* The artist as they are right now; tucked away while typing. */}
        {!keyboardOpen ? (
          <View style={styles.previewWrap}>
            <View style={[styles.preview, { height: previewH, borderColor: fighter.color }]}>
              <FighterArt faceKey={portraitId} look={look} width={previewW - 4} height={previewH - 4} radius={RADIUS.xl - 2} fill={0.34} />
              <LinearGradient
                colors={['rgba(6,10,20,0)', 'rgba(6,10,20,0.9)']}
                start={{ x: 0.5, y: 0.35 }}
                end={{ x: 0.5, y: 1 }}
                style={[StyleSheet.absoluteFill, styles.previewRound]}
              />
              <View style={styles.previewText}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.previewName}>
                  {(artistName.trim() || getArchetype(fighter.archetype).label).toUpperCase()}
                </Text>
                <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>
                  {[realName.trim(), genreLabel, cityName].filter(Boolean).join(' · ') || 'Make them yours.'}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        <SegmentedControl segments={TABS} value={tab} onChange={setTab} style={styles.tabs} />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View key={tab} entering={ifAnimated(FadeInDown.duration(260))}>
            {tab === 'face' && (
              <>
                {!(heir && heir.gender !== 'nonbinary') ? (
                  <Grid columns={2} gap={SPACING.sm}>
                    {GENDERS.map((g) => (
                      <ToggleKey
                        key={g}
                        icon={g === 'male' ? 'male' : 'female'}
                        label={g === 'male' ? 'Man' : 'Woman'}
                        on={gender === g}
                        color={fighter.color}
                        onPress={() => pickGender(g)}
                      />
                    ))}
                  </Grid>
                ) : null}
                <FacePicker
                  gender={gender}
                  faces={faces}
                  value={portraitId}
                  onChange={setPortraitId}
                  onShuffle={shuffleFaces}
                  aesthetic={startLook}
                  note={heir && parentFace ? `Family resemblance to ${heir.parent.artistName}` : undefined}
                />
              </>
            )}

            {tab === 'style' && (
              <StylePicker faceKey={portraitId} value={startLook} onChange={setStartLook} color={fighter.color} />
            )}

            {tab === 'name' && (
              <>
                <Field
                  label="REAL NAME"
                  icon="person-circle"
                  value={realName}
                  onChangeText={setRealName}
                  placeholder="Jordan Carter"
                  focused={focusedField === 'real'}
                  onFocus={() => setFocusedField('real')}
                  onBlur={() => setFocusedField(null)}
                />
                <Field
                  label="ARTIST NAME"
                  icon="mic-circle"
                  value={artistName}
                  onChangeText={setArtistName}
                  placeholder="LIL VIBE"
                  focused={focusedField === 'artist'}
                  onFocus={() => setFocusedField('artist')}
                  onBlur={() => setFocusedField(null)}
                />
                <Text variant="caption" muted center style={styles.nameNote}>
                  {heir
                    ? `Child of ${heir.parent.artistName}. Everyone already knows your last name. Pick the one they will know you by.`
                    : 'The real name is for family and court papers. The artist name goes on the poster.'}
                </Text>
              </>
            )}

            {tab === 'sound' && (
              <>
                <Grid columns={2} gap={SPACING.sm}>
                  {GENRES.map((g) => (
                    <ToggleKey
                      key={g.id}
                      icon={GENRE_ICON[g.id]}
                      label={g.label}
                      on={genre === g.id}
                      color={fighter.color}
                      onPress={() => setGenre(g.id)}
                      tall
                    />
                  ))}
                </Grid>
                {genre ? (
                  <Text variant="caption" color={COLORS.textSecondary} center style={styles.genreNote}>
                    {GENRES.find((g) => g.id === genre)?.description}
                  </Text>
                ) : null}
              </>
            )}

            {tab === 'start' && (
              <>
                <RuleLabel color={'#4DA8FF'} style={styles.firstRule}>HOME</RuleLabel>
                <View style={styles.optionsTight}>
                  {CITIES.map((c) => (
                    <SelectRow
                      key={c.id}
                      icon="location"
                      label={`${c.name}, ${c.state}`}
                      selected={city === c.id}
                      onPress={() => setCity(c.id)}
                    />
                  ))}
                  {REGION_GROUPS.map((region) => {
                    const open = expandedRegion === region.id;
                    return (
                      <View key={region.id}>
                        <SelectRow
                          icon={open ? 'chevron-down-circle' : 'globe'}
                          label={region.label}
                          selected={region.cities.some((c) => c.id === city)}
                          onPress={() => setExpandedRegion(open ? null : region.id)}
                        />
                        {open ? (
                          <Animated.View entering={ifAnimated(FadeInDown.duration(260))} style={styles.regionCities}>
                            {region.cities.map((c) => (
                              <SelectRow
                                key={c.id}
                                icon="location"
                                label={`${c.name}, ${c.state}`}
                                selected={city === c.id}
                                onPress={() => setCity(c.id)}
                              />
                            ))}
                          </Animated.View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>

                <RuleLabel color={COLORS.gold}>AGE</RuleLabel>
                <View style={styles.optionsTight}>
                  {ageOptions.map((a) => (
                    <SelectRow
                      key={a.age}
                      icon="calendar"
                      label={a.label}
                      desc={startAge === a.age ? a.backstory : undefined}
                      selected={startAge === a.age}
                      onPress={() => setStartAge(a.age)}
                    />
                  ))}
                </View>

                {!heir && (
                  <>
                    <RuleLabel color={'#FF7EBD'}>THE SITUATION</RuleLabel>
                    <View style={styles.optionsTight}>
                      {SCENARIOS.map((sc) => {
                        const locked = lifetimeLegacy < sc.unlockLegacy;
                        return (
                          <SelectRow
                            key={sc.id}
                            icon={locked ? 'lock-closed' : sc.icon}
                            label={locked ? `${sc.label} · ${sc.unlockLegacy} legacy` : sc.label}
                            desc={scenarioId === sc.id ? sc.blurb : undefined}
                            selected={scenarioId === sc.id}
                            onPress={() => (locked ? undefined : pickScenario(sc.id))}
                          />
                        );
                      })}
                    </View>
                  </>
                )}

                {hasInheritance ? (
                  <>
                    <RuleLabel color={COLORS.gold}>
                      {`YOUR INHERITANCE · ${lifetimeLegacy.toLocaleString('en-US')} LEGACY`}
                    </RuleLabel>
                    {heir && (
                      <View style={styles.heirCard}>
                        <LinearGradient
                          colors={[withAlpha(COLORS.gold, 0.2), 'rgba(255,255,255,0.02)']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <View style={styles.heirHead}>
                          {parentFace ? <ArtistPortrait faceKey={parentFace} aesthetic={null} size={40} /> : null}
                          <Text variant="label" color={COLORS.gold} style={styles.flex}>
                            FROM {heir.parent.artistName.toUpperCase()} · {heir.parent.identityTitle.toUpperCase()}
                          </Text>
                        </View>
                        <Text variant="body" style={styles.selectDesc}>
                          {formatMoney(heir.money)} · {heir.fans.toLocaleString('en-US')} fans who followed the name
                          {heir.rivalIds.length > 0
                            ? ` · ${heir.rivalIds.length} rival${heir.rivalIds.length > 1 ? 's' : ''} who remember`
                            : ''}
                        </Text>
                        {heir.bloodlineId && (
                          <Text variant="caption" muted style={styles.selectDesc}>
                            Bloodline: {getBloodline(heir.bloodlineId)?.label}. {getBloodline(heir.bloodlineId)?.lore}
                          </Text>
                        )}
                      </View>
                    )}

                    {!heir && availableBloodlines.length > 0 && (
                      <View style={styles.optionsTight}>
                        <SelectRow
                          icon="leaf"
                          label="No bloodline"
                          desc="Start with a clean name. No expectations, no ghosts."
                          selected={selectedBloodline === null}
                          onPress={() => setSelectedBloodline(null)}
                        />
                        {availableBloodlines.map((b) => (
                          <SelectRow
                            key={b.id}
                            icon="git-branch"
                            label={b.label}
                            desc={b.lore}
                            selected={selectedBloodline === b.id}
                            onPress={() => setSelectedBloodline(b.id)}
                          />
                        ))}
                      </View>
                    )}

                    {availablePerks.length > 0 && (
                      <View style={[styles.optionsTight, styles.perks]}>
                        {availablePerks.map((p) => (
                          <SelectRow
                            key={p.id}
                            icon="sparkles"
                            multi
                            label={p.label}
                            desc={p.description}
                            selected={selectedPerks.includes(p.id)}
                            onPress={() =>
                              setSelectedPerks((cur) =>
                                cur.includes(p.id) ? cur.filter((x) => x !== p.id) : [...cur, p.id]
                              )
                            }
                          />
                        ))}
                      </View>
                    )}
                  </>
                ) : null}
              </>
            )}
          </Animated.View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label={primaryLabel}
            icon={ready ? 'flash' : done[tab] ? 'arrow-forward' : undefined}
            variant={ready ? 'gold' : 'brand'}
            size="lg"
            disabled={!ready && !done[tab]}
            onPress={primary}
            fullWidth
          />
        </View>
        <KeyboardSpacer inset={insets.bottom} />
      </SafeAreaView>
    </View>
  );
}

/** A chunky two-state key (gender, genre): raised when off, lit in the fighter's color when on. */
function ToggleKey({
  icon,
  label,
  on,
  color,
  onPress,
  tall,
}: {
  icon: string;
  label: string;
  on: boolean;
  color: string;
  onPress: () => void;
  tall?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label}>
      {({ pressed }) => (
        <>
          <View
            style={[
              styles.key,
              tall && styles.keyTall,
              pressed && styles.keyPressed,
              on && { borderColor: GAME.focus, backgroundColor: withAlpha(color, 0.28) },
            ]}
          >
            <Ionicons name={icon as Glyph} size={tall ? 24 : 20} color={on ? '#FFFFFF' : COLORS.textSecondary} />
            <Text style={styles.keyLabel} numberOfLines={1}>
              {label.toUpperCase()}
            </Text>
          </View>
        </>
      )}
    </Pressable>
  );
}

function Field({
  label,
  icon,
  focused,
  ...input
}: {
  label: string;
  icon: string;
  focused: boolean;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  onFocus: () => void;
  onBlur: () => void;
}) {
  return (
    <>
      <Text variant="label" color={focused ? COLORS.primary : COLORS.textSecondary} style={styles.fieldLabel}>
        {label}
      </Text>
      <View style={[styles.inputWrap, focused && { borderColor: withAlpha(COLORS.primary, 0.8) }]}>
        <Ionicons name={icon as Glyph} size={20} color={focused ? COLORS.primary : COLORS.textMuted} />
        <TextInput
          {...input}
          placeholderTextColor={COLORS.textMuted}
          selectionColor={COLORS.primary}
          style={styles.input}
        />
      </View>
    </>
  );
}

function SelectRow({
  label,
  desc,
  icon,
  selected,
  multi,
  onPress,
}: {
  label: string;
  desc?: string;
  icon?: string;
  selected: boolean;
  multi?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.97} style={[styles.selectRow, selected && styles.selectRowActive]}>
      {selected && (
        <LinearGradient
          colors={[withAlpha(COLORS.primary, 0.28), withAlpha(COLORS.secondary, 0.08)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {icon ? (
        <View style={[styles.selectIcon, selected && styles.selectIconOn]}>
          <Ionicons name={icon as Glyph} size={17} color={selected ? '#FFFFFF' : COLORS.textSecondary} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <Text variant="subheading" color={COLORS.text}>
          {label}
        </Text>
        {desc ? (
          <Text variant="caption" muted style={styles.selectDesc}>
            {desc}
          </Text>
        ) : null}
      </View>
      <View style={[styles.check, multi && styles.checkSquare, selected && styles.checkOn]}>
        {selected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  previewWrap: { paddingHorizontal: PAD },
  preview: {
    borderRadius: RADIUS.xl,
    borderWidth: 2,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceSolid,
  },
  previewRound: { borderRadius: RADIUS.xl - 2 },
  previewText: { position: 'absolute', left: SPACING.base, right: SPACING.base, bottom: SPACING.md },
  previewName: {
    color: '#FFFFFF',
    fontFamily: FONTS.families.display['800'],
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: 0.2,
  },
  tabs: { marginHorizontal: PAD, marginTop: SPACING.md },
  content: { paddingHorizontal: PAD, paddingTop: SPACING.base, paddingBottom: SPACING['2xl'] },
  nameNote: { marginTop: SPACING.lg, paddingHorizontal: SPACING.base },
  genreNote: { marginTop: SPACING.base, paddingHorizontal: SPACING.sm },
  firstRule: { marginTop: 0 },
  fieldLabel: { marginTop: SPACING.md, marginBottom: SPACING.sm },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.base,
    color: COLORS.text,
    fontSize: 16,
    fontFamily: FONTS.families.body['600'],
  },
  optionsTight: { gap: SPACING.sm },
  perks: { marginTop: SPACING.sm },
  regionCities: { gap: SPACING.sm, marginTop: SPACING.sm, marginLeft: SPACING.base },
  key: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  keyPressed: { backgroundColor: COLORS.surface2 },
  keyTall: { flexDirection: 'column', paddingVertical: SPACING.base, gap: 6 },
  keyLabel: { color: '#FFFFFF', fontFamily: FONTS.families.display['700'], fontSize: 17, lineHeight: 21, letterSpacing: 0.6 },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.base,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  selectRowActive: { borderColor: withAlpha(COLORS.primary, 0.85) },
  selectIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  selectIconOn: { backgroundColor: COLORS.primary },
  selectDesc: { marginTop: SPACING.xs, lineHeight: 18 },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkSquare: { borderRadius: 6 },
  checkOn: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  heirHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  heirCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1,
    borderColor: withAlpha(COLORS.gold, 0.6),
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  footer: { paddingHorizontal: PAD, paddingTop: SPACING.md, paddingBottom: SPACING.sm },
});
