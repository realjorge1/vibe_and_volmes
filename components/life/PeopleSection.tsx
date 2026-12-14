import { useState } from 'react';
import { Avatar as PhoneAvatar } from '../phone/Avatar';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePeopleStore } from '../../store/peopleStore';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { INTERACTIONS } from '../../data/life/interactions';
import {
  capitalize,
  childAge,
  interactionAvailability,
  isEstranged,
} from '../../systems/life/peopleEngine';
import { currentAge } from '../../systems/life/lifeContext';
import { playerInteract } from '../../systems/simulation/playerActions';
import { effectTier, effectTone, statSnapshot } from '../../systems/events/effects';
import { playReaction } from '../../audio/sfx/sfx';
import { hireStaff, letGo, openPositions } from '../../systems/team/teamActions';
import { STAFF_ROLES, getStaffRole, getTemperament } from '../../data/team/staff';
import { FAME_LEVELS, STAT_LABELS } from '../../constants/gameConfig';
import { getFameLevelNumber, formatFanCount } from '../../utils/statHelpers';
import { formatMoney } from '../../utils/formatters';
import type { Person, PersonRole } from '../../types/people';
import type { EventConsequence } from '../../types/events';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { Rail } from '../game/Rail';
import type { GameToast } from '../game/ResultPanel';
import { COLORS, RADIUS, SPACING, shade } from '../../constants/theme';

type Glyph = keyof typeof Ionicons.glyphMap;

const FACE = 68;

const GROUPS: { label: string; roles: PersonRole[]; color: string }[] = [
  { label: 'Family', roles: ['parent', 'sibling'], color: COLORS.accent },
  { label: 'Love', roles: ['partner', 'ex'], color: '#FF7EBD' },
  { label: 'Kids', roles: ['child'], color: COLORS.gold },
  { label: 'Friends', roles: ['friend'], color: COLORS.positive },
  { label: 'Team', roles: ['manager', 'producer', 'publicist', 'stylist', 'agent'], color: COLORS.primary },
];

const BOND_LABEL = { dating: 'Dating', engaged: 'Engaged', married: 'Married' } as const;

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

function affinityColor(a: number): string {
  if (a <= -20) return COLORS.negative;
  if (a >= 40) return COLORS.positive;
  return COLORS.warning;
}

/** Who they are to the artist, in a word. */
function roleLine(p: Person): string {
  return capitalize(p.title.replace(/^your /, ''));
}

/** The longer line once they're picked. */
function detailLine(p: Person, week: number): string {
  const parts = [roleLine(p)];
  if (p.salary !== undefined) {
    parts.push(getTemperament(p.temperament).label, `${formatMoney(p.salary)}/wk`);
  }
  if (p.bond) parts.push(BOND_LABEL[p.bond]);
  if (p.role === 'child') parts.push(`Age ${childAge(p, week)}`);
  if (p.npcId) parts.push('In the industry');
  if (isEstranged(p)) parts.push('Estranged');
  return parts.join(' · ');
}

function Face({ name, color, dim, face, picked }: { name: string; color: string; dim: boolean; face?: string; picked: boolean }) {
  const base = dim ? '#3B4258' : color;
  return (
    <View style={[styles.faceFrame, picked && styles.faceFramePicked]}>
      {face ? (
        // Someone met online keeps the face from their profile.
        <View style={dim ? styles.dimFace : undefined}>
          <PhoneAvatar id={face} name={name} size={FACE} />
        </View>
      ) : (
        <View style={styles.letter}>
          <LinearGradient
            colors={[shade(base, 0.1), shade(base, -0.55)]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.letterRound]}
          />
          <Text style={styles.letterText}>{name.trim()[0]?.toUpperCase() ?? '?'}</Text>
        </View>
      )}
    </View>
  );
}

function PersonCard({ person, color, picked, onPress }: { person: Person; color: string; picked: boolean; onPress: () => void }) {
  const estranged = isEstranged(person);
  const bond = Math.round(((person.affinity + 100) / 200) * 100);
  return (
    <Pressable onPress={onPress} style={styles.person} accessibilityRole="button" accessibilityLabel={`${person.name}, ${roleLine(person)}`}>
      <Face name={person.name} color={color} dim={estranged} face={person.face} picked={picked} />
      <Text variant="subheading" center numberOfLines={1} color={estranged ? COLORS.textMuted : COLORS.text} style={styles.personName}>
        {person.name.split(' ')[0]}
      </Text>
      <Text variant="caption" color={COLORS.textMuted} center numberOfLines={1}>
        {roleLine(person)}
      </Text>
      <View style={styles.bond}>
        <View style={[styles.bondFill, { width: `${bond}%`, backgroundColor: affinityColor(person.affinity) }]} />
      </View>
    </Pressable>
  );
}

