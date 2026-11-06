import type { Gender } from '../../types/player';
import type { LuxuryItem, WardrobeInfo } from '../../types/status';
import { LUXURY_CATALOG } from '../../data/luxury/catalog';

/**
 * THE WARDROBE (pure).
 *
 * The clothes the artist owns give them a style score, 0..100. It is
 * cosmetic and story only: it decides how the red carpet goes (best dressed
 * or a meme template), what the posts say the artist wore, and how the
 * internet reads a new look. It never moves money and never adds fans on its
 * own; the outfits are a money sink like the rest of the flex catalog.
 *
 * What counts: the best piece owned (most of it), range (a few looks, not
 * one), wearing something that belongs to the current era's look, and a
 * stylist (on the team, or the styling-team service).
 */

export interface Outfit extends LuxuryItem {
  wardrobe: WardrobeInfo;
}

/** Every piece of clothing in the catalog, cheapest first. */
export const WARDROBE: readonly Outfit[] = LUXURY_CATALOG.filter((i): i is Outfit => !!i.wardrobe).sort(
  (a, b) => a.cost - b.cost
);

const BY_ID = new Map(WARDROBE.map((o) => [o.id, o]));

export function outfitById(id: string | null | undefined): Outfit | null {
  return id ? (BY_ID.get(id) ?? null) : null;
}

/** Things you can wear (the styling team is a service, not an outfit). */
export function wearable(o: Outfit): boolean {
  return !o.wardrobe.stylist && o.wardrobe.style > 0;
}

/** How the copy names a piece: "a velvet couture gown". */
export function pieceFor(o: Outfit, gender: Gender): string {
  const p = o.wardrobe.piece;
  if (typeof p === 'string') return p;
  return gender === 'male' ? p.man : gender === 'female' ? p.woman : p.man.replace(/tuxedo|suit/, 'look');
}

export interface StyleInput {
  /** Luxury item ids the artist owns (clothes and everything else; only clothes count). */
  owned: readonly string[];
  /** The current era's look (aesthetic id), if the artist is in an era. */
  aesthetic: string | null;
  /** A stylist on the team (Life · People). */
  stylist: boolean;
  /** The outfit the player picked to wear; null lets the wardrobe decide. */
  wearing?: string | null;
}

export interface StyleRead {
  score: number;
  label: string;
  /** What the artist wears right now (null: nothing worth naming yet). */
  fit: Outfit | null;
  /** The worn piece belongs to the era's look. */
  onTheme: boolean;
  /** Wearable pieces owned. */
  pieces: number;
}

const LABELS: readonly [number, string][] = [
  [80, 'Style icon'],
  [60, 'Fashion favorite'],
  [40, 'Well dressed'],
  [20, 'Getting there'],
  [0, 'Basic'],
];

export function styleLabel(score: number): string {
  return (LABELS.find(([min]) => score >= min) ?? LABELS[LABELS.length - 1])[1];
}

function fits(o: Outfit, aesthetic: string | null): boolean {
  return !!aesthetic && o.wardrobe.vibes.includes(aesthetic);
}

/**
 * The outfit the artist wears: the one the player picked if they still own
 * it, else the best piece for the era (on-theme first, then the strongest).
 */
export function chooseFit(owned: readonly string[], aesthetic: string | null, wearing?: string | null): Outfit | null {
  const mine = owned.map((id) => outfitById(id)).filter((o): o is Outfit => !!o && wearable(o));
  if (mine.length === 0) return null;
  const picked = wearing ? mine.find((o) => o.id === wearing) : undefined;
  if (picked) return picked;
  return [...mine].sort((a, b) => Number(fits(b, aesthetic)) - Number(fits(a, aesthetic)) || b.wardrobe.style - a.wardrobe.style)[0];
}

export function styleScore(input: StyleInput): StyleRead {
  const owned = input.owned.map((id) => outfitById(id)).filter((o): o is Outfit => !!o);
  const pieces = owned.filter(wearable);
  const team = owned.some((o) => o.wardrobe.stylist);
  const fit = chooseFit(input.owned, input.aesthetic, input.wearing);
  const best = pieces.reduce((m, o) => Math.max(m, o.wardrobe.style), 0);
  const onTheme = !!fit && fits(fit, input.aesthetic);
  const anyOnTheme = pieces.some((o) => fits(o, input.aesthetic));
  let score = 10 + best * 6;
  score += Math.min(12, Math.max(0, pieces.length - 1) * 3);
  score += onTheme ? 10 : anyOnTheme ? 4 : 0;
  score += Math.min(12, (input.stylist ? 8 : 0) + (team ? 8 : 0));
  score = Math.max(5, Math.min(100, Math.round(score)));
  return { score, label: styleLabel(score), fit, onTheme, pieces: pieces.length };
}

