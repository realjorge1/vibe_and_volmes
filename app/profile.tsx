import { useMemo, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useIdentityStore } from '../store/identityStore';
import { useProgressionStore } from '../store/progressionStore';
import { useMusicStore } from '../store/musicStore';
import { usePremiumStore } from '../store/premiumStore';
import { useCalendarStore } from '../store/calendarStore';
import { useCondition } from '../hooks/useCondition';
import { getTrait } from '../data/identity/traits';
import { getDream } from '../data/identity/dreams';
import { getAesthetic, getPersona } from '../data/eras/eraStyles';
import { getScenario } from '../data/meta/scenarios';
import { getChallenge } from '../data/meta/challenges';
import { ACHIEVEMENTS } from '../data/progression/achievements';
import { fighterFor } from '../data/roster';
import { traitsFromTags } from '../systems/identity/traitTags';
import { chooseDream } from '../systems/identity/identityTick';
import { personalityPending } from '../systems/identity/personality';
import { weeksLeft } from '../systems/identity/wantsEngine';
import { saveProgress } from '../systems/persistence';
import { ageAtWeek, lifeStageForAge } from '../systems/life/age';
import { playerAccount } from '../systems/social/playerAccount';
import { pickPhoto } from '../systems/visuals/photoIndex';
import { slotLabel } from '../systems/calendar/festivalEngine';
import { levelInfo } from '../constants/progression';
import { STAT_LABELS } from '../constants/gameConfig';
import { formatDate, genreLabel, shortDate } from '../utils/formatters';
import { Page } from '../components/kit/Page';
import { AvatarRing } from '../components/kit/AvatarRing';
import { ActionRow } from '../components/kit/ActionRow';
import { SectionHeader } from '../components/kit/SectionHeader';
import { GlossIcon, Icon } from '../components/kit/Icon';
import { Pill } from '../components/kit/Bits';
import { Photo } from '../components/visuals/Photo';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Grid } from '../components/ui/Grid';
import { StatBar } from '../components/ui/StatBar';
import { Hint } from '../components/ui/Hint';
import { PowerBars } from '../components/game/PowerBars';
import { Tile3D } from '../components/fx/Tile3D';
import { TraitPicker } from '../components/identity/TraitPicker';
import { WeeklyChallengeCard } from '../components/identity/WeeklyChallenge';
import { FameDisplay } from '../components/home/FameDisplay';
import { QuickStats } from '../components/home/QuickStats';
import { ArtistPortrait } from '../components/look/ArtistPortrait';
import { BadgesSection } from '../components/empire/BadgesSection';
import { PlaqueWall } from '../components/stardom/PlaqueWall';
import { COLORS, FONTS, GUTTER, RADIUS, SPACING, withAlpha } from '../constants/theme';
import type { WantOutcome } from '../types/identity';
import type { Achievement } from '../types/progression';

type Tab = 'about' | 'achievements' | 'awards';

const TABS: { key: Tab; label: string }[] = [
  { key: 'about', label: 'About' },
  { key: 'achievements', label: 'Achievements' },
  { key: 'awards', label: 'Awards' },
];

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

const TIER_RANK: Record<Achievement['tier'], number> = { legendary: 4, gold: 3, silver: 2, bronze: 1 };
const TIER_BADGE: Record<Achievement['tier'], { icon: string; color: string }> = {
  legendary: { icon: 'star', color: COLORS.gold },
  gold: { icon: 'trophy', color: COLORS.gold },
  silver: { icon: 'diamond', color: '#6FB8FF' },
  bronze: { icon: 'medal', color: '#E0915A' },
};

/**
 * Profile: the artist. The face in its ring (the pencil changes the look),
 * the name, what they are, and three tabs: About (who they are: the dream,
 * wants and fears, vitals, skills, traits, eras), Achievements (badges and
 * plaques) and Awards (award nights and festivals).
 */
