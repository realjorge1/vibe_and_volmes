import { useMemo, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { Person, PersonRole } from '../types/people';
import type { EventConsequence } from '../types/events';
import { usePeopleStore } from '../store/peopleStore';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { INTERACTIONS } from '../data/life/interactions';
import { talksWith } from '../systems/talk/talkActions';
import { STAFF_ROLES, getStaffRole, getTemperament } from '../data/team/staff';
import { FAME_LEVELS, STAT_LABELS } from '../constants/gameConfig';
import { capitalize, childAge, interactionAvailability, isEstranged } from '../systems/life/peopleEngine';
import { currentAge } from '../systems/life/lifeContext';
import { playerInteract } from '../systems/simulation/playerActions';
import { hireStaff, letGo, openPositions } from '../systems/team/teamActions';
import { effectTier, effectTone, statSnapshot } from '../systems/events/effects';
import { playReaction } from '../audio/sfx/sfx';
import { personPhoto } from '../systems/visuals/personFace';
import { getFameLevelNumber, formatFanCount } from '../utils/statHelpers';
import { formatMoney } from '../utils/formatters';
import { Page } from '../components/kit/Page';
import { Sheet } from '../components/kit/Bits';
import { ActionRow } from '../components/kit/ActionRow';
import { SectionHeader } from '../components/kit/SectionHeader';
import { Icon } from '../components/kit/Icon';
import { SegmentedControl, type Segment } from '../components/ui/SegmentedControl';
import { Button } from '../components/ui/Button';
import { Text } from '../components/ui/Typography';
import { Photo } from '../components/visuals/Photo';
import { COLORS, FONTS, RADIUS, SPACING, shade } from '../constants/theme';

type Tab = 'friends' | 'romance' | 'family' | 'team';

const SEGMENTS: readonly Segment<Tab>[] = [
  { key: 'friends', label: 'Friends' },
  { key: 'romance', label: 'Romance' },
  { key: 'family', label: 'Family' },
  { key: 'team', label: 'Team' },
];

const ROLES: Record<Tab, PersonRole[]> = {
  friends: ['friend'],
  romance: ['partner', 'ex'],
  family: ['parent', 'sibling', 'child'],
  team: ['manager', 'producer', 'publicist', 'stylist', 'agent'],
};

const TINT: Record<Tab, string> = {
  friends: COLORS.positive,
  romance: '#FF5C8A',
  family: COLORS.accent,
  team: COLORS.primary,
};

const BOND_LABEL = { dating: 'Dating', engaged: 'Engaged', married: 'Married' } as const;

/** 0..100: how close they are, from affinity (-100..100). */
const bondOf = (p: Person) => Math.round(((p.affinity + 100) / 200) * 100);

function effectChips(c: EventConsequence, affinity: number): string[] {
  const chips: string[] = [];
  if (affinity) chips.push(`Bond ${affinity > 0 ? '+' : '−'}${Math.abs(affinity)}`);
  if (c.fansDelta) chips.push(`${c.fansDelta > 0 ? '+' : '−'}${formatFanCount(Math.abs(c.fansDelta))} fans`);
  if (c.moneyDelta) chips.push(`${c.moneyDelta > 0 ? '+' : '−'}${formatMoney(Math.abs(c.moneyDelta))}`);
  for (const s of c.statChanges ?? []) {
    if (s.delta) chips.push(`${STAT_LABELS[s.stat] ?? s.stat} ${s.delta > 0 ? '+' : '−'}${Math.abs(s.delta)}`);
  }
  return chips;
}

/** Who they are to the artist, in a word. */
function roleLine(p: Person): string {
  return capitalize(p.title.replace(/^your /, ''));
}

function detailLine(p: Person, week: number): string {
  const parts = [roleLine(p)];
  if (p.salary !== undefined) parts.push(getTemperament(p.temperament).label, `${formatMoney(p.salary)}/mo`);
  if (p.bond) parts.push(BOND_LABEL[p.bond]);
  if (p.role === 'child') parts.push(`Age ${childAge(p, week)}`);
  if (p.npcId) parts.push('In the industry');
  if (isEstranged(p)) parts.push('Estranged');
  return parts.join(' · ');
}

interface Result {
  name: string;
  line: string;
  chips: string[];
  warn?: boolean;
}

/**
 * Relationships: the people in the artist's life as photo cards, with how
 * close they are. Friends, romance, family and the team the artist pays.
 * Tap someone to spend time with them (one thing per person a month).
 */
export default function Relationships() {
  const people = usePeopleStore((s) => s.people);
  const pendingBirth = usePeopleStore((s) => s.pendingBirth);
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const gifted = usePeopleStore((s) => s.giftedIn(week));
  const [tab, setTab] = useState<Tab>('friends');
  const [open, setOpen] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [hiring, setHiring] = useState<string | null>(null);
  const router = useRouter();

  const shown = useMemo(() => people.filter((p) => ROLES[tab].includes(p.role)), [people, tab]);
  const age = currentAge();
  if (!player || age === null) return null;

  const ctx = {
    week,
    age,
    energy: player.stats.energy,
    money: player.money,
    giftedThisWeek: gifted,
    expecting: pendingBirth !== null,
  };
  const person = people.find((p) => p.id === open) ?? null;
  // The conversations written for whoever is open in the sheet.
  const talks = person ? talksWith(person) : [];

  const interact = (p: Person, interactionId: string) => {
    const before = statSnapshot();
    const res = playerInteract(p.id, interactionId);
    if (!res.ok) {
      setResult({ name: p.name, line: res.reason, chips: [], warn: true });
      return;
    }
    const after = statSnapshot();
    playReaction(effectTone(before, after), effectTier(before, after));
    setResult({ name: p.name, line: res.result.line, chips: effectChips(res.result.consequences, res.result.affinityDelta) });
  };

  const close = () => {
    setOpen(null);
    setResult(null);
  };

  return (
    <Page title="Relationships" actions={[{ icon: 'heart', color: '#FF5C8A', gloss: true, label: 'Relationships', onPress: () => setTab('romance') }]}>
      <SegmentedControl segments={SEGMENTS} value={tab} onChange={setTab} style={styles.tabs} />

      {pendingBirth && tab === 'family' ? (
        <Text variant="body" color={COLORS.gold} center style={styles.birth}>
          {pendingBirth.dueWeek - week <= 1 ? 'A baby is on the way. Any day now.' : `A baby is on the way. Due in ${pendingBirth.dueWeek - week} months.`}
        </Text>
      ) : null}

      {shown.length === 0 ? (
        <Text variant="body" color={COLORS.textSecondary} center style={styles.empty}>
          {tab === 'romance'
            ? 'Nobody special yet. Go out: love finds people who leave the house.'
            : tab === 'friends'
              ? 'No close friends yet. The life you live brings them in.'
              : tab === 'team'
                ? 'No team yet. Hire people as the career grows.'
                : 'No family around.'}
        </Text>
      ) : (
        <View style={styles.grid}>
          {shown.map((p) => (
            <PersonCard key={p.id} person={p} color={TINT[tab]} onPress={() => setOpen(p.id)} />
          ))}
        </View>
      )}

      {tab === 'team' ? (
        <HireTeam fame={getFameLevelNumber(player.stats.fans)} money={player.money} open={hiring} onToggle={(r) => setHiring(hiring === r ? null : r)} />
      ) : null}

      <Sheet visible={!!person} onClose={close} title={person?.name}>
        {person ? (
          <View>
            <Text variant="caption" color={COLORS.textSecondary} style={styles.detail}>
              {detailLine(person, week)}
            </Text>
            <View style={styles.bondRow}>
              <Icon name="heart" size={15} color="#FF5C8A" />
              <Text style={styles.bondText}>{`${bondOf(person)}% close`}</Text>
            </View>
            {result ? (
              <View style={[styles.result, result.warn && styles.resultWarn]}>
                <Text variant="body" color={result.warn ? COLORS.warning : COLORS.text}>
                  {result.line}
                </Text>
                {result.chips.length > 0 ? (
                  <View style={styles.chips}>
                    {result.chips.map((c) => (
                      <View key={c} style={styles.chip}>
                        <Text style={styles.chipText}>{c}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
            {/* Conversations come first: they are the thing you can lose. */}
            {talks.length > 0 ? (
              <>
                <SectionHeader title="Talk" style={styles.sheetHead} />
                {talks.map(({ script, availability }) => (
                  <ActionRow
                    key={script.id}
                    icon="chatbubbles"
                    color={COLORS.primaryLight}
                    iconStyle="tile"
                    title={script.title}
                    sub={availability.ok ? `${script.energyCost} energy · a real conversation` : availability.reason}
                    dim={!availability.ok}
                    onPress={() =>
                      availability.ok
                        ? (close(), router.push({ pathname: '/talk', params: { person: person.id, script: script.id } }))
                        : setResult({ name: person.name, line: availability.reason, chips: [], warn: true })
                    }
                  />
                ))}
              </>
            ) : null}

            <SectionHeader title="Spend Time" style={styles.sheetHead} />
            {INTERACTIONS.filter((i) => i.roles.includes(person.role)).map((i) => {
              const av = interactionAvailability(i, person, ctx);
              return (
                <ActionRow
                  key={i.id}
                  icon={i.icon}
                  color={TINT[tab]}
                  iconStyle="tile"
                  title={i.label}
                  sub={av.ok ? [i.energyCost ? `${i.energyCost} energy` : '', i.moneyCost ? formatMoney(i.moneyCost) : ''].filter(Boolean).join(' · ') || 'Free' : av.reason}
                  dim={!av.ok}
                  onPress={() => (av.ok ? interact(person, i.id) : setResult({ name: person.name, line: av.reason, chips: [], warn: true }))}
                />
              );
            })}
            {getStaffRole(person.role) ? (
              <Button
                label={`Let go · saves ${formatMoney(person.salary ?? 0)}/mo`}
                icon="exit-outline"
                variant="outline"
                fullWidth
                onPress={() => {
                  letGo(person.id);
                  close();
                }}
                style={styles.letGo}
              />
            ) : null}
          </View>
        ) : null}
      </Sheet>
    </Page>
  );
}

/** A person as a photo card: their face, first name and how close you are. */
function PersonCard({ person, color, onPress }: { person: Person; color: string; onPress: () => void }) {
  const photo = useMemo(() => personPhoto(person), [person]);
  const estranged = isEstranged(person);
  return (
    <Pressable onPress={onPress} style={styles.cell} accessibilityRole="button" accessibilityLabel={`${person.name}, ${roleLine(person)}, ${bondOf(person)} percent`}>
      {({ pressed }) => (
        <View style={[styles.card, pressed && styles.pressed]}>
          {photo ? (
            <Photo photo={photo} style={StyleSheet.absoluteFill} />
          ) : (
            <LinearGradient colors={[shade(color, 0.05), shade(color, -0.62)]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[StyleSheet.absoluteFill, styles.center]}>
              <Text style={styles.initial}>{person.name.trim()[0]?.toUpperCase() ?? '?'}</Text>
            </LinearGradient>
          )}
          <LinearGradient colors={['rgba(18,14,36,0)', 'rgba(18,14,36,0.92)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
          {estranged ? <View style={[StyleSheet.absoluteFill, styles.dim]} /> : null}
          <View style={styles.cardText}>
            <Text numberOfLines={1} style={styles.name}>
              {person.name.split(' ')[0]}
            </Text>
            <Text numberOfLines={1} style={styles.role}>
              {roleLine(person)}
            </Text>
            <View style={styles.heart}>
              <Icon name="heart" size={14} color="#FF5C8A" />
              <Text style={styles.heartText}>{`${bondOf(person)}%`}</Text>
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** The open jobs on the team; tap one to see this month's two candidates. */
function HireTeam({ fame, money, open, onToggle }: { fame: number; money: number; open: string | null; onToggle: (role: string) => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  const positions = openPositions();
  const next = STAFF_ROLES.filter((r) => fame < r.minFame).sort((a, b) => a.minFame - b.minFame)[0];
  if (positions.length === 0 && !next) return null;
  return (
    <View>
      <SectionHeader title="Hire a Team" />
      {msg ? (
        <Text variant="caption" color={COLORS.warning} style={styles.detail}>
          {msg}
        </Text>
      ) : null}
      {positions.map(({ role, candidates }) => {
        const d = getStaffRole(role)!;
        return (
          <View key={role}>
            <ActionRow icon={d.icon} color={d.color} iconStyle="tile" title={`Hire a ${d.label.toLowerCase()}`} sub={d.blurb} onPress={() => onToggle(role)} />
            {open === role
              ? candidates.map((c) => {
                  const t = getTemperament(c.temperament);
                  return (
                    <ActionRow
                      key={c.name}
                      icon="person"
                      color={d.color}
                      iconStyle="circle"
                      title={c.name}
                      sub={`${t.label} · Skill ${c.skill} · ${formatMoney(c.salary)}/mo`}
                      style={styles.candidate}
                      right={
                        <Button
                          label="Hire"
                          size="sm"
                          variant="brand"
                          disabled={money < c.salary}
                          onPress={() => {
                            const r = hireStaff(c);
                            setMsg(r.ok ? null : r.reason);
                            if (r.ok) onToggle(role);
                          }}
                        />
                      }
                    />
                  );
                })
              : null}
          </View>
        );
      })}
      {next ? (
        <Text variant="caption" color={COLORS.textMuted} center style={styles.next}>
          {`A ${next.label.toLowerCase()} worth hiring takes your calls at ${FAME_LEVELS[next.minFame].label}.`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  tabs: { marginTop: SPACING.xs, marginBottom: SPACING.base },
  birth: { marginBottom: SPACING.md },
  empty: { paddingVertical: SPACING.xl, paddingHorizontal: SPACING.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cell: { width: '48.4%' },
  card: { height: 188, borderRadius: RADIUS.lg, overflow: 'hidden', backgroundColor: COLORS.surfaceSolid },
  dim: { backgroundColor: 'rgba(18,14,36,0.55)' },
  initial: { color: 'rgba(255,255,255,0.9)', fontFamily: FONTS.families.body['800'], fontSize: 54, lineHeight: 62 },
  cardText: { position: 'absolute', left: SPACING.md, right: SPACING.md, bottom: SPACING.md },
  name: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
  role: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12, lineHeight: 16 },
  heart: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  heartText: { color: '#FF7EA5', fontFamily: FONTS.families.body['700'], fontSize: 14, lineHeight: 18 },
  detail: { marginBottom: SPACING.sm, lineHeight: 18 },
  bondRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.sm },
  bondText: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 18 },
  result: { padding: SPACING.md, borderRadius: RADIUS.md, backgroundColor: COLORS.surface2, marginVertical: SPACING.sm },
  resultWarn: { backgroundColor: 'rgba(255,179,71,0.12)' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACING.sm },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: COLORS.surface3 },
  chipText: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 12, lineHeight: 16 },
  sheetHead: { marginTop: SPACING.sm },
  letGo: { marginTop: SPACING.sm },
  candidate: { marginLeft: SPACING.lg },
  next: { marginTop: SPACING.sm },
});
