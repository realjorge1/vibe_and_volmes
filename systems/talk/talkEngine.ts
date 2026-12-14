import type { Person } from '../../types/people';
import type { PlayerStats } from '../../types/player';
import type {
  TalkChoice,
  TalkOutcome,
  TalkScript,
  TalkState,
  TalkTone,
} from '../../types/talk';
import { fillPersonTokens, isEstranged } from '../life/peopleEngine';

/**
 * HOW A CONVERSATION WORKS.
 *
 * Pure. No stores, no randomness: the same conversation played the same way
 * lands the same, because the whole point is that what you SAID is what
 * decided it. Chance belongs in the one-shot interactions
 * (`data/life/interactions.ts`); a conversation that rolled dice at the end
 * would make every line you chose decoration.
 *
 * The engine keeps three things: which beat is on screen, what the artist
 * has said so far, and what those lines are worth. The closing read
 * (`talkOutcome`) is the only place tone is cashed in, so a conversation can
 * be warm all the way through and still end badly if warm was the wrong
 * thing to be.
 */

export interface TalkContext {
  week: number;
  energy: number;
  stats: PlayerStats;
  /** Week this script was last played with this person, if ever. */
  lastPlayedWeek?: number;
}

export type TalkAvailability = { ok: true } | { ok: false; reason: string };

/** Can this conversation happen with this person, right now? */
export function talkAvailability(script: TalkScript, person: Person, ctx: TalkContext): TalkAvailability {
  const no = (reason: string): TalkAvailability => ({ ok: false, reason });
  if (!script.roles.includes(person.role)) return no('Not with them');
  if (isEstranged(person)) return no('You cut them off');
  const r = script.requires ?? {};
  if (r.minAffinity !== undefined && person.affinity < r.minAffinity) return no('You are not there yet');
  if (r.maxAffinity !== undefined && person.affinity > r.maxAffinity) return no('No need');
  if (r.minWeek !== undefined && ctx.week < r.minWeek) return no('Later in the career');
  if (r.trait && !person.traits.includes(r.trait)) return no('Not who they are');
  if (ctx.energy < script.energyCost) return no('Too tired to get into it');
  if (
    script.cooldown !== undefined &&
    ctx.lastPlayedWeek !== undefined &&
    ctx.week - ctx.lastPlayedWeek < script.cooldown
  ) {
    return no('You just had this conversation');
  }
  return { ok: true };
}

/** Open a conversation on its first beat. */
export function startTalk(script: TalkScript, person: Person): TalkState {
  return {
    scriptId: script.id,
    personId: person.id,
    beatId: script.open,
    turns: [],
    affinity: 0,
    consequences: [],
    done: false,
  };
}

export function beatOf(script: TalkScript, beatId: string | null) {
  return beatId === null ? null : (script.beats.find((b) => b.id === beatId) ?? null);
}

export interface ReadyChoice {
  choice: TalkChoice;
  /** Why it cannot be said, or null when it can. */
  locked: string | null;
}

/**
 * The replies on offer, in the order they are written, each one marked with
 * why it cannot be said.
 *
 * Locked lines are SHOWN rather than hidden. A reply you can see but cannot
 * reach tells you something about the artist you are playing — that you are
 * not charming enough to pull this off, that they do not trust you that far
 * yet — and that is worth more than a shorter list.
 */
export function readyChoices(
  choices: readonly TalkChoice[],
  person: Person,
  stats: PlayerStats
): ReadyChoice[] {
  return choices.map((choice) => {
    if (choice.minAffinity !== undefined && person.affinity < choice.minAffinity) {
      return { choice, locked: 'They are not that close to you' };
    }
    if (choice.needs) {
      const have = stats[choice.needs.stat];
      if (typeof have === 'number' && have < choice.needs.min) {
        return { choice, locked: choice.needs.why };
      }
    }
    return { choice, locked: null };
  });
}

/**
 * Say one of the lines. Returns the conversation as it is after saying it:
 * a new state, never a mutation of the old one, so a screen can hold on to
 * what was on screen while the next beat arrives.
 */
