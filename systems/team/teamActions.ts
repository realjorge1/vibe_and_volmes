import type { Person, StaffRole } from '../../types/people';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { usePeopleStore } from '../../store/peopleStore';
import { usePressStore } from '../../store/pressStore';
import { useCareerStore } from '../../store/careerStore';
import { getStaffRole, getTemperament } from '../../data/team/staff';
import { getFameLevelNumber } from '../../utils/statHelpers';
import { newPersonId } from '../life/peopleEngine';
import { candidatesFor, hireableRoles, riskMultFor, staffOf, teamEffects, type StaffCandidate, type TeamEffects } from './teamEngine';
import type { RiskMult } from '../music/promo';

/**
 * The team, as the game lives it: who can be hired this week, hiring and
 * letting go (each a Deck line), payday every week out of the one economy,
 * and what the people on the payroll do for the artist.
 */

/** The tag events read to offer a choice only an artist with that staffer has. */
export function teamTag(role: StaffRole): string {
  return `team:${role}`;
}

export function liveTeamEffects(): TeamEffects {
  return teamEffects(usePeopleStore.getState().people);
}

/** Promo risk with this team behind the release (publicist, stylist). */
export function promoRiskMult(): RiskMult {
  const fx = liveTeamEffects();
  return (source) => riskMultFor(source, fx);
}

/** A small deterministic rng, so this week's candidates hold still. */
function seeded(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Who would take the job this week, for each role the artist can hire and doesn't have. */
export function openPositions(): { role: StaffRole; candidates: StaffCandidate[] }[] {
  const player = usePlayerStore.getState().player;
  if (!player) return [];
  const week = useGameStore.getState().week;
  const people = usePeopleStore.getState().people;
  return hireableRoles(getFameLevelNumber(player.stats.fans))
    .filter((role) => !staffOf(people, role))
    .map((role, i) => ({
      role,
      candidates: candidatesFor(role, player.stats.fans, seeded(week * 97 + i * 13 + player.createdAt)),
    }));
}

export type HireResult = { ok: true; person: Person } | { ok: false; reason: string };

export function hireStaff(c: StaffCandidate): HireResult {
  const player = usePlayerStore.getState().player;
  if (!player) return { ok: false, reason: 'No career in progress' };
  const def = getStaffRole(c.role);
  if (!def) return { ok: false, reason: 'Unknown role' };
  if (getFameLevelNumber(player.stats.fans) < def.minFame) return { ok: false, reason: 'Nobody good takes your calls yet' };
  const store = usePeopleStore.getState();
  if (staffOf(store.people, c.role)) return { ok: false, reason: `You already have ${def.title}` };
  if (player.money < c.salary) return { ok: false, reason: `You can’t make the first payday (${c.salary.toLocaleString('en-US')})` };
  const week = useGameStore.getState().week;
  const person: Person = {
    id: newPersonId(),
    name: c.name,
    role: c.role,
    title: def.title,
    affinity: c.temperament === 'lifer' ? 45 : 25,
    traits: ['staff'],
    sinceWeek: week,
    lastSeenWeek: week,
    salary: c.salary,
    skill: c.skill,
    temperament: c.temperament,
  };
  store.addPerson(person);
  useGameStore.getState().addTag(teamTag(c.role));
  useGameStore
    .getState()
    .addStoryLine(
      `You hired ${c.name} as ${def.title}. ${getTemperament(c.temperament).blurb} $${c.salary.toLocaleString('en-US')} a month.`,
      'career',
      'team'
    );
  store.save();
  return { ok: true, person };
}

/** Let someone on the team go (or they leave). Removes them from the circle. */
export function letGo(personId: string, line?: string): boolean {
  const store = usePeopleStore.getState();
  const person = store.get(personId);
  if (!person || !getStaffRole(person.role)) return false;
  store.setPeople(store.people.filter((p) => p.id !== personId));
  useGameStore.getState().removeTag(teamTag(person.role as StaffRole));
  useGameStore.getState().addStoryLine(line ?? `You let ${person.name} go. ${person.title[0].toUpperCase()}${person.title.slice(1)} is a job opening again.`, 'career', 'team');
  store.save();
  return true;
}

/**
 * The week, for the team: payday (miss it and the best-paid walks), the
 * hungry ones who might leave anyway, the publicist cooling the fires, the
 * stylist's work showing.
 */
export function runTeamWeek(week: number, rng: () => number = Math.random): void {
  const people = usePeopleStore.getState().people.filter((p) => getStaffRole(p.role));
  if (people.length === 0) return;
  const ps = usePlayerStore.getState();
  const player = ps.player;
  if (!player) return;

  const payroll = people.reduce((s, p) => s + (p.salary ?? 0), 0);
  if (payroll > 0 && player.money >= payroll) {
    ps.addMoney(-payroll);
    useCareerStore.getState().recordLedger({ week, amount: -payroll, kind: 'staff', note: 'The team got paid' });
  } else if (payroll > 0) {
    const walker = [...people].sort((a, b) => (b.salary ?? 0) - (a.salary ?? 0))[0];
    letGo(walker.id, `Payday came and the money wasn’t there. ${walker.name} quit as ${walker.title}, and told people why.`);
    ps.updateStats([{ stat: 'industryRespect', delta: -2 }]);
    return;
  }

  for (const p of people) {
    const t = getTemperament(p.temperament);
    if (t.quitChance > 0 && rng() < t.quitChance) {
      letGo(p.id, `${p.name} left for a bigger client. No hard feelings, apparently. You need a new ${p.role}.`);
    }
  }

  const fx = liveTeamEffects();
  if (fx.controversyCool > 0) {
    const press = usePressStore.getState();
    for (const c of press.activeControversies()) press.adjustHeat(c.instanceId, -fx.controversyCool);
  }
  if (fx.charismaDrift > 0) {
    usePlayerStore.getState().updateStats([{ stat: 'charisma', delta: fx.charismaDrift }]);
  }
}
