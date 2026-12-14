/**
 * YOUR NEXT MOVE.
 *
 * Six things an artist can do with a month, laid out on Home as a grid that
 * never rearranges itself — talk to someone, make music, make money, deal
 * with the rival, look after yourself, go out. Fixed places, so a thumb
 * learns where "money" is and stops reading the grid at all.
 *
 * What changes is what each tile SAYS. A tile is not a menu entry: its line
 * is the live situation ("Mom hasn't heard from you in 7 months", "Kairo is
 * three places above you"), and the one tile that matters most this month is
 * marked. The grid is how the game tells you what is going on without
 * making you open six screens to find out.
 *
 * Pure: a snapshot in, six tiles out. `hooks/useNextMoves` builds the
 * snapshot from the stores.
 */

export type MoveId = 'talk' | 'music' | 'money' | 'rival' | 'self' | 'nightlife';

/** Fixed grid order: two columns, three rows. */
export const MOVE_ORDER: readonly MoveId[] = ['talk', 'music', 'money', 'rival', 'self', 'nightlife'];

export interface MoveSnapshot {
  energy: number;
  mentalHealth: number;
  money: number;
  debt: number;
  /** The person who has gone longest without you, if anyone is owed time. */
  overdue: {
    personId: string;
    name: string;
    /** "your mom", "your partner". */
    title: string;
    /** Months (game weeks) since you made time for them. */
    weeks: number;
    /** A conversation that could happen with them right now. */
    scriptId: string | null;
  } | null;
  rival: {
    name: string;
    /** Their best chart position and yours this week, when both are on it. */
    theirs: number | null;
    yours: number | null;
  } | null;
  /** A show booked for this month that has not been played. */
  showTonight: { key: string; name: string } | null;
  /** A song started and not finished. */
  songInProgress: boolean;
  inJail: boolean;
}

export interface NextMove {
  id: MoveId;
  title: string;
  /** The live line under the title. */
  status: string;
  /** 0..100: how much this tile matters this month. */
  urgency: number;
  /** The one tile the month is about. At most one per grid. */
  now: boolean;
  /** Greyed out, with the status saying why. */
  dim: boolean;
}

/** Below this, a tile is not "the" move no matter what else is going on. */
const NOW_FLOOR = 60;

const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;

function money(n: number): string {
  const abs = Math.abs(n);
  const body =
    abs >= 1_000_000 ? `$${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`
    : abs >= 1_000 ? `$${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}K`
    : `$${Math.round(abs)}`;
  return n < 0 ? `−${body}` : body;
}

function talk(s: MoveSnapshot): Omit<NextMove, 'now'> {
  const o = s.overdue;
  if (!o) {
    return { id: 'talk', title: 'Talk to someone', status: 'Everyone’s heard from you lately', urgency: 10, dim: false };
  }
  const who = o.title.replace(/^your /, '');
  const status =
    o.weeks >= 2
      ? `${capitalize(o.title)} hasn’t heard from you in ${months(o.weeks)}`
      : o.scriptId
        ? `${o.name} has something to say`
        : `Catch up with ${o.name}`;
  // Neglect is quiet until it is not: two months is a nudge, six is a problem.
  const urgency = Math.min(95, 20 + o.weeks * 11);
  return { id: 'talk', title: `Talk to ${who === o.title ? o.name : `your ${who}`}`, status, urgency, dim: false };
}

function music(s: MoveSnapshot): Omit<NextMove, 'now'> {
  if (s.inJail) return { id: 'music', title: 'Make music', status: 'No studio inside', urgency: 0, dim: true };
  if (s.showTonight) {
    return { id: 'music', title: 'Play tonight', status: `You’re on at ${s.showTonight.name}`, urgency: 100, dim: false };
  }
  if (s.songInProgress) {
    return { id: 'music', title: 'Finish the song', status: 'Half a record is sitting in the studio', urgency: 55, dim: false };
  }
  return { id: 'music', title: 'Make music', status: 'Start something new', urgency: 30, dim: false };
}