// --- The red carpet ---------------------------------------------------------------

export type CarpetLook = 'classic' | 'daring' | 'statement';

/**
 * Odds a daring look lands (best dressed instead of a meme). A style score
 * of about 58 keeps the old 60%; the stylist's edge rides on top; a risky
 * piece swings both ways.
 */
export function daringOdds(score: number, carpetEdge = 0, risk = 0): number {
  const base = 0.25 + (score / 100) * 0.6 + carpetEdge;
  // Risky pieces pull toward the extremes: great style makes them land more, weak style less.
  const swing = risk * ((score - 50) / 100) * 0.4;
  return Math.max(0.1, Math.min(0.95, base + swing));
}

export type CarpetVerdict = 'best' | 'worst' | 'timeless' | 'forgettable' | 'statement' | 'fine';

/** How a carpet walk reads, given the look, the style and the roll (0..1). */
export function carpetVerdict(look: CarpetLook, read: StyleRead, roll: number, carpetEdge = 0): CarpetVerdict {
  if (look === 'statement') return 'statement';
  if (look === 'classic') return read.score >= 60 ? 'timeless' : read.score < 25 ? 'forgettable' : 'fine';
  return roll < daringOdds(read.score, carpetEdge, read.fit?.wardrobe.risk ?? 0) ? 'best' : 'worst';
}

/** What the artist wore, for copy: "a velvet couture gown" or a fallback that fits the look. */
export function carpetPiece(look: CarpetLook, read: StyleRead, gender: Gender): string {
  if (read.fit) return pieceFor(read.fit, gender);
  if (look === 'classic') return gender === 'female' ? 'a simple black dress' : 'a plain black suit';
  if (look === 'daring') return 'a borrowed designer look';
  return 'a slogan look made the night before';
}

/** The night's line for the Deck and the awards screen. */
export function carpetLine(verdict: CarpetVerdict, piece: string): string {
  switch (verdict) {
    case 'timeless':
      return `You wore ${piece}. Every outlet called it timeless, and two put you on their best-dressed list.`;
    case 'fine':
      return `You wore ${piece}. A perfect smile, a safe look. Nobody called it exciting.`;
    case 'forgettable':
      return `You wore ${piece}. The photographers moved on fast. Nobody will remember the outfit.`;
    case 'best':
      return `You wore ${piece} and broke the internet in the good way. Best dressed on every list.`;
    case 'worst':
      return `You wore ${piece}. It did not land. You are a meme template by the second category.`;
    case 'statement':
      return `You wore ${piece} as a statement. Half the room got it. The other half is still writing think pieces.`;
  }
}

/**
 * The night's best- and worst-dressed lists, the way gossip pages post them.
 * The artist lands where the carpet put them (never on a worst list when
 * the portrait is a real photo of the player).
 */
export function dressedLists(
  verdict: CarpetVerdict,
  player: string,
  piece: string,
  others: readonly string[],
  show: string,
  realFace: boolean,
  rnd: () => number = Math.random
): { best: string; worst: string } {
  const pool = [...new Set(others.filter((n) => n && n !== player))];
  const take = (n: number, skip: ReadonlySet<string>): string[] => {
    const left = pool.filter((x) => !skip.has(x));
    const out: string[] = [];
    while (out.length < n && left.length > 0) out.push(left.splice(Math.floor(rnd() * left.length), 1)[0]);
    return out;
  };
  const me = `${player} in ${piece}`;
  const best = take(4, new Set());
  if (verdict === 'best') best.unshift(me);
  else if (verdict === 'timeless') best.splice(1 + Math.floor(rnd() * 2), 0, me);
  const worst = take(3, new Set(best));
  if (verdict === 'worst' && !realFace) worst.unshift(me);
  const list = (names: string[]) =>
    names
      .slice(0, 4)
      .map((n, i) => `${i + 1}. ${n}`)
      .join('\n');
  const at = (/^the /i.test(show) ? show : `the ${show}`).toUpperCase();
  return {
    best: `BEST DRESSED AT ${at} 🏆\n${list(best)}`,
    worst: `WORST DRESSED AT ${at} 😬\n${list(worst)}`,
  };
}

/**
 * The same verdict when the portrait is a real photo of the player: nothing
 * about how they look can be negative, so a miss is written as a split
 * fashion press, never a meme (systems/look/realFace).
 */
export function carpetLineKind(verdict: CarpetVerdict, piece: string): string {
  if (verdict === 'worst') return `You wore ${piece}. The fashion press was split, and you would wear it again.`;
  if (verdict === 'forgettable') return `You wore ${piece}. A calm night on the carpet, all eyes on the show.`;
  if (verdict === 'fine') return `You wore ${piece}. A perfect smile, a classic look, and the photographers got their shot.`;
  return carpetLine(verdict, piece);
}
