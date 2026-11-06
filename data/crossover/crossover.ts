/**
 * CROSSOVER: the career outside music. Brands that want the artist's face,
 * the roles that want their name on a poster, and the biggest stage there
 * is. All fictional companies, studios and events.
 */

export interface BrandDef {
  id: string;
  name: string;
  /** What they sell, lowercase: "sneakers". */
  product: string;
  /** Lowest fame level that gets a call. */
  minFame: number;
  /** Weekly fee per fan, before the agent; capped by `cap`. */
  perFan: number;
  base: number;
  cap: number;
  /** Weeks the deal runs. */
  weeks: number;
  /** Fans call it a sellout move (authenticity takes a hit). */
  sellout?: boolean;
  /** Prestige: the deal itself is news. */
  prestige?: boolean;
}

export const BRANDS: readonly BrandDef[] = [
  { id: 'stride', name: 'Stride', product: 'sneakers', minFame: 4, base: 1_500, perFan: 0.004, cap: 250_000, weeks: 8 },
  { id: 'fizzle', name: 'Fizzle Cola', product: 'soda', minFame: 4, base: 2_000, perFan: 0.005, cap: 300_000, weeks: 6, sellout: true },
  { id: 'pulse-audio', name: 'Pulse Audio', product: 'headphones', minFame: 5, base: 3_000, perFan: 0.004, cap: 250_000, weeks: 10 },
  { id: 'glow-cosmetics', name: 'Lumen Beauty', product: 'makeup', minFame: 5, base: 3_000, perFan: 0.005, cap: 300_000, weeks: 8 },
  { id: 'byte-phone', name: 'Byte', product: 'phones', minFame: 6, base: 8_000, perFan: 0.005, cap: 500_000, weeks: 12 },
  { id: 'crown-spirits', name: 'Crown Reserve', product: 'tequila', minFame: 6, base: 6_000, perFan: 0.006, cap: 400_000, weeks: 10, sellout: true },
  { id: 'maison-vale', name: 'Maison Vale', product: 'couture', minFame: 7, base: 20_000, perFan: 0.006, cap: 900_000, weeks: 12, prestige: true },
  { id: 'aurum-watches', name: 'Aurum', product: 'watches', minFame: 7, base: 25_000, perFan: 0.006, cap: 800_000, weeks: 12, prestige: true },
  { id: 'velocity-motors', name: 'Velocity Motors', product: 'cars', minFame: 8, base: 60_000, perFan: 0.008, cap: 1_500_000, weeks: 12, prestige: true },
];

export type RoleTier = 'cameo' | 'supporting' | 'lead';

export interface RoleTierDef {
  tier: RoleTier;
  label: string;
  minFame: number;
  /** Acting credibility needed before anyone offers this tier. */
  minCred: number;
  weeks: number;
  /** Fee: base plus per fan, capped. */
  base: number;
  perFan: number;
  cap: number;
  /** Weekly energy while filming. */
  energy: number;
}

export const ROLE_TIERS: readonly RoleTierDef[] = [
  { tier: 'cameo', label: 'Cameo', minFame: 5, minCred: 0, weeks: 1, base: 10_000, perFan: 0.002, cap: 300_000, energy: 10 },
  { tier: 'supporting', label: 'Supporting role', minFame: 6, minCred: 20, weeks: 3, base: 50_000, perFan: 0.005, cap: 2_000_000, energy: 15 },
  { tier: 'lead', label: 'Lead role', minFame: 7, minCred: 45, weeks: 5, base: 250_000, perFan: 0.01, cap: 8_000_000, energy: 20 },
];

/** Projects, by tier: what the role is in. */
export const PROJECTS: Record<RoleTier, readonly string[]> = {
  cameo: [
    'a cop show',
    'a holiday rom-com',
    'a teen streaming series',
    'a late-night sketch',
    'a superhero movie’s party scene',
    'a sitcom’s season finale',
  ],
  supporting: [
    'a prestige drama about the music business',
    'a heist movie',
    'a coming-of-age indie film',
    'a horror sequel',
    'a limited series everyone’s waiting for',
    'a period piece with an Oscar-winning director',
  ],
  lead: [
    'a biopic of a legend',
    'a big-budget action movie',
    'a quiet indie drama festival juries love',
    'a musical adaptation',
    'a sci-fi epic',
    'a romance that’s already a bestseller',
  ],
};

/** The biggest stage there is: the championship game's halftime show. */
export const HALFTIME = {
  name: 'the Championship halftime show',
  /** Fame level before the call comes. */
  minFame: 8,
  /** Week of the year the offer arrives; the game is the week after. */
  offerYearWeek: 1,
} as const;
