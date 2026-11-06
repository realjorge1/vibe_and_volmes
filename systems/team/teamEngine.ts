import type { Person, StaffRole, StaffTemperament } from '../../types/people';
import type { PromoChannelId, VideoTierId } from '../../types/audio';
import { STAFF_ROLES, TEMPERAMENTS, STAFF_SURNAMES, getStaffRole, getTemperament } from '../../data/team/staff';
import { FIRST_NAMES } from '../../data/life/names';
import { clamp } from '../../utils/random';

/**
 * The team, as pure math: who's available to hire and at what price, and
 * what the people on the payroll add up to. Glue lives in teamActions.ts.
 */

export interface StaffCandidate {
  role: StaffRole;
  name: string;
  skill: number;
  temperament: StaffTemperament;
  /** Weekly pay. */
  salary: number;
}

export function salaryFor(role: StaffRole, fans: number, temperament: StaffTemperament): number {
  const def = getStaffRole(role);
  if (!def) return 0;
  const base = Math.min(def.salary.cap, def.salary.base + Math.max(0, fans) * def.salary.perFan);
  return Math.round((base * getTemperament(temperament).pay) / 50) * 50;
}

/** Two people who'd take the job this week (different kinds, so it's a choice). */
export function candidatesFor(role: StaffRole, fans: number, rng: () => number = Math.random): StaffCandidate[] {
  const kinds = [...TEMPERAMENTS].sort(() => rng() - 0.5).slice(0, 2);
  return kinds.map((t) => ({
    role,
    name: `${FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]} ${STAFF_SURNAMES[Math.floor(rng() * STAFF_SURNAMES.length)]}`,
    skill: Math.round(t.skill[0] + rng() * (t.skill[1] - t.skill[0])),
    temperament: t.id,
    salary: salaryFor(role, fans, t.id),
  }));
}

/** Staff roles this fame level can hire. */
export function hireableRoles(fameLevel: number): StaffRole[] {
  return STAFF_ROLES.filter((r) => fameLevel >= r.minFame).map((r) => r.role);
}

export function staffOf(people: readonly Person[], role: StaffRole): Person | undefined {
  return people.find((p) => p.role === role && !p.traits.includes('estranged'));
}

export interface TeamEffects {
  /** 0..0.5: how much safer every promo push is (publicist). */
  publicistCut: number;
  /** 0..0.5: how much safer the looks-driven pushes are (stylist). */
  stylistCut: number;
  /** Heat a publicist takes off each active controversy each week. */
  controversyCool: number;
  /** 0..0.35: added to the odds a bold red-carpet look lands. */
  carpetEdge: number;
  /** Multiplier on offers outside music (agent). */
  offerMult: number;
  /** Multiplier on fees outside music (agent). */
  feeMult: number;
  /** Share of outside-music income the agent keeps. */
  commission: number;
  /** Weekly charisma drift (stylist). */
  charismaDrift: number;
  /** Total weekly payroll. */
  payroll: number;
}

const LOOKS_DRIVEN: ReadonlySet<string> = new Set<PromoChannelId | VideoTierId>(['magazine-cover', 'late-night', 'big-budget']);

export function teamEffects(people: readonly Person[]): TeamEffects {
  const pub = staffOf(people, 'publicist');
  const sty = staffOf(people, 'stylist');
  const agent = staffOf(people, 'agent');
  const skill = (p?: Person) => clamp(p?.skill ?? 0, 0, 100) / 100;
  return {
    publicistCut: pub ? 0.5 * skill(pub) : 0,
    stylistCut: sty ? 0.5 * skill(sty) : 0,
    controversyCool: pub ? Math.round(2 + 6 * skill(pub)) : 0,
    carpetEdge: sty ? 0.35 * skill(sty) : 0,
    offerMult: agent ? 1 + 1 * skill(agent) : 1,
    feeMult: agent ? 1 + 0.4 * skill(agent) : 1,
    commission: agent ? 0.1 : 0,
    charismaDrift: sty ? 0.15 + 0.2 * skill(sty) : 0,
    payroll: [pub, sty, agent].reduce((s, p) => s + (p?.salary ?? 0), 0),
  };
}

/** A promo push's risk multiplier with this team behind it. */
export function riskMultFor(source: string, fx: TeamEffects): number {
  const looks = LOOKS_DRIVEN.has(source) ? fx.stylistCut : 0;
  return clamp((1 - fx.publicistCut) * (1 - looks), 0.2, 1);
}