function cash(s: MoveSnapshot): Omit<NextMove, 'now'> {
  if (s.inJail) return { id: 'money', title: 'Make money', status: 'Not from in here', urgency: 0, dim: true };
  const net = s.money - s.debt;
  if (s.money < 0) {
    return { id: 'money', title: 'Make money', status: `You’re ${money(s.money)} in the hole`, urgency: 90, dim: false };
  }
  if (s.debt > 0 && net < 0) {
    return { id: 'money', title: 'Make money', status: `${money(s.debt)} owed, ${money(s.money)} to cover it`, urgency: 75, dim: false };
  }
  if (s.money < 500) {
    return { id: 'money', title: 'Make money', status: `${money(s.money)} to your name`, urgency: 62, dim: false };
  }
  return { id: 'money', title: 'Make money', status: `${money(s.money)} in the bank`, urgency: 15, dim: false };
}

function rival(s: MoveSnapshot): Omit<NextMove, 'now'> {
  if (s.inJail) return { id: 'rival', title: 'Your rival', status: 'They’re having a good month', urgency: 0, dim: true };
  const r = s.rival;
  if (!r) return { id: 'rival', title: 'See who’s above you', status: 'Nobody’s in your way yet', urgency: 12, dim: false };
  const title = `Go after ${r.name}`;
  if (r.theirs !== null && r.yours !== null) {
    const gap = r.yours - r.theirs; // positive: they are ahead
    if (gap > 0) {
      return {
        id: 'rival',
        title,
        status: gap <= 5 ? `${gap} place${gap === 1 ? '' : 's'} above you. Within reach` : `${gap} places above you on the chart`,
        urgency: gap <= 5 ? 66 : 40,
        dim: false,
      };
    }
    const lead = -gap;
    return {
      id: 'rival',
      title,
      status: lead === 0 ? 'Level with them' : `You’re ${lead} place${lead === 1 ? '' : 's'} ahead. Keep it`,
      urgency: 30,
      dim: false,
    };
  }
  if (r.theirs !== null) return { id: 'rival', title, status: `They’re at #${r.theirs}. You’re not on it`, urgency: 50, dim: false };
  if (r.yours !== null) return { id: 'rival', title, status: `You’re charting. They aren’t`, urgency: 20, dim: false };
  return { id: 'rival', title, status: 'Quiet, for now', urgency: 18, dim: false };
}

function self(s: MoveSnapshot): Omit<NextMove, 'now'> {
  const energy = Math.round(s.energy);
  const mind = Math.round(s.mentalHealth);
  if (energy < 20) return { id: 'self', title: 'Look after yourself', status: `Running on ${energy}% energy`, urgency: 92, dim: false };
  if (mind < 30) return { id: 'self', title: 'Look after yourself', status: 'Your head isn’t in a good place', urgency: 88, dim: false };
  if (energy < 40) return { id: 'self', title: 'Look after yourself', status: `${energy}% energy. Rest before you need to`, urgency: 58, dim: false };
  if (mind < 50) return { id: 'self', title: 'Look after yourself', status: 'You’ve been carrying a lot', urgency: 52, dim: false };
  return { id: 'self', title: 'Look after yourself', status: 'Practice, rest, or get away', urgency: 14, dim: false };
}

function nightlife(s: MoveSnapshot): Omit<NextMove, 'now'> {
  if (s.inJail) return { id: 'nightlife', title: 'Go out', status: 'Lights out at ten', urgency: 0, dim: true };
  if (s.energy < 20) return { id: 'nightlife', title: 'Go out', status: 'You’d fall asleep in the club', urgency: 4, dim: false };
  if (s.energy >= 70 && s.mentalHealth < 55) {
    return { id: 'nightlife', title: 'Go out', status: 'You’ve got the energy. Use it', urgency: 40, dim: false };
  }
  return { id: 'nightlife', title: 'Go out', status: 'Be seen. Meet people', urgency: 16, dim: false };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * The six tiles, in their fixed places, with the one that matters most this
 * month marked. Ties go to the earlier tile in the grid, so the mark never
 * flickers between two tiles that matter equally.
 */
export function nextMoves(s: MoveSnapshot): NextMove[] {
  const built = [talk(s), music(s), cash(s), rival(s), self(s), nightlife(s)];
  let top: MoveId | null = null;
  let best = NOW_FLOOR - 1;
  for (const m of built) {
    if (!m.dim && m.urgency > best) {
      best = m.urgency;
      top = m.id;
    }
  }
  const byId = new Map(built.map((m) => [m.id, { ...m, now: m.id === top }]));
  return MOVE_ORDER.map((id) => byId.get(id)!);
}
