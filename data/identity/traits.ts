import type { TraitDef, TraitRule } from '../../types/identity';
import { QUIRKS } from './quirks';

/**
 * The artist's personality, as data. Two starter traits are picked at the
 * start of a life; the rest are earned by living it (see TRAIT_RULES below,
 * and events that grant traits through `addTraits`).
 *
 * A trait does three things:
 *  1. unlocks choices only that personality would make (`requiresTrait`),
 *  2. tilts the systems a little (`effects`, read by systems/identity/traits),
 *  3. shapes what the artist wants (wants list `traits`).
 */
const PERSONALITY: TraitDef[] = [
  // ─── Starters ──────────────────────────────────────────────────────────────
  {
    id: 'petty',
    label: 'Petty',
    blurb: 'You never forget a slight. Neither does the internet.',
    icon: 'flash',
    color: '#FF8A3D',
    starter: true,
    conflicts: ['humble'],
    effects: { activityTilt: { beef: 20 }, warBonus: 2, weeklyMental: { paranoia: 1 } },
    perks: ['Beef goes your way more often', 'Rival wars lean toward you', 'Petty answers in events'],
  },
  {
    id: 'perfectionist',
    label: 'Perfectionist',
    blurb: 'Nothing leaves the studio until it is right. Nothing is ever right.',
    icon: 'diamond',
    color: '#36D6FF',
    starter: true,
    effects: { criticsBonus: 5, weeklyMental: { anxiety: 1.5 } },
    perks: ['+5 with critics on every release', 'Anxiety creeps up'],
  },
  {
    id: 'party-animal',
    label: 'Party Animal',
    blurb: 'The night is young, and so are you. Allegedly.',
    icon: 'wine',
    color: '#FF4FA3',
    starter: true,
    conflicts: ['sober'],
    effects: { activityTilt: { nightlife: 25 }, showBonus: 3, weeklyMental: { addictionRisk: 1.5 } },
    perks: ['Nights out go better', 'Crowds feel it', 'Addiction risk climbs'],
  },
  {
    id: 'hopeless-romantic',
    label: 'Hopeless Romantic',
    blurb: 'In love with being in love. Every song is about someone.',
    icon: 'heart',
    color: '#FF7EBD',
    starter: true,
    effects: { activityTilt: { love: 25 }, criticsBonus: 2 },
    perks: ['Dates go better', 'Love songs land', 'Heartbreak hits harder'],
  },
  {
    id: 'workaholic',
    label: 'Workaholic',
    blurb: 'Sleep is a rumor. The studio is home.',
    icon: 'timer',
    color: '#8B6CFF',
    starter: true,
    effects: { extraActivities: 1, activityTilt: { music: 10 }, weeklyMental: { burnout: 2 } },
    perks: ['One extra activity a month', 'Burnout builds'],
  },
  {
    id: 'loyal',
    label: 'Loyal',
    blurb: 'Ride or die, and you mean the die part.',
    icon: 'shield-checkmark',
    color: '#3BE8A6',
    starter: true,
    effects: { weeklyStats: { fanLoyalty: 0.4 }, activityTilt: { charity: 10 } },
    perks: ['Fans stay loyal', 'Loyal answers in events', 'Betrayal cuts deep'],
  },
  {
    id: 'charmer',
    label: 'Charmer',
    blurb: 'You could talk your way out of anything. You usually have to.',
    icon: 'happy',
    color: '#FFCE5C',
    starter: true,
    effects: { activityTilt: { love: 10, nightlife: 10 }, showBonus: 4, awardsBonus: 3 },
    perks: ['Stage presence', 'Voters like you', 'Charm your way out in events'],
  },
  {
    id: 'hothead',
    label: 'Hothead',
    blurb: 'Zero to a hundred. The camera is always at a hundred too.',
    icon: 'bonfire',
    color: '#FF5470',
    starter: true,
    conflicts: ['zen'],
    effects: { activityTilt: { beef: 15, risky: 10 }, warBonus: 3, arrestRisk: 1.6 },
    perks: ['Wins fights', 'Wars swing hard', 'Much likelier to get arrested'],
  },
  {
    id: 'visionary',
    label: 'Visionary',
    blurb: 'You hear the sound of next year, this year.',
    icon: 'eye',
    color: '#A08BFF',
    starter: true,
    effects: { criticsBonus: 3, streamsMult: 1.04, weeklyStats: { creativity: 0.3 } },
    perks: ['Critics notice', 'Creativity grows', 'Eras land harder'],
  },
  {
    id: 'hustler',
    label: 'Hustler',
    blurb: 'Every room is a pitch. Every pitch is a deal.',
    icon: 'cash',
    color: '#7CF5C8',
    starter: true,
    effects: { activityTilt: { money: 25 } },
    perks: ['Money moves pay off', 'Businesses run better', 'Hustle answers in events'],
  },
  {
    id: 'introvert',
    label: 'Introvert',
    blurb: 'You love the crowd. From a distance. With headphones.',
    icon: 'moon',
    color: '#4DA8FF',
    starter: true,
    conflicts: ['party-animal'],
    effects: { activityTilt: { 'mind-body': 20, nightlife: -15 }, criticsBonus: 2, showBonus: -3 },
    perks: ['Self-care works', 'Writes deeper', 'Big rooms are harder'],
  },
  {
    id: 'diva',
    label: 'Diva',
    blurb: 'The rider is not a suggestion.',
    icon: 'star',
    color: '#FFB347',
    starter: true,
    conflicts: ['humble'],
    effects: { showBonus: 6, weeklyStats: { reputation: -0.3 } },
    perks: ['Owns every stage', 'Industry eye-rolls', 'Diva answers in events'],
  },
  {
    id: 'humble',
    label: 'Humble',
    blurb: 'Still takes the bus sometimes. On purpose.',
    icon: 'leaf',
    color: '#5CF2E0',
    starter: true,
    conflicts: ['diva', 'petty'],
    effects: { weeklyStats: { reputation: 0.3, authenticity: 0.2 }, awardsBonus: 2 },
    perks: ['People like you', 'Realness grows', 'Humble answers in events'],
  },
  {
    id: 'zen',
    label: 'Zen',
    blurb: 'You breathe through it. Mostly.',
    icon: 'flower',
    color: '#3BE8A6',
    starter: true,
    conflicts: ['hothead'],
    effects: { activityTilt: { 'mind-body': 15 }, weeklyMental: { anxiety: -1, burnout: -1 } },
    perks: ['Stress rolls off', 'Self-care works'],
  },

  // ─── Earned ────────────────────────────────────────────────────────────────
  {
    id: 'thick-skin',
    label: 'Thick Skin',
    blurb: 'You have been dragged by professionals. It tickles now.',
    icon: 'shield',
    color: '#AAB4BD',
    starter: false,
    effects: { weeklyMental: { anxiety: -1, paranoia: -0.5 } },
    perks: ['Scandals sting less'],
  },
  {
    id: 'trust-issues',
    label: 'Trust Issues',
    blurb: 'You read every contract twice. And every text.',
    icon: 'lock-closed',
    color: '#8A87A8',
    starter: false,
    effects: { weeklyMental: { paranoia: 1.5 } },
    perks: ['Hard to fool', 'Paranoia builds', 'Suspicious answers in events'],
  },
  {
    id: 'hitmaker',
    label: 'Hitmaker',
    blurb: 'Three times is not luck. It is a formula.',
    icon: 'trending-up',
    color: '#FFCE5C',
    starter: false,
    effects: { streamsMult: 1.1 },
    perks: ['+10% first-month streams'],
  },
  {
    id: 'comeback-kid',
    label: 'Comeback Kid',
    blurb: 'Counted out once. Never again.',
    icon: 'refresh-circle',
    color: '#3BE8A6',
    starter: false,
    effects: { awardsBonus: 4, weeklyMental: { depression: -1 } },
    perks: ['Voters love a story', 'Harder to keep down'],
  },
  {
    id: 'jailbird',
    label: 'Jailbird',
    blurb: 'You did the time. The streets did the math.',
    icon: 'key',
    color: '#FF8A3D',
    starter: false,
    effects: { weeklyStats: { authenticity: 0.3 }, arrestRisk: 1.3 },
    perks: ['Realness grows', 'Police remember you'],
  },
  {
    id: 'sober',
    label: 'Sober',
    blurb: 'One day at a time. Every day.',
    icon: 'water',
    color: '#4DA8FF',
    starter: false,
    conflicts: ['party-animal'],
    effects: { weeklyMental: { addictionRisk: -2 }, activityTilt: { nightlife: -10, 'mind-body': 10 } },
    perks: ['Addiction risk falls', 'Clear head'],
  },
  {
    id: 'philanthropist',
    label: 'Philanthropist',
    blurb: 'You give it away faster than they can call it PR.',
    icon: 'heart-circle',
    color: '#FF7EBD',
    starter: false,
    effects: { weeklyStats: { reputation: 0.4 }, activityTilt: { charity: 15 }, awardsBonus: 2 },
    perks: ['Reputation grows', 'Giving back goes further'],
  },
  {
    id: 'heartbreaker',
    label: 'Heartbreaker',
    blurb: 'Three exes, three albums. Everybody wins except them.',
    icon: 'heart-dislike',
    color: '#E8367F',
    starter: false,
    effects: { criticsBonus: 2, activityTilt: { love: 10 } },
    perks: ['Breakup songs land', 'Dating comes easy'],
  },
  {
    id: 'family-first',
    label: 'Family First',
    blurb: 'The kids get the first and last word.',
    icon: 'home',
    color: '#7CF5C8',
    starter: false,
    effects: { weeklyMental: { isolation: -1.5, depression: -0.5 } },
    perks: ['Less lonely', 'Family answers in events'],
  },
  {
    id: 'veteran',
    label: 'Veteran',
    blurb: 'A decade in. You have seen every trick twice.',
    icon: 'medal',
    color: '#C08457',
    starter: false,
    effects: { showBonus: 5, awardsBonus: 2 },
    perks: ['Seasoned on stage', 'Respected by voters'],
  },
  {
    id: 'mogul-mind',
    label: 'Mogul Mind',
    blurb: 'You stopped thinking in songs and started thinking in catalogs.',
    icon: 'briefcase',
    color: '#FFCE5C',
    starter: false,
    effects: { activityTilt: { money: 15 } },
    perks: ['Businesses run better', 'Money moves pay off'],
  },
  {
    id: 'icon',
    label: 'Icon',
    blurb: 'Artist of the Year. They will say your name for decades.',
    icon: 'trophy',
    color: '#FFD700',
    starter: false,
    effects: { streamsMult: 1.06, awardsBonus: 3 },
    perks: ['+6% first-month streams', 'Voters remember'],
  },
  {
    id: 'battle-tested',
    label: 'Battle-Tested',
    blurb: 'You won a war in public. Nobody tries you lightly now.',
    icon: 'skull',
    color: '#FF5470',
    starter: false,
    effects: { warBonus: 3, activityTilt: { beef: 10 } },
    perks: ['Wars lean toward you'],
  },
];

