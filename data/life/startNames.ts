import type { Gender, MusicGenre } from '../../types/player';

/**
 * Names for "Randomize me" at the start of a life: a real name and a stage
 * name that sounds like the genre. Pure data plus a small generator.
 */

export const FIRST_BY_GENDER: Record<'male' | 'female', readonly string[]> = {
  male: [
    'Marcus', 'Devon', 'Jaylen', 'Mateo', 'Kofi', 'Isaiah', 'Theo', 'Andre', 'Rafael', 'Malik',
    'Elias', 'Jun', 'Omar', 'Dante', 'Caleb', 'Luca', 'Nikolai', 'Tariq', 'Wesley', 'Santiago',
  ],
  female: [
    'Amara', 'Brianna', 'Lucia', 'Imani', 'Maya', 'Sofia', 'Nia', 'Zara', 'Priya', 'Camila',
    'Hazel', 'Simone', 'Keisha', 'Mei', 'Ivy', 'Valentina', 'Aaliyah', 'Noor', 'Juniper', 'Rosa',
  ],
};

export const LAST_NAMES: readonly string[] = [
  'Carter', 'Okafor', 'Reyes', 'Bennett', 'Nakamura', 'Brooks', 'Mensah', 'Delgado', 'Hart', 'Kim',
  'Wallace', 'Ortiz', 'Price', 'Haddad', 'Moreau', 'Asante', 'Quinn', 'Silva', 'Lowe', 'Ferreira',
];

/** One-word stage names that work in any genre. */
const MONONYMS = [
  'Nova', 'Sable', 'Onyx', 'Halo', 'Juno', 'Indigo', 'Kairo', 'Vesper', 'Echo', 'Lyric',
  'Rio', 'Aurelia', 'Cassius', 'Zephyr', 'Solace', 'Marlow', 'Ember', 'Lux',
];

/** Words that sound like a rapper's name. */
const STREET_WORDS = ['Vibe', 'Ghost', 'Kash', 'Static', 'Smoke', 'Ace', 'Dice', 'Saint', 'Cruz', 'Haze', 'Blitz', 'Reign'];
/** Words for a producer or DJ. */
const DJ_WORDS = ['Halo', 'Drift', 'Pulse', 'Neon', 'Static', 'Prism', 'Vapor', 'Circuit', 'Tidal', 'Afterglow'];

type Rng = () => number;
const pick = <T,>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)];

export function randomRealName(gender: Gender, rng: Rng): string {
  const pool = gender === 'female' ? FIRST_BY_GENDER.female : FIRST_BY_GENDER.male;
  return `${pick(pool, rng)} ${pick(LAST_NAMES, rng)}`;
}

/** A stage name that sounds like the genre, sometimes built from the real name. */
export function randomStageName(genre: MusicGenre, realName: string, rng: Rng): string {
  const first = realName.split(' ')[0] || pick(MONONYMS, rng);
  const last = realName.split(' ').slice(1).join(' ') || pick(LAST_NAMES, rng);
  const roll = rng();
  switch (genre) {
    case 'hip-hop':
      return roll < 0.35
        ? `${pick(['Lil', 'Young', 'Big'], rng)} ${pick(STREET_WORDS, rng)}`
        : roll < 0.7
          ? `${pick(STREET_WORDS, rng)} ${pick(STREET_WORDS, rng)}`
          : `${first[0]}.${pick(STREET_WORDS, rng)}`;
    case 'electronic':
      return roll < 0.5 ? `DJ ${pick(DJ_WORDS, rng)}` : `${pick(DJ_WORDS, rng)} ${pick(DJ_WORDS, rng)}`;
    case 'pop':
    case 'r&b':
      return roll < 0.55 ? pick(MONONYMS, rng) : first;
    case 'latin':
      return roll < 0.5 ? `${first} ${pick(['Luna', 'Sol', 'Fuego', 'Cielo', 'Rey'], rng)}` : pick(MONONYMS, rng);
    case 'rock':
      return roll < 0.5 ? `${first} ${last}` : `${pick(MONONYMS, rng)} ${pick(['Black', 'Riot', 'Wilde', 'Vale', 'Cross'], rng)}`;
    default:
      return `${first} ${last}`;
  }
}
