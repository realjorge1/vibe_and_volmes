import { useState } from 'react';
import {
  View,
  TextInput,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import type {
  Gender,
  MusicGenre,
  PlayerArchetype,
} from '../types/player';
import { ARCHETYPES } from '../data/archetypes';
import { STARTING_AGES } from '../data/life/lifeStages';
import { GENRES } from '../data/genres';
import { CITIES, REGION_GROUPS } from '../data/cities';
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
import { castFor, facePage, heirFaces, randomFace } from '../systems/look/faces';
import { FacePicker } from '../components/look/FacePicker';
import { ArtistPortrait } from '../components/look/ArtistPortrait';
import { COLORS, FONTS, GRADIENTS, RADIUS, SPACING, ifAnimated, withAlpha } from '../constants/theme';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { Grid } from '../components/ui/Grid';
import { RuleLabel } from '../components/ui/RuleLabel';
import { PressableScale } from '../components/ui/PressableScale';
import { AmbientBackground } from '../components/fx/AmbientBackground';
import { Vinyl3D } from '../components/fx/Vinyl3D';
import { GradientText } from '../components/fx/GradientText';
import { Orb3D } from '../components/fx/Orb3D';
import { track } from '../systems/telemetry';

type Glyph = keyof typeof Ionicons.glyphMap;

const GENDERS: Gender[] = ['male', 'female'];

/**
 * Three steps, then you're playing: who you are, your sound, your start.
 * Personality and this week's challenge come later, inside the game (the
 * You screen asks in week two), so the first minute is spent on a name and
 * a sound, not on forms. "Randomize me" fills in a whole person.
 */
const STEP_META: { icon: string; color: string; eyebrow: string }[] = [
  { icon: 'person', color: COLORS.primary, eyebrow: 'WHO ARE YOU' },
  { icon: 'musical-notes', color: COLORS.secondary, eyebrow: 'YOUR SOUND' },
  { icon: 'map', color: '#FF7EBD', eyebrow: 'YOUR START' },
];

export default function Onboarding() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const [focused, setFocused] = useState<'real' | 'artist' | null>(null);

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
  const faces = gender ? facesFor(gender, facePageN) : [];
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
  const availablePerks = STARTING_PERKS.filter((p) =>
    unlockedPerkIds.includes(p.id)
  );
  const availableBloodlines = BLOODLINES.filter((b) =>
    unlockedBloodlineIds.includes(b.id)
  );
  const hasInheritance =
    availablePerks.length > 0 || availableBloodlines.length > 0 || heir !== null;
  const lastStep = STEP_META.length - 1;

  const [selectedPerks, setSelectedPerks] = useState<string[]>([]);
  const [selectedBloodline, setSelectedBloodline] = useState<string | null>(
    null
  );

  const canProceed = [
    realName.trim().length > 0 && artistName.trim().length > 0 && gender !== null && portraitId !== null,
    genre !== null && archetype !== null,
    city !== null && startAge !== null,
  ][step];

  /**
   * "Randomize me": a whole person in one tap (an heir keeps their family
   * name, city and age). Lands on the last step, so one more tap starts.
   */
  const randomize = () => {
    const rng = Math.random;
    const g: Gender = heir && heir.gender !== 'nonbinary' ? heir.gender : rng() < 0.5 ? 'male' : 'female';
    const gn = (heir?.genre ?? GENRES[Math.floor(rng() * GENRES.length)].id) as MusicGenre;
    const real = heir ? `${heir.childName} ${heir.surname}` : randomRealName(g, rng);
    setGender(g);
    // A face too: any of the cast for the gender (an heir's from the family-resemblance pages).
    const face = heir ? (facesFor(g, Math.floor(rng() * 3))[0]?.key ?? null) : randomFace(g, rng);
    setFacePageN(0);
    setPortraitId(face);
    setGenre(gn);
    setRealName(real);
    setArtistName(randomStageName(gn, real, rng));
    setArchetype(ARCHETYPES[Math.floor(rng() * ARCHETYPES.length)].id);
    if (!heir) {
      setCity(CITIES[Math.floor(rng() * CITIES.length)].id);
      setScenarioId('classic');
      setStartAge(STARTING_AGES[Math.floor(rng() * STARTING_AGES.length)].age);
    }
    setStep(lastStep);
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

  const next = () => {
    if (!canProceed) return;
    if (step < lastStep) {
      setStep(step + 1);
      track('onboarding_step', { step: step + 1 });
    } else {
      finish();
    }
  };

  const meta = STEP_META[step] ?? STEP_META[0];

  const header = (title: string, sub?: string) => (
    <View style={styles.stepHead}>
      <View style={styles.flex}>
        <Text variant="label" color={meta.color}>
          {meta.eyebrow}
        </Text>
        <Text variant="title" style={styles.stepTitle}>
          {title}
        </Text>
        {sub ? (
          <Text variant="body" muted style={styles.sub}>
            {sub}
          </Text>
        ) : null}
      </View>
      {step > 0 && <Orb3D size={56} color={meta.color} icon={meta.icon} />}
    </View>
  );

  return (
    <View style={styles.root}>
      <AmbientBackground tint={meta.color} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.progressWrap}>
          <View style={styles.progress}>
            {Array.from({ length: lastStep + 1 }, (_, i) => i).map((i) => (
              <View key={i} style={styles.dot}>
                {i <= step && (
                  <LinearGradient
                    colors={GRADIENTS.brand}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[StyleSheet.absoluteFill, styles.dotRound]}
                  />
                )}
              </View>
            ))}
          </View>
          <Text variant="label" muted style={styles.stepCount}>
            {`STEP ${step + 1} / ${lastStep + 1}`}
          </Text>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View key={step} entering={ifAnimated(FadeInRight.duration(380).springify().damping(18))}>
            {step === 0 && (
              <>
                <View style={styles.hero}>
                  <Vinyl3D size={Math.min(170, width * 0.45)} label="V&V" />
                  <GradientText text="VIBE &" size={30} align="center" maxWidth={width - 48} style={styles.logo} />
                  <GradientText text="VOLUMES" size={30} align="center" maxWidth={width - 48} />
                  <Text variant="caption" muted center style={styles.tagline}>
                    From bedroom demos to stadium legend. Every week, a choice.
                  </Text>
                </View>
                {header(
                  heir ? `The ${heir.surname} name` : 'Introduce yourself to the world',
                  heir
                    ? `Child of ${heir.parent.artistName}. Everyone already knows your last name. Pick the one they will know you by.`
                    : 'A real name, a stage name, and a face the world will know. Or let fate decide.'
                )}
                <Button
                  label="Randomize me"
                  icon="dice"
                  variant="secondary"
                  onPress={randomize}
                  fullWidth
                  style={styles.random}
                />
                <Field
                  label="REAL NAME"
                  icon="person-circle"
                  value={realName}
                  onChangeText={setRealName}
                  placeholder="Jordan Carter"
                  focused={focused === 'real'}
                  onFocus={() => setFocused('real')}
                  onBlur={() => setFocused(null)}
                />
                <Field
                  label="ARTIST NAME"
                  icon="mic-circle"
                  value={artistName}
                  onChangeText={setArtistName}
                  placeholder="LIL VIBE"
                  focused={focused === 'artist'}
                  onFocus={() => setFocused('artist')}
                  onBlur={() => setFocused(null)}
                />
                <Text variant="label" muted style={styles.fieldLabel}>
                  YOU ARE
                </Text>
                <Grid columns={2} gap={SPACING.sm}>
                  {GENDERS.map((g) => (
                    <SelectRow
                      key={g}
                      icon={g === 'male' ? 'male' : 'female'}
                      label={g === 'male' ? 'A man' : 'A woman'}
                      selected={gender === g}
                      onPress={() => pickGender(g)}
                    />
                  ))}
                </Grid>
                <FacePicker
                  gender={gender}
                  faces={faces}
                  value={portraitId}
                  onChange={setPortraitId}
                  onShuffle={shuffleFaces}
                  note={heir && parentFace ? `Family resemblance to ${heir.parent.artistName}` : undefined}
                />
              </>
            )}

            {step === 1 && (
              <>
                {header('Your sound', 'What you make, and where you come from.')}
                <View style={styles.options}>
                  {GENRES.map((g, i) => (
                    <SelectRow
                      key={g.id}
                      index={i}
                      icon="musical-note"
                      label={g.label}
                      desc={genre === g.id ? g.description : undefined}
                      selected={genre === g.id}
                      onPress={() => setGenre(g.id)}
                    />
                  ))}
                </View>
                <RuleLabel color={'#FF8A3D'}>WHERE YOU COME FROM</RuleLabel>
                <View style={styles.optionsTight}>
                  {ARCHETYPES.map((a, i) => (
                    <SelectRow
                      key={a.id}
                      index={i}
                      icon="flame"
                      label={a.label}
                      desc={a.flavor}
                      selected={archetype === a.id}
                      onPress={() => setArchetype(a.id)}
                    />
                  ))}
                </View>
              </>
            )}

            {step === 2 && (
              <>
                {header(
                  heir ? `${heir.parent.artistName}'s kid` : 'Your start',
                  heir
                    ? 'Your start is already written: a famous last name, and everything that comes with it.'
                    : 'Where you live, how old you are, and the situation you start in.'
                )}

                <RuleLabel color={'#4DA8FF'}>HOME</RuleLabel>
                <View style={styles.optionsTight}>
                  {CITIES.map((c, i) => (
                    <SelectRow
                      key={c.id}
                      index={i}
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
                          onPress={() =>
                            setExpandedRegion(open ? null : region.id)
                          }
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
                  {ageOptions.map((a, i) => (
                    <SelectRow
                      key={a.age}
                      index={i}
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
                      {SCENARIOS.map((sc, i) => {
                        const locked = lifetimeLegacy < sc.unlockLegacy;
                        return (
                          <SelectRow
                            key={sc.id}
                            index={i}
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
                            FROM {heir.parent.artistName.toUpperCase()} ·{' '}
                            {heir.parent.identityTitle.toUpperCase()}
                          </Text>
                        </View>
                        <Text variant="body" style={styles.selectDesc}>
                          {formatMoney(heir.money)} · {heir.fans.toLocaleString('en-US')} fans who
                          followed the name
                          {heir.rivalIds.length > 0
                            ? ` · ${heir.rivalIds.length} rival${heir.rivalIds.length > 1 ? 's' : ''} who remember`
                            : ''}
                        </Text>
                        {heir.bloodlineId && (
                          <Text variant="caption" muted style={styles.selectDesc}>
                            Bloodline: {getBloodline(heir.bloodlineId)?.label}.{' '}
                            {getBloodline(heir.bloodlineId)?.lore}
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
                                cur.includes(p.id)
                                  ? cur.filter((x) => x !== p.id)
                                  : [...cur, p.id]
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
          {step > 0 && (
            <Button
              label="Back"
              icon="chevron-back"
              variant="ghost"
              onPress={() => setStep(step - 1)}
            />
          )}
          <View style={styles.flex}>
            <Button
              label={step === lastStep ? 'Start Career' : 'Continue'}
              icon={step === lastStep ? 'rocket' : 'arrow-forward'}
              variant="brand"
              size="lg"
              disabled={!canProceed}
              onPress={next}
              fullWidth
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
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
      <View
        style={[
          styles.inputWrap,
          focused && { borderColor: withAlpha(COLORS.primary, 0.8) },
        ]}
      >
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
  index,
  onPress,
}: {
  label: string;
  desc?: string;
  icon?: string;
  selected: boolean;
  multi?: boolean;
  index?: number;
  onPress: () => void;
}) {
  return (
    <Animated.View entering={index !== undefined ? ifAnimated(FadeInDown.delay(index * 45).duration(320)) : undefined}>
      <PressableScale
        onPress={onPress}
        scaleTo={0.97}
        style={[styles.selectRow, selected && styles.selectRowActive]}
      >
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
          <Text variant="subheading" color={selected ? COLORS.text : COLORS.text}>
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  progressWrap: {
    paddingHorizontal: SPACING.lg - 4,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  progress: { flexDirection: 'row', gap: 6 },
  dot: {
    flex: 1,
    height: 5,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  dotRound: { borderRadius: RADIUS.full },
  stepCount: { marginTop: SPACING.sm, fontSize: 9.5 },
  content: { paddingHorizontal: SPACING.lg - 4, paddingTop: SPACING.sm, paddingBottom: SPACING['3xl'] },
  hero: { alignItems: 'center', marginTop: SPACING.sm, marginBottom: SPACING.lg },
  logo: { marginTop: SPACING.sm },
  tagline: { marginTop: SPACING.sm, maxWidth: 280 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginTop: SPACING.sm },
  stepTitle: { marginTop: 6, fontSize: 26, lineHeight: 33 },
  sub: { marginTop: SPACING.sm },
  fieldLabel: { marginTop: SPACING.lg, marginBottom: SPACING.sm },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.base,
    color: COLORS.text,
    fontSize: 16,
    fontFamily: FONTS.families.body['600'],
  },
  options: { marginTop: SPACING.lg, gap: SPACING.sm + 2 },
  optionsTight: { gap: SPACING.sm },
  random: { marginTop: SPACING.lg },
  perks: { marginTop: SPACING.sm },
  regionCities: {
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    marginLeft: SPACING.base,
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden',
  },
  selectRowActive: {
    borderColor: withAlpha(COLORS.primary, 0.85),
  },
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
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg - 4,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
});
