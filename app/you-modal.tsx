import { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useIdentityStore } from '../store/identityStore';
import { usePremiumStore } from '../store/premiumStore';
import { getTrait } from '../data/identity/traits';
import { getDream } from '../data/identity/dreams';
import { getAesthetic, getPersona } from '../data/eras/eraStyles';
import { getScenario } from '../data/meta/scenarios';
import { getChallenge } from '../data/meta/challenges';
import { traitsFromTags } from '../systems/identity/traitTags';
import { chooseDream } from '../systems/identity/identityTick';
import { personalityPending } from '../systems/identity/personality';
import { TraitPicker } from '../components/identity/TraitPicker';
import { WeeklyChallengeCard } from '../components/identity/WeeklyChallenge';
import { SettingsSheet } from '../components/identity/SettingsSheet';
import { weeksLeft } from '../systems/identity/wantsEngine';
import { saveProgress } from '../systems/persistence';
import { ageAtWeek, lifeStageForAge } from '../systems/life/age';
import { STAT_LABELS } from '../constants/gameConfig';
import { archetypeLabel, genreLabel, formatDate, shortDate } from '../utils/formatters';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { Card } from '../components/ui/Card';
import { Grid } from '../components/ui/Grid';
import { ListGroup } from '../components/ui/ListGroup';
import { RuleLabel } from '../components/ui/RuleLabel';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { StatBar } from '../components/ui/StatBar';
import { PowerBars } from '../components/game/PowerBars';
import { fighterFor } from '../data/roster';
import { PressableScale } from '../components/ui/PressableScale';
import { Hint } from '../components/ui/Hint';
import { Tile3D } from '../components/fx/Tile3D';
import { FameDisplay } from '../components/home/FameDisplay';
import { QuickStats } from '../components/home/QuickStats';
import { LookSection } from '../components/look/LookSection';
import { ArtistPortrait } from '../components/look/ArtistPortrait';
import { COLORS, RADIUS, SPACING, withAlpha } from '../constants/theme';
import type { WantOutcome } from '../types/identity';

type Glyph = keyof typeof Ionicons.glyphMap;

const OUTCOME: Record<WantOutcome, { label: string; color: string; icon: string }> = {
  met: { label: 'Fulfilled', color: COLORS.positive, icon: 'checkmark-circle' },
  missed: { label: 'Slipped away', color: COLORS.textMuted, icon: 'remove-circle' },
  'came-true': { label: 'Came true', color: COLORS.negative, icon: 'alert-circle' },
  faced: { label: 'Faced down', color: COLORS.accent, icon: 'shield-checkmark' },
};

/** The skills, in the order the old artist profile showed them. */
const SKILLS: (keyof typeof STAT_LABELS)[] = [
  'talent',
  'writing',
  'vocalSkill',
  'charisma',
  'authenticity',
  'creativity',
  'discipline',
  'reputation',
  'fanLoyalty',
  'industryRespect',
  'mentalHealth',
  'energy',
];

/**
 * Who the artist is, all in one place: the personality, this week's
 * challenge, the dream, the wants and fears, the vitals and skills, traits,
 * the comeback, eras, and the life challenge. Settings sit behind the gear,
 * the Store behind the Vibes count.
 */
