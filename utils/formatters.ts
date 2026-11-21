import { careerYear, yearWeek } from '../systems/calendar/calendar';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

/**
 * Time, as the player reads it. One tap of Advance is one month (the code still
 * calls it a `week`: renaming it would touch every save and system for no gain).
 * Month 1 of the calendar is January, so the holidays land where they belong.
 */
export function monthOfYear(n: number): string {
  return MONTHS[Math.max(0, Math.min(11, n - 1))];
}

/** "March, Year 2" */
export function formatDate(week: number): string {
  return `${monthOfYear(yearWeek(week))}, Year ${careerYear(week)}`;
}

/** "Mar Y2", where space is tight. */
export function shortDate(week: number): string {
  return `${monthOfYear(yearWeek(week)).slice(0, 3)} Y${careerYear(week)}`;
}

/** How long a wait is, to the minute: "24m", "1h 5m". */
export function formatWait(ms: number): string {
  const mins = Math.max(1, Math.ceil(ms / 60_000));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

/** Ordinal suffix: 1st, 2nd, 3rd, 4th... */
export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

/** Format large numbers with commas */
export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

/** Short number format for social engagement: 1.2K, 4.5M */
export function shortNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/** Relative in-game time: "3 months ago", "just now" */
export function relativeWeek(current: number, past: number): string {
  const diff = current - past;
  if (diff === 0) return 'just now';
  if (diff === 1) return '1 month ago';
  if (diff < 12) return `${diff} months ago`;
  const years = Math.floor(diff / 12);
  return `${years} year${years > 1 ? 's' : ''} ago`;
}

/** Format money concisely */
export function formatMoney(n: number): string {
  if (n < 0) return `-${formatMoney(-n)}`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

/** Title case a string */
export function titleCase(str: string): string {
  return str.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Convert kebab-case genre to label */
export function genreLabel(genre: string): string {
  const map: Record<string, string> = {
    'hip-hop': 'Hip-Hop',
    'pop': 'Pop',
    'r&b': 'R&B',
    'rock': 'Rock',
    'electronic': 'Electronic',
    'country': 'Country',
    'latin': 'Latin',
  };
  return map[genre] ?? titleCase(genre);
}

/** Archetype to readable label */
export function archetypeLabel(archetype: string): string {
  const map: Record<string, string> = {
    'street-hustler': 'Street Hustler',
    'church-singer': 'Church Singer',
    'rich-kid': 'Rich Kid',
    'underground-rapper': 'Underground Rapper',
    'internet-troll': 'Internet Troll',
    'indie-dreamer': 'Indie Dreamer',
  };
  return map[archetype] ?? titleCase(archetype.replace(/-/g, ' '));
}