/** A plain action plate: an icon and what it does. Dim when it can't be done now. */
function ActionPlate({ icon, label, off, onPress }: { icon: string; label: string; off?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.plateCell} accessibilityRole="button" accessibilityLabel={label}>
      {({ pressed }) => (
        <View style={[styles.plate, pressed && styles.platePressed, off && styles.plateOff]}>
          <Ionicons name={icon as Glyph} size={15} color={off ? COLORS.textMuted : COLORS.textSecondary} />
          <Text variant="caption" weight="semibold" color={off ? COLORS.textMuted : COLORS.text} numberOfLines={2} style={styles.plateText}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * Life · People: the artist's circle, a row of faces per group. Tap someone
 * and what you can do with them opens under their row. One interaction per
 * person per week, and every result lands in the Deck like everything else.
 */
export function PeopleSection({ onToast }: { onToast: (t: GameToast | null) => void }) {
  const people = usePeopleStore((s) => s.people);
  const pendingBirth = usePeopleStore((s) => s.pendingBirth);
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const gifted = usePeopleStore((s) => s.giftedIn(week));

  const [open, setOpen] = useState<string | null>(null);
  const [hiring, setHiring] = useState<string | null>(null);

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

  const interact = (p: Person, interactionId: string) => {
    const before = statSnapshot();
    const res = playerInteract(p.id, interactionId);
    if (res.ok) {
      const after = statSnapshot();
      playReaction(effectTone(before, after), effectTier(before, after));
    }
    if (!res.ok) {
      onToast({ line: res.reason, warn: true });
      return;
    }
    setOpen(null);
    onToast({
      label: p.name,
      line: res.result.line,
      effects: effectChips(res.result.consequences, res.result.affinityDelta),
      posted: res.posted,
    });
  };

  return (
    <View>
      {pendingBirth ? (
        <Text variant="body" color={COLORS.gold} center style={styles.birth}>
          {pendingBirth.dueWeek - week <= 1
            ? 'A baby is on the way. Any day now.'
            : `A baby is on the way. Due in ${pendingBirth.dueWeek - week} months.`}
        </Text>
      ) : null}

      {GROUPS.map((group) => {
        const members = people.filter((p) => group.roles.includes(p.role));
        if (members.length === 0) return null;
        const picked = members.find((p) => p.id === open) ?? null;
        return (
          <Rail
            key={group.label}
            title={group.label}
            footer={
              picked ? (
                <View style={styles.panel}>
                  <Text variant="heading">{picked.name}</Text>
                  <Text variant="caption" color={COLORS.textSecondary} style={styles.panelSub}>
                    {detailLine(picked, week)}
                  </Text>
                  <View style={styles.plates}>
                    {INTERACTIONS.filter((i) => i.roles.includes(picked.role)).map((i) => {
                      const av = interactionAvailability(i, picked, ctx);
                      return (
                        <ActionPlate
                          key={i.id}
                          icon={i.icon}
                          label={`${i.label}${i.moneyCost ? ` · ${formatMoney(i.moneyCost)}` : ''}`}
                          off={!av.ok}
                          onPress={() => (av.ok ? interact(picked, i.id) : onToast({ line: av.reason, warn: true }))}
                        />
                      );
                    })}
                    {getStaffRole(picked.role) ? (
                      <ActionPlate
                        icon="exit"
                        label={`Let go · saves ${formatMoney(picked.salary ?? 0)}/wk`}
                        onPress={() => {
                          letGo(picked.id);
                          setOpen(null);
                        }}
                      />
                    ) : null}
                  </View>
                </View>
              ) : null
            }
          >
            {members.map((p) => (
              <PersonCard
                key={p.id}
                person={p}
                color={group.color}
                picked={open === p.id}
                onPress={() => setOpen(open === p.id ? null : p.id)}
              />
            ))}
          </Rail>
        );
      })}

      <HireTeam
        fame={getFameLevelNumber(player.stats.fans)}
        money={player.money}
        open={hiring}
        onToggle={(role) => setHiring(hiring === role ? null : role)}
        onToast={onToast}
        onHired={() => setHiring(null)}
      />
    </View>
  );
}

/**
 * The open jobs on the team: each role the artist can hire and doesn't have.
 * Tap a role and this week's two people who'd take it open under the row.
 * Hidden until the first job opens.
 */
function HireTeam({
  fame,
  money,
  open,
  onToggle,
  onToast,
  onHired,
}: {
  fame: number;
  money: number;
  open: string | null;
  onToggle: (role: string) => void;
  onToast: (t: GameToast | null) => void;
  onHired: () => void;
}) {
  const positions = openPositions();
  const next = STAFF_ROLES.filter((r) => fame < r.minFame).sort((a, b) => a.minFame - b.minFame)[0];
  if (positions.length === 0 && !next) return null;
  const nextLine = next ? `A ${next.label.toLowerCase()} worth hiring takes your calls at ${FAME_LEVELS[next.minFame].label}.` : null;
  if (positions.length === 0) {
    return (
      <Text variant="caption" color={COLORS.textMuted} center style={styles.nextHire}>
        {nextLine}
      </Text>
    );
  }
  const picked = positions.find((p) => p.role === open) ?? null;
  const def = picked ? getStaffRole(picked.role) : null;
  return (
    <Rail
      title="Hire a team"
      footer={
        <>
          {picked && def ? (
            <View style={styles.panel}>
              <Text variant="heading">{def.label}</Text>
              <Text variant="caption" color={COLORS.textSecondary} style={styles.panelSub}>
                {def.blurb}
              </Text>
              <View style={styles.candidates}>
                {picked.candidates.map((c) => {
                  const t = getTemperament(c.temperament);
                  return (
                    <View key={c.name} style={styles.candidate}>
                      <View style={styles.flex}>
                        <Text variant="subheading">{c.name}</Text>
                        <Text variant="caption" color={COLORS.textSecondary}>
                          {`${t.label} · Skill ${c.skill} · ${formatMoney(c.salary)}/wk`}
                        </Text>
                      </View>
                      <Button
                        label="Hire"
                        variant="secondary"
                        disabled={money < c.salary}
                        onPress={() => {
                          const r = hireStaff(c);
                          if (r.ok) {
                            onToast(null);
                            onHired();
                          } else onToast({ line: r.reason, warn: true });
                        }}
                      />
                    </View>
                  );
                })}
              </View>
              <Text variant="caption" color={COLORS.textMuted} style={styles.panelSub}>
                {def.perks.join(' · ')}
              </Text>
            </View>
          ) : null}
          {nextLine ? (
            <Text variant="caption" color={COLORS.textMuted} center style={styles.nextHireInline}>
              {nextLine}
            </Text>
          ) : null}
        </>
      }
    >
      {positions.map(({ role }) => {
        const d = getStaffRole(role)!;
        const on = open === role;
        return (
          <Pressable key={role} onPress={() => onToggle(role)} style={styles.person} accessibilityRole="button" accessibilityLabel={`Hire a ${d.label}`}>
            <View style={[styles.faceFrame, on && styles.faceFramePicked]}>
              <View style={styles.roleCircle}>
                <Ionicons name={d.icon as Glyph} size={26} color={d.color} />
              </View>
            </View>
            <Text variant="subheading" center numberOfLines={1} style={styles.personName}>
              {d.label}
            </Text>
          </Pressable>
        );
      })}
    </Rail>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  birth: { marginBottom: SPACING.lg },
  person: { width: FACE + 26, alignItems: 'center' },
  personName: { marginTop: SPACING.sm },
  faceFrame: { padding: 3, borderRadius: (FACE + 10) / 2, borderWidth: 2, borderColor: 'transparent' },
  faceFramePicked: { borderColor: '#FFFFFF' },
  dimFace: { opacity: 0.45 },
  letter: { width: FACE, height: FACE, borderRadius: FACE / 2, alignItems: 'center', justifyContent: 'center' },
  letterRound: { borderRadius: FACE / 2 },
  letterText: { color: '#FFFFFF', fontSize: 26, lineHeight: 32 },
  roleCircle: {
    width: FACE,
    height: FACE,
    borderRadius: FACE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface2,
  },
  bond: { width: 44, height: 3, marginTop: SPACING.sm, borderRadius: 2, backgroundColor: COLORS.surface2, overflow: 'hidden' },
  bondFill: { height: 3, borderRadius: 2 },
  panel: { marginTop: SPACING.base, padding: SPACING.base, borderRadius: RADIUS.md, backgroundColor: COLORS.surface },
  panelSub: { marginTop: 2 },
  plates: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.md },
  plateCell: { width: '48.5%' },
  plate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 46,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.sm + 2,
    backgroundColor: COLORS.surface2,
  },
  platePressed: { backgroundColor: COLORS.surface3 },
  plateOff: { backgroundColor: COLORS.surface },
  plateText: { flex: 1 },
  candidates: { gap: SPACING.md, marginTop: SPACING.md },
  candidate: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  nextHire: { marginBottom: SPACING.xl },
  nextHireInline: { marginTop: SPACING.base },
});