export default function YouModal() {
  const router = useRouter();
  const { settings } = useLocalSearchParams<{ settings?: string }>();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const tags = useGameStore((s) => s.playerTags);
  const wants = useIdentityStore((s) => s.wants);
  const wantLog = useIdentityStore((s) => s.wantLog);
  const dream = useIdentityStore((s) => s.dream);
  const dreamOffer = useIdentityStore((s) => s.dreamOffer);
  const dreamLog = useIdentityStore((s) => s.dreamLog);
  const eras = useIdentityStore((s) => s.eras);
  const currentEraId = useIdentityStore((s) => s.currentEraId);
  const comeback = useIdentityStore((s) => s.comeback);
  const challenge = useIdentityStore((s) => s.challenge);
  const scenarioId = useIdentityStore((s) => s.scenarioId);
  const vibes = usePremiumStore((s) => s.currency);
  const [showSettings, setShowSettings] = useState(settings === '1');
  useEffect(() => {
    if (settings === '1') setShowSettings(true);
  }, [settings]);
  if (!player) return null;

  const age = ageAtWeek(player.startAge, week);
  const stage = lifeStageForAge(age);
  const traits = traitsFromTags(tags)
    .map((id) => getTrait(id))
    .filter((t): t is NonNullable<typeof t> => !!t);
  const era = eras.find((e) => e.id === currentEraId) ?? null;
  const pastEras = eras.filter((e) => e.id !== currentEraId).reverse();
  const scenario = scenarioId ? getScenario(scenarioId) : undefined;
  const challengeDef = challenge ? getChallenge(challenge.id) : undefined;
  const dreamDef = dream ? getDream(dream.defId) : undefined;
  const fulfilled = dreamLog.filter((d) => d.fulfilled);
  const pending = personalityPending(tags);
  const accent = era?.color ?? '#FF7EBD';

  const pick = (id: string) => {
    if (chooseDream(id)) saveProgress();
  };

  return (
    <Screen scroll tint={accent}>
      <ScreenHeader
        eyebrow="WHO YOU ARE"
        title={player.artistName}
        subtitle={`${age} · ${stage.label}${scenario && scenario.id !== 'classic' ? ` · ${scenario.label}` : ''}`}
        accent={accent}
        right={
          <PressableScale onPress={() => setShowSettings(true)} scaleTo={0.9} style={styles.gear} accessibilityLabel="Settings">
            <Ionicons name="settings-outline" size={20} color={COLORS.textSecondary} />
          </PressableScale>
        }
      />

      {/* The person behind the name, and the Store (cosmetics only). */}
      <View style={styles.profile}>
        <Text variant="caption" muted style={styles.flex} numberOfLines={2}>
          {`${player.realName} · ${genreLabel(player.genre)} · ${archetypeLabel(player.archetype)}`}
        </Text>
        <PressableScale onPress={() => router.push('/store-modal')} scaleTo={0.94} style={styles.vibes} accessibilityLabel="Store">
          <Ionicons name="diamond" size={13} color={COLORS.gold} />
          <Text variant="caption" weight="bold" color={COLORS.gold}>
            {vibes.toLocaleString('en-US')}
          </Text>
          <Text variant="label" muted style={styles.vibesLabel}>
            STORE
          </Text>
        </PressableScale>
      </View>

      {/* ─── The face, this era's look, the wardrobe ─── */}
      <LookSection />

      <Hint screen="you" />

      {/* ─── Who they are (asked after the first week, not at the start) ─── */}
      {pending ? <TraitPicker /> : null}

      {/* ─── This week's challenge ─── */}
      <WeeklyChallengeCard />

      {/* ─── The dream ─── */}
      {dreamOffer ? (
        <>
          <RuleLabel color={COLORS.gold}>CHOOSE YOUR DREAM</RuleLabel>
          <Text variant="caption" muted center style={styles.lead}>
            One big thing for this stretch of your life. It holds until it comes true or the years move on.
          </Text>
          {dreamOffer.options.map((id) => {
            const d = getDream(id);
            if (!d) return null;
            return (
              <Card key={id} accent={d.color} onPress={() => pick(id)}>
                <View style={styles.row}>
                  <Tile3D icon={d.icon} color={d.color} size={44} />
                  <View style={styles.flex}>
                    <Text variant="subheading">{d.label}</Text>
                    <Text variant="caption" muted style={styles.small}>
                      {d.blurb}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
                </View>
              </Card>
            );
          })}
        </>
      ) : dreamDef ? (
        <>
          <RuleLabel color={COLORS.gold}>THE DREAM</RuleLabel>
          <Card accent={dreamDef.color}>
            <View style={styles.row}>
              <Tile3D icon={dreamDef.icon} color={dreamDef.color} size={48} />
              <View style={styles.flex}>
                <Text variant="heading">{dreamDef.label}</Text>
                <Text variant="caption" muted style={styles.small}>
                  {dreamDef.blurb}
                </Text>
              </View>
            </View>
          </Card>
        </>
      ) : null}
      {fulfilled.length > 0 ? (
        <Text variant="caption" color={COLORS.gold} center style={styles.small}>
          {`✦ Dreams come true: ${fulfilled.map((d) => d.label).join(' · ')}`}
        </Text>
      ) : null}

      {/* ─── Wants & fears ─── */}
      <RuleLabel color={COLORS.positive}>WANTS & FEARS</RuleLabel>
      {wants.length === 0 ? (
        <Text variant="caption" muted center>
          New ones arrive when the week turns.
        </Text>
      ) : (
        <ListGroup>
          {wants.map((w) => {
            const color = w.kind === 'fear' ? COLORS.negative : COLORS.positive;
            const left = weeksLeft(w, week);
            return (
              <View key={w.uid} style={styles.listRow}>
                <View style={[styles.dotIcon, { backgroundColor: withAlpha(color, 0.18) }]}>
                  <Ionicons name={w.icon as Glyph} size={15} color={color} />
                </View>
                <View style={styles.flex}>
                  <Text variant="label" color={color}>
                    {w.kind === 'fear' ? 'FEAR' : 'WANT'}
                  </Text>
                  <Text variant="body">{w.text}</Text>
                </View>
                <Text variant="caption" muted>
                  {left === 0 ? 'this month' : `${left} mo`}
                </Text>
              </View>
            );
          })}
        </ListGroup>
      )}
      {wantLog.length > 0 ? (
        <View style={styles.log}>
          {wantLog.slice(0, 5).map((w, i) => {
            const o = OUTCOME[w.outcome];
            return (
              <View key={`${w.week}-${i}`} style={styles.logRow}>
                <Ionicons name={o.icon as Glyph} size={13} color={o.color} />
                <Text variant="caption" muted style={styles.flex} numberOfLines={1}>
                  {w.text}
                </Text>
                <Text variant="caption" color={o.color}>
                  {o.label}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* ─── Vitals and skills ─── */}
      <RuleLabel color={COLORS.accent}>VITALS</RuleLabel>
      <FameDisplay fans={player.stats.fans} reputation={player.stats.reputation} />
      <View style={styles.vitals}>
        <QuickStats stats={player.stats} />
      </View>
      <RuleLabel color={COLORS.accent}>SKILLS</RuleLabel>
      {/* The fighter sheet: the same bars the character select showed, in the archetype's color. */}
      <PowerBars
        powers={SKILLS.map((key) => ({
          label: STAT_LABELS[key],
          value: player.stats[key as keyof typeof player.stats] as number,
          color: fighterFor(player.archetype)?.color ?? COLORS.primary,
        }))}
        labelWidth={118}
      />

      {/* ─── Traits ─── */}
      <RuleLabel color={'#FF7EBD'}>{`TRAITS · ${traits.length}`}</RuleLabel>
      <Grid columns={2} gap={SPACING.sm}>
        {traits.map((t) => (
          <View key={t.id} style={[styles.trait, { borderColor: withAlpha(t.color, 0.35) }]}>
            <View style={styles.traitHead}>
              <Tile3D icon={t.icon} color={t.color} size={30} />
              <Text variant="subheading" color={t.color} style={styles.flex} numberOfLines={1}>
                {t.label}
              </Text>
            </View>
            <Text variant="caption" muted style={styles.small}>
              {t.blurb}
            </Text>
            <Text variant="caption" color={COLORS.textSecondary} style={styles.small}>
              {t.perks.join(' · ')}
            </Text>
          </View>
        ))}
      </Grid>
      {traits.length === 0 ? (
        <Text variant="caption" muted center>
          No traits yet. Live a little: they are earned.
        </Text>
      ) : null}

      {/* ─── Comeback ─── */}
      {comeback ? (
        <>
          <RuleLabel color={COLORS.positive}>THE COMEBACK</RuleLabel>
          <Card accent={COLORS.positive}>
            <Text variant="body">
              Your next release is the comeback record. The longer the wait, the bigger the hype, and the louder a flop.
            </Text>
            <View style={styles.bar}>
              <StatBar label="Hype" value={comeback.hype} color={COLORS.positive} />
            </View>
          </Card>
        </>
      ) : null}

      {/* ─── Eras ─── */}
      <RuleLabel color={era?.color ?? COLORS.primary}>ERAS</RuleLabel>
      {era ? (
        <Card accent={era.color}>
          <View style={styles.row}>
            <ArtistPortrait size={44} height={52} shape="rounded" radius={12} aesthetic={era.aesthetic} color={era.color} />
            <View style={styles.flex}>
              <Text variant="heading">{`${era.name} era`}</Text>
              <Text variant="caption" muted style={styles.small}>
                {`${getAesthetic(era.aesthetic)?.label ?? era.aesthetic} · ${getPersona(era.persona).label} · since ${formatDate(era.startedWeek)} · ${era.trackIds.length} song${era.trackIds.length === 1 ? '' : 's'}`}
              </Text>
            </View>
          </View>
        </Card>
      ) : (
        <Text variant="caption" muted center style={styles.lead}>
          No era yet. An era is a look, a color and a persona, and it moves your numbers.
        </Text>
      )}
      <Button label={era ? 'Start a new era' : 'Start your first era'} icon="color-palette" variant="secondary" onPress={() => router.push('/era-modal')} />
      {pastEras.length > 0 ? (
        <View style={styles.log}>
          {pastEras.map((e) => (
            <View key={e.id} style={styles.logRow}>
              <ArtistPortrait size={24} aesthetic={e.aesthetic} synthetic color={e.color} />
              <View style={[styles.miniSwatch, { backgroundColor: e.color }]} />
              <Text variant="caption" style={styles.flex}>
                {`${e.name} era`}
              </Text>
              <Text variant="caption" muted>
                {`${shortDate(e.startedWeek)}–${shortDate(e.endedWeek ?? week)} · ${e.peak ? `peak #${e.peak}` : 'no chart'}`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* ─── The life challenge (picked in Story · Bloodline) ─── */}
      <RuleLabel color={challengeDef?.color ?? COLORS.accent}>LIFE CHALLENGE</RuleLabel>
      {challengeDef && challenge ? (
        <Card accent={challengeDef.color} onPress={() => router.push({ pathname: '/story-modal', params: { zoom: 'bloodline' } })}>
          <Text variant="subheading">{challengeDef.title}</Text>
          {challengeDef.steps.map((step, i) => (
            <View key={step.label} style={styles.logRow}>
              <Ionicons name={challenge.done[i] ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={challenge.done[i] ? COLORS.positive : COLORS.textMuted} />
              <Text variant="caption" color={challenge.done[i] ? COLORS.text : COLORS.textSecondary}>
                {step.label}
              </Text>
            </View>
          ))}
        </Card>
      ) : (
        <Button
          label="Pick a life challenge"
          icon="flag"
          variant="ghost"
          fullWidth
          onPress={() => router.push({ pathname: '/story-modal', params: { zoom: 'bloodline' } })}
        />
      )}

      <SettingsSheet visible={showSettings} onClose={() => setShowSettings(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  lead: { marginBottom: SPACING.md },
  small: { marginTop: 3, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  gear: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profile: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md },
  vibes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: withAlpha(COLORS.gold, 0.4),
    backgroundColor: withAlpha(COLORS.gold, 0.08),
  },
  vibesLabel: { fontSize: 8.5, letterSpacing: 1 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md },
  dotIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  log: { marginTop: SPACING.md, gap: 6 },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: 4 },
  vitals: { marginTop: SPACING.lg },
  trait: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  traitHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  bar: { marginTop: SPACING.md },
  miniSwatch: { width: 12, height: 12, borderRadius: 4 },
});