export default function Profile() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('about');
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
  const level = useProgressionStore((s) => s.level);
  const unlocked = useProgressionStore((s) => s.unlockedAchievements);
  const discography = useMusicStore((s) => s.discography);
  const activeVanity = usePremiumStore((s) => s.activeVanity);
  const awardHistory = useCalendarStore((s) => s.awardHistory);
  const festivals = useCalendarStore((s) => s.festivalHistory);
  const condition = useCondition();
  const bg = useMemo(() => pickPhoto(['crowd', 'stage', 'festival'], 'profile-backdrop', { orientation: 'landscape' }), []);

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
  const verified = activeVanity === 'vanity-verified' || playerAccount(player, 'chirper', discography).account.isVerified;
  const best = ACHIEVEMENTS.filter((a) => unlocked.includes(a.id))
    .sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier])
    .slice(0, 3);
  const wins = awardHistory.filter((a) => a.won);

  const pick = (id: string) => {
    if (chooseDream(id)) saveProgress();
  };

  return (
    <Page title="Profile" actions={[{ icon: 'settings', label: 'Settings', onPress: () => router.push('/settings') }]}>
      {/* The artist, over the crowd. */}
      <View style={styles.top}>
        <View style={styles.backdrop}>
          <Photo photo={bg} style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(18,14,36,0.35)', 'rgba(18,14,36,0.6)', 'rgba(18,14,36,0)']}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient colors={['rgba(18,14,36,0)', 'rgba(18,14,36,1)']} locations={[0.5, 1]} style={StyleSheet.absoluteFill} />
        </View>
        <AvatarRing size={118} onEdit={() => router.push('/edit-profile')} />
        <View style={styles.nameRow}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.name}>
            {player.artistName}
          </Text>
          {verified ? <Icon name="checkmark-circle" size={22} color={COLORS.accent} /> : null}
        </View>
        <Text numberOfLines={1} style={styles.role}>
          {`${genreLabel(player.genre)} Artist · ${levelInfo(level).title}`}
        </Text>
        <Text numberOfLines={1} style={styles.meta}>
          {`${player.realName} · ${age} · ${stage.label}${scenario && scenario.id !== 'classic' ? ` · ${scenario.label}` : ''}`}
        </Text>
        <Pill label={condition.word.charAt(0) + condition.word.slice(1).toLowerCase()} color={condition.tone === 'bad' ? COLORS.negative : condition.tone === 'good' ? COLORS.gold : COLORS.primaryLight} style={styles.condition} />
        <Button label="Edit Profile" variant="brand" onPress={() => router.push('/edit-profile')} style={styles.edit} />
      </View>

      {/* About | Achievements | Awards */}
      <View style={styles.tabs}>
        {TABS.map((t, i) => (
          <View key={t.key} style={styles.tabCell}>
            {i > 0 ? <View style={styles.tabRule} /> : null}
            <Pressable onPress={() => setTab(t.key)} hitSlop={8} accessibilityRole="tab" accessibilityState={{ selected: tab === t.key }} style={styles.tab}>
              <Text style={[styles.tabText, tab === t.key && styles.tabOn]}>{t.label}</Text>
            </Pressable>
          </View>
        ))}
      </View>

      {tab === 'about' ? (
        <>
          {/* The best three things this career has earned. */}
          <View style={styles.badges}>
            {[0, 1, 2].map((i) => {
              const a = best[i];
              const look = a ? TIER_BADGE[a.tier] : null;
              return (
                <View key={i} style={styles.badge}>
                  <GlossIcon name={look?.icon ?? 'lock-closed'} size={40} color={look?.color ?? '#5A5478'} />
                  <Text numberOfLines={2} center style={[styles.badgeText, !a && styles.badgeOff]}>
                    {a ? a.name : 'Locked'}
                  </Text>
                </View>
              );
            })}
          </View>

          <Hint screen="you" />

          {pending ? <TraitPicker /> : null}
          <WeeklyChallengeCard />

          {dreamOffer ? (
            <>
              <SectionHeader title="Choose Your Dream" />
              <Text variant="caption" color={COLORS.textSecondary} style={styles.lead}>
                One big thing for this stretch of your life. It holds until it comes true or the years move on.
              </Text>
              {dreamOffer.options.map((id) => {
                const d = getDream(id);
                if (!d) return null;
                return <ActionRow key={id} icon={d.icon} color={d.color} iconStyle="tile" title={d.label} sub={d.blurb} onPress={() => pick(id)} />;
              })}
            </>
          ) : dreamDef ? (
            <>
              <SectionHeader title="The Dream" />
              <ActionRow icon={dreamDef.icon} color={dreamDef.color} iconStyle="tile" tint title={dreamDef.label} sub={dreamDef.blurb} />
            </>
          ) : null}
          {fulfilled.length > 0 ? (
            <Text variant="caption" color={COLORS.gold} center style={styles.small}>
              {`Dreams come true: ${fulfilled.map((d) => d.label).join(' · ')}`}
            </Text>
          ) : null}

          <SectionHeader title="Wants & Fears" meta={wants.length > 0 ? `${wants.length}` : undefined} />
          {wants.length === 0 ? (
            <Text variant="caption" color={COLORS.textSecondary}>
              New ones arrive when the month turns.
            </Text>
          ) : (
            wants.map((w) => {
              const fear = w.kind === 'fear';
              const left = weeksLeft(w, week);
              return (
                <ActionRow
                  key={w.uid}
                  icon={w.icon}
                  color={fear ? COLORS.negative : COLORS.positive}
                  iconStyle="circle"
                  title={w.text}
                  sub={fear ? 'Fear' : 'Want'}
                  value={left === 0 ? 'this month' : `${left} mo`}
                />
              );
            })
          )}
          {wantLog.length > 0 ? (
            <View style={styles.log}>
              {wantLog.slice(0, 5).map((w, i) => {
                const o = OUTCOME[w.outcome];
                return (
                  <View key={`${w.week}-${i}`} style={styles.logRow}>
                    <Icon name={o.icon} size={14} color={o.color} />
                    <Text variant="caption" color={COLORS.textSecondary} style={styles.flex} numberOfLines={1}>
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

          <SectionHeader title="Vitals" />
          <FameDisplay fans={player.stats.fans} reputation={player.stats.reputation} />
          <View style={styles.vitals}>
            <QuickStats stats={player.stats} />
          </View>

          <SectionHeader title="Skills" />
          <View style={styles.card}>
            <PowerBars
              powers={SKILLS.map((key) => ({
                label: STAT_LABELS[key],
                value: player.stats[key as keyof typeof player.stats] as number,
                color: fighterFor(player.archetype)?.color ?? COLORS.primary,
              }))}
              labelWidth={118}
            />
          </View>

          <SectionHeader title="Traits" meta={`${traits.length}`} />
          {traits.length === 0 ? (
            <Text variant="caption" color={COLORS.textSecondary}>
              No traits yet. Live a little: they are earned.
            </Text>
          ) : (
            <Grid columns={2} gap={SPACING.sm}>
              {traits.map((t) => (
                <View key={t.id} style={[styles.trait, { borderColor: withAlpha(t.color, 0.35) }]}>
                  <View style={styles.traitHead}>
                    <Tile3D icon={t.icon} color={t.color} size={30} />
                    <Text variant="subheading" color={t.color} style={styles.flex} numberOfLines={1}>
                      {t.label}
                    </Text>
                  </View>
                  <Text variant="caption" color={COLORS.textSecondary} style={styles.small}>
                    {t.blurb}
                  </Text>
                  <Text variant="caption" color={COLORS.text} style={styles.small}>
                    {t.perks.join(' · ')}
                  </Text>
                </View>
              ))}
            </Grid>
          )}

          {comeback ? (
            <>
              <SectionHeader title="The Comeback" />
              <Card accent={COLORS.positive}>
                <Text variant="body">Your next release is the comeback record. The longer the wait, the bigger the hype, and the louder a flop.</Text>
                <View style={styles.bar}>
                  <StatBar label="Hype" value={comeback.hype} color={COLORS.positive} />
                </View>
              </Card>
            </>
          ) : null}

          <SectionHeader title="Eras" />
          {era ? (
            <ActionRow
              left={<ArtistPortrait size={44} height={52} shape="rounded" radius={12} aesthetic={era.aesthetic} color={era.color} />}
              title={`${era.name} era`}
              sub={`${getAesthetic(era.aesthetic)?.label ?? era.aesthetic} · ${getPersona(era.persona).label} · since ${formatDate(era.startedWeek)} · ${era.trackIds.length} song${era.trackIds.length === 1 ? '' : 's'}`}
              tint
              color={era.color}
            />
          ) : (
            <Text variant="caption" color={COLORS.textSecondary} style={styles.lead}>
              No era yet. An era is a look, a color and a persona, and it moves your numbers.
            </Text>
          )}
          <Button label={era ? 'Start a new era' : 'Start your first era'} icon="color-palette" variant="secondary" onPress={() => router.push('/era-modal')} />
          {pastEras.length > 0 ? (
            <View style={styles.log}>
              {pastEras.map((e) => (
                <View key={e.id} style={styles.logRow}>
                  <ArtistPortrait size={24} aesthetic={e.aesthetic} synthetic color={e.color} />
                  <View style={[styles.swatch, { backgroundColor: e.color }]} />
                  <Text variant="caption" style={styles.flex}>
                    {`${e.name} era`}
                  </Text>
                  <Text variant="caption" color={COLORS.textSecondary}>
                    {`${shortDate(e.startedWeek)}–${shortDate(e.endedWeek ?? week)} · ${e.peak ? `peak #${e.peak}` : 'no chart'}`}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <SectionHeader title="Life Challenge" />
          {challengeDef && challenge ? (
            <Card accent={challengeDef.color} onPress={() => router.push({ pathname: '/story-modal', params: { zoom: 'bloodline' } })}>
              <Text variant="subheading">{challengeDef.title}</Text>
              {challengeDef.steps.map((step, i) => (
                <View key={step.label} style={styles.logRow}>
                  <Icon name={challenge.done[i] ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={challenge.done[i] ? COLORS.positive : COLORS.textMuted} />
                  <Text variant="caption" color={challenge.done[i] ? COLORS.text : COLORS.textSecondary}>
                    {step.label}
                  </Text>
                </View>
              ))}
            </Card>
          ) : (
            <ActionRow icon="flag" color={COLORS.accent} iconStyle="tile" title="Pick a life challenge" sub="A goal for this whole life, in Your Story" onPress={() => router.push({ pathname: '/story-modal', params: { zoom: 'bloodline' } })} />
          )}
        </>
      ) : null}

      {tab === 'achievements' ? (
        <>
          <BadgesSection />
          {discography.length > 0 ? <PlaqueWall /> : null}
        </>
      ) : null}

      {tab === 'awards' ? (
        <>
          <View style={styles.badges}>
            <View style={styles.badge}>
              <GlossIcon name="trophy" size={40} color={COLORS.gold} />
              <Text center style={styles.badgeText}>{`${wins.length} won`}</Text>
            </View>
            <View style={styles.badge}>
              <GlossIcon name="ribbon" size={40} color={COLORS.primaryLight} />
              <Text center style={styles.badgeText}>{`${awardHistory.length} nominations`}</Text>
            </View>
            <View style={styles.badge}>
              <GlossIcon name="mci:party-popper" size={40} color="#FF8A3D" />
              <Text center style={styles.badgeText}>{`${festivals.length} festivals`}</Text>
            </View>
          </View>
          {awardHistory.length === 0 && festivals.length === 0 ? (
            <Text variant="body" color={COLORS.textSecondary} center style={styles.emptyAwards}>
              No nights yet. Award season and the festival come round every year: Events shows when.
            </Text>
          ) : null}
          {awardHistory.length > 0 ? <SectionHeader title="Award Nights" /> : null}
          {[...awardHistory].reverse().map((a, i) => (
            <ActionRow
              key={`${a.year}-${a.category}-${i}`}
              left={<GlossIcon name={a.won ? 'trophy' : 'ribbon'} size={30} color={a.won ? COLORS.gold : COLORS.neutral} pad={0.12} />}
              title={a.label}
              sub={`Year ${a.year}${a.work ? ` · "${a.work}"` : ''}`}
              value={a.won ? 'Won' : 'Nominated'}
              valueColor={a.won ? COLORS.gold : undefined}
            />
          ))}
          {festivals.length > 0 ? <SectionHeader title="Festivals" /> : null}
          {[...festivals].reverse().map((f) => (
            <ActionRow
              key={`f-${f.year}`}
              left={<GlossIcon name="mci:party-popper" size={30} color="#FF8A3D" pad={0.12} />}
              title={f.name}
              sub={`Year ${f.year} · ${slotLabel(f.slot)}`}
              value={`${f.score}/100`}
            />
          ))}
          <Button label="Open the Trophy Room" icon="trophy" variant="brand" onPress={() => router.push('/trophies')} style={styles.calendar} />
          <Button label="See the calendar" icon="calendar" variant="secondary" onPress={() => router.push('/events')} style={styles.calendar} />
        </>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { alignItems: 'center', paddingTop: SPACING.lg, marginHorizontal: -GUTTER, paddingHorizontal: GUTTER },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, height: 210 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md },
  name: { flexShrink: 1, color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 27, lineHeight: 33, letterSpacing: -0.7 },
  role: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 14.5, lineHeight: 20, marginTop: 2 },
  meta: { color: COLORS.textMuted, fontFamily: FONTS.families.body['400'], fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  condition: { alignSelf: 'center', marginTop: SPACING.sm },
  edit: { marginTop: SPACING.md, minWidth: '52%' },
  tabs: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.base },
  tabCell: { flexDirection: 'row', alignItems: 'center' },
  tabRule: { width: 1, height: 16, backgroundColor: COLORS.borderLight },
  tab: { paddingHorizontal: SPACING.base, paddingVertical: SPACING.xs },
  tabText: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 14.5, lineHeight: 20 },
  tabOn: { color: COLORS.text, fontFamily: FONTS.families.body['700'] },
  badges: { flexDirection: 'row', gap: 10, marginBottom: SPACING.sm },
  badge: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: SPACING.md,
    paddingHorizontal: 6,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  badgeText: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 12.5, lineHeight: 16 },
  badgeOff: { color: COLORS.textMuted },
  lead: { marginBottom: SPACING.md, lineHeight: 18 },
  small: { marginTop: 3, lineHeight: 17 },
  log: { marginTop: SPACING.sm, gap: 6 },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: 4 },
  vitals: { marginTop: SPACING.md },
  card: {
    padding: SPACING.base,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  trait: { borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md, backgroundColor: COLORS.surface },
  traitHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  bar: { marginTop: SPACING.md },
  swatch: { width: 12, height: 12, borderRadius: 4 },
  emptyAwards: { paddingVertical: SPACING.lg, paddingHorizontal: SPACING.md },
  calendar: { marginTop: SPACING.md },
});