/** Every trait: the personality ones, then the fame quirks (data/identity/quirks). */
export const TRAITS: TraitDef[] = [...PERSONALITY, ...QUIRKS];

const BY_ID = new Map(TRAITS.map((t) => [t.id, t]));

export function getTrait(id: string): TraitDef | undefined {
  return BY_ID.get(id);
}

export const STARTER_TRAITS = TRAITS.filter((t) => t.starter);

/** How many traits a new life starts with. */
export const STARTER_TRAIT_COUNT = 2;

/**
 * Earned traits: the first week the test passes, the trait is the artist's.
 * Each rule fires once per life (holding the trait stops it).
 */
export const TRAIT_RULES: TraitRule[] = [
  {
    trait: 'thick-skin',
    test: (s) => s.controversiesSurvived >= 3,
    line: 'Three scandals in, the noise stopped reaching you. You have Thick Skin now.',
  },
  {
    trait: 'hitmaker',
    test: (s) => s.top10s >= 3,
    line: 'Three top-ten records. People are starting to call you a Hitmaker, and they are right.',
  },
  {
    trait: 'comeback-kid',
    test: (s) => s.comebacks >= 1,
    line: 'They counted you out and you came back anyway. Comeback Kid.',
  },
  {
    trait: 'jailbird',
    test: (s) => s.servedTime,
    line: 'You did the time. It is part of the story now, whether you like it or not.',
  },
  {
    trait: 'philanthropist',
    test: (s) => s.charityActs >= 5,
    line: 'Five times you gave back when nobody asked. They call you a Philanthropist now.',
  },
  {
    trait: 'heartbreaker',
    test: (s) => s.breakups >= 3,
    line: 'Three breakups, three sets of headlines. You are a certified Heartbreaker.',
  },
  {
    trait: 'family-first',
    test: (s) => s.children >= 2 && (s.parentAffinity ?? 0) >= 40,
    line: 'Two kids and a family that still talks to you. Family First, always.',
  },
  {
    trait: 'veteran',
    test: (s) => s.careerYear >= 10,
    line: 'Ten years in the game. You are a Veteran now: you have seen every trick twice.',
  },
  {
    trait: 'mogul-mind',
    test: (s) => s.ownsLabel && (s.signees >= 2 || s.ventures >= 2),
    line: 'A label, a roster, a business plan. You think like a Mogul now.',
  },
  {
    trait: 'icon',
    test: (s) => s.bigAwardsWon >= 1,
    line: 'Artist of the Year. You are an Icon now, and nobody gets to take that back.',
  },
  {
    trait: 'battle-tested',
    test: (s) => s.warScore !== null && s.warScore >= 85,
    line: 'You won a war in front of everyone. Battle-Tested.',
  },
  {
    trait: 'trust-issues',
    test: (s) => s.mental.paranoia >= 75,
    line: 'You stopped trusting anyone after this year. Trust Issues: earned, not chosen.',
  },
];