export function say(script: TalkScript, state: TalkState, choiceId: string): TalkState {
  const beat = beatOf(script, state.beatId);
  const choice = beat?.choices.find((c) => c.id === choiceId);
  if (!beat || !choice) return state;
  const next = choice.next ?? null;
  return {
    ...state,
    beatId: next,
    turns: [...state.turns, { beatId: beat.id, choiceId: choice.id, label: choice.label, tone: choice.tone }],
    affinity: state.affinity + (choice.affinity ?? 0),
    consequences: choice.consequences ? [...state.consequences, choice.consequences] : state.consequences,
    // A beat the script does not have is the end of the conversation, not a
    // crash: a script can always end by pointing at nothing.
    done: next === null || beatOf(script, next) === null,
  };
}

// ─── How it landed ────────────────────────────────────────────────────────────

/** Which tone the artist leant on, if any one of them carried the talk. */
export function leaning(turns: readonly { tone: TalkTone }[]): TalkTone | null {
  if (turns.length === 0) return null;
  const count = new Map<TalkTone, number>();
  for (const t of turns) count.set(t.tone, (count.get(t.tone) ?? 0) + 1);
  const [top, n] = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
  // Leaning means most of it, not merely the most common of a spread.
  return n / turns.length > 0.5 ? top : null;
}

/**
 * WHAT A PERSON MAKES OF HOW YOU TALKED TO THEM.
 *
 * The same tone is not worth the same to everyone, and this is the whole
 * reason tone is tracked. Warmth lands on someone who already loves you and
 * reads as managing someone who does not. Sharpness costs you with a person
 * who is close and costs you less with someone who was never going to be.
 * Honesty is the one that holds up either way, and that is a statement about
 * the game, not an accident of the numbers.
 */
export function toneValue(tone: TalkTone, affinity: number): number {
  const close = affinity >= 40;
  const cold = affinity < 0;
  switch (tone) {
    case 'warm':
      return close ? 6 : cold ? 1 : 4;
    case 'honest':
      return 5;
    case 'cool':
      return close ? -2 : 2;
    case 'sharp':
      return close ? -7 : cold ? -2 : -5;
  }
}

/** How the conversation closes. */
export function talkOutcome(state: TalkState, person: Person, playerName: string): TalkOutcome {
  const lean = leaning(state.turns);
  // The read of how you talked is one share of a tone's worth per line said,
  // so a long conversation is not automatically a bigger swing than a short
  // one -- what you said carries that, not how long you kept them there.
  const read = state.turns.length === 0 ? 0 : toneValue(lean ?? 'cool', person.affinity);
  const affinity = Math.round(state.affinity + read);
  const mood: TalkOutcome['mood'] = affinity >= 6 ? 'good' : affinity <= -4 ? 'bad' : 'mixed';
  return {
    affinity,
    line: fillPersonTokens(closingLine(mood, lean, person), person, playerName),
    mood,
    leaning: lean,
  };
}

/** The sentence under the conversation once it is over. */
function closingLine(mood: TalkOutcome['mood'], lean: TalkTone | null, person: Person): string {
  if (mood === 'good') {
    if (lean === 'warm') return '{Title} held on a second longer than they needed to.';
    if (lean === 'honest') return '{name} looked at you properly. “Thanks for not dressing it up.”';
    if (lean === 'cool') return '{name} took it in. Whatever that was, it worked.';
    return 'It went better than it had any right to.';
  }
  if (mood === 'bad') {
    if (lean === 'sharp') return '{name} went quiet. You both know you meant it.';
    if (lean === 'cool') return '“Right,” {name} said. That was the whole reply.';
    return '{Title} left it there. Something got worse tonight.';
  }
  if (person.affinity < 0) return 'Not fixed. Not worse, either.';
  return '{name} nodded, and the conversation found its end.';
}

/** The chip under the person's name: what this talk is about, and how far in. */
export function progressLabel(script: TalkScript, state: TalkState): string {
  const total = Math.max(1, script.beats.length);
  const at = Math.min(total, state.turns.length + (state.done ? 0 : 1));
  return `${script.title} · ${at}/${total}`;
}
