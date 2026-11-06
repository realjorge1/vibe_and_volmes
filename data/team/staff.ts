import type { StaffRole, StaffTemperament } from '../../types/people';

/**
 * THE TEAM: the people an artist pays to make the career run. A publicist
 * keeps scandals small and promo safe, a stylist wins the red carpet and the
 * covers, an agent finds the deals outside music (and takes their cut).
 * Each is a person in the artist's life (Life · People), paid every week out
 * of the one economy; miss a payday and they walk.
 */

export interface StaffRoleDef {
  role: StaffRole;
  label: string;
  /** How the story refers to them. */
  title: string;
  icon: string;
  color: string;
  /** Fame level (constants/gameConfig) before anyone worth hiring returns the call. */
  minFame: number;
  /** What they do, in a few words. */
  blurb: string;
  perks: string[];
  /** Weekly salary: base, plus this much per fan, capped. Better people cost more. */
  salary: { base: number; perFan: number; cap: number };
}

export const STAFF_ROLES: readonly StaffRoleDef[] = [
  {
    role: 'publicist',
    label: 'Publicist',
    title: 'your publicist',
    icon: 'megaphone',
    color: '#FF8A3D',
    minFame: 4,
    blurb: 'Keeps scandals small and promo from going wrong in public.',
    perks: ['Controversies cool faster', 'Promo backfires less', 'Spin answers in events'],
    salary: { base: 800, perFan: 0.0015, cap: 60_000 },
  },
  {
    role: 'stylist',
    label: 'Stylist',
    title: 'your stylist',
    icon: 'shirt',
    color: '#FF4FA3',
    minFame: 5,
    blurb: 'Best dressed, every carpet. Covers and videos land better.',
    perks: ['Red carpets go your way', 'Covers and videos backfire less', 'Charisma grows'],
    salary: { base: 600, perFan: 0.001, cap: 40_000 },
  },
  {
    role: 'agent',
    label: 'Agent',
    title: 'your agent',
    icon: 'briefcase',
    color: '#FFCE5C',
    minFame: 5,
    blurb: 'Brand deals, acting roles, the big stages. Takes ten percent.',
    perks: ['More offers outside music', 'Better fees', '10% commission'],
    salary: { base: 400, perFan: 0.0005, cap: 20_000 },
  },
];

export interface TemperamentDef {
  id: StaffTemperament;
  label: string;
  /** What the player is told when hiring. */
  blurb: string;
  /** Skill range for a candidate of this kind. */
  skill: [number, number];
  /** Salary multiplier. */
  pay: number;
  /** Chance per week they just leave (a flake). */
  quitChance: number;
}

export const TEMPERAMENTS: readonly TemperamentDef[] = [
  { id: 'steady', label: 'Steady', blurb: 'Good at the job. No surprises.', skill: [55, 75], pay: 1, quitChance: 0 },
  { id: 'shark', label: 'Shark', blurb: 'The best in the business. Watch the invoices.', skill: [78, 95], pay: 1.5, quitChance: 0 },
  { id: 'flake', label: 'Hungry', blurb: 'Cheap and talented. Might not stay.', skill: [50, 80], pay: 0.6, quitChance: 0.04 },
  { id: 'lifer', label: 'Lifer', blurb: 'Not the flashiest. Will never leave you.', skill: [40, 60], pay: 0.8, quitChance: 0 },
];

export function getStaffRole(role: string): StaffRoleDef | undefined {
  return STAFF_ROLES.find((r) => r.role === role);
}

export function getTemperament(id: string | undefined): TemperamentDef {
  return TEMPERAMENTS.find((t) => t.id === id) ?? TEMPERAMENTS[0];
}

/** Last names for the people the artist hires. */
export const STAFF_SURNAMES: readonly string[] = [
  'Okafor', 'Bennett', 'Moreno', 'Kaplan', 'Delacroix', 'Nakamura', 'Whitfield', 'Asante',
  'Castellano', 'Brooks', 'Lindqvist', 'Haddad', 'Mensah', 'Rourke', 'Sato', 'Villanueva',
  'Abernathy', 'Osei', 'Petrova', 'Calloway', 'Duarte', 'Fairbanks', 'Iwu', 'Marchetti',
];
