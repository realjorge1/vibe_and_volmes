import type { Person } from '../../types/people';
import type { TalkOutcome, TalkScript, TalkState } from '../../types/talk';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { usePeopleStore } from '../../store/peopleStore';
import { useActivityStore } from '../../store/activityStore';
import { useTalkStore } from '../../store/talkStore';
import { vibeSignal } from '../../store/vibeStore';
import { TALK_SCRIPTS, getScript } from '../../data/talk/scripts';
import { applyConsequence } from '../events/consequenceApplicator';
import { spendEnergy } from '../live/energySystem';
import { fillPersonTokens } from '../life/peopleEngine';
import { checkIdentityNow } from '../identity/identityTick';
import { saveProgress } from '../persistence';
import { startTalk, talkAvailability, talkOutcome, type TalkAvailability } from './talkEngine';

/**
 * CONVERSATIONS, PLUGGED INTO THE GAME.
 *
 * The rules live in `talkEngine` and are pure. This is the other half: it
 * reads the stores, spends the energy, and — when the conversation is over —
 * pays out everything the artist said through the same consequence pipeline
 * every other event uses, so a line in a conversation is worth exactly what
 * the same line would be worth anywhere else.
 *
 * Nothing is applied mid-conversation. You can back out of a talk and
 * nothing has happened yet except the energy, which is the honest model: the
 * cost of a conversation is showing up to it.
 */

export interface TalkOption {
  script: TalkScript;
  availability: TalkAvailability;
}

/** Every conversation written for this person, with why each one can't happen. */
export function talksWith(person: Person): TalkOption[] {
  const player = usePlayerStore.getState().player;
  if (!player) return [];
  const week = useGameStore.getState().week;
  const talks = useTalkStore.getState();
  return TALK_SCRIPTS.filter((s) => s.roles.includes(person.role)).map((script) => ({
    script,
    availability: talkAvailability(script, person, {
      week,
      energy: player.stats.energy,
      stats: player.stats,
      lastPlayedWeek: talks.lastPlayed(person.id, script.id),
    }),
  }));
}

/** The conversations that could happen right now, best ones first. */
export function openTalks(person: Person): TalkScript[] {
  return talksWith(person)
    .filter((o) => o.availability.ok)
    .map((o) => o.script);
}

export type BeginResult =
  | { ok: true; script: TalkScript; state: TalkState; person: Person }
  | { ok: false; reason: string };

/**
 * The conversation the artist has walked into and not finished. Kept so that
 * walking back in — the screen remounting, the app coming back from the
 * background — sits you back down instead of charging the energy twice.
 */
let session: { key: string; started: TalkState } | null = null;

/** Test seam: forget any open conversation. */
export function clearTalkSession(): void {
  session = null;
}

/**
 * Walk into the conversation. The energy goes here, before a word is said,
 * because turning up is the part that costs you — once.
 */
export function beginTalk(personId: string, scriptId: string): BeginResult {
  const script = getScript(scriptId);
  const person = usePeopleStore.getState().get(personId);
  const player = usePlayerStore.getState().player;
  if (!script || !person || !player) return { ok: false, reason: 'Nothing to talk about' };

  const week = useGameStore.getState().week;
  const key = `${personId}:${scriptId}:${week}`;
  if (session?.key === key) return { ok: true, script, state: session.started, person };

  const availability = talkAvailability(script, person, {
    week,
    energy: player.stats.energy,
    stats: player.stats,
    lastPlayedWeek: useTalkStore.getState().lastPlayed(person.id, script.id),
  });
  if (!availability.ok) return { ok: false, reason: availability.reason };
  if (!spendEnergy(script.energyCost)) return { ok: false, reason: 'Too tired' };

  const started = startTalk(script, person);
  session = { key, started };
  return { ok: true, script, state: started, person };
}

export interface TalkResult {
  outcome: TalkOutcome;
  person: Person | null;
  /** Everything the conversation actually did, as lines for the result card. */
  effects: string[];
}

/**
 * The conversation is over: pay it out.
 *
 * Order matters. Consequences first (they are the concrete things — money,
 * stats, a story beat), then the relationship, then the record. The story
 * line is written last so it reads after whatever the consequences logged.
 */
export function finishTalk(script: TalkScript, state: TalkState): TalkResult {
  const people = usePeopleStore.getState();
  const person = people.get(state.personId);
  const player = usePlayerStore.getState().player;
  if (!person || !player) return { outcome: emptyOutcome(), person: null, effects: [] };

  const week = useGameStore.getState().week;
  const outcome = talkOutcome(state, person, player.artistName);
  // Over: the next time is a new conversation, and costs what one costs.
  session = null;

  const effects: string[] = [];
  for (const consequence of state.consequences) {
    const applied = applyConsequence(consequence, week);
    if (applied.flavorText) effects.push(fillPersonTokens(applied.flavorText, person, player.artistName));
  }

  people.adjustAffinity(person.id, outcome.affinity);
  people.markSeen(person.id, week);

  useTalkStore.getState().record({
    personId: person.id,
    scriptId: script.id,
    week,
    mood: outcome.mood,
    affinity: outcome.affinity,
    leaning: outcome.leaning,
  });

  // Who you give your evenings to is a signal (systems/vibe), same as any
  // other time spent with a person.
  vibeSignal(person.role === 'partner' ? 'romantic' : 'homebody');
  // How you talk to people is how you live: leaning on a tone all the way
  // through a conversation is a signal about the artist, not just the night.
  if (outcome.leaning === 'warm') vibeSignal('generous');
  else if (outcome.leaning === 'cool') vibeSignal('private');
  else if (outcome.leaning === 'sharp') vibeSignal('petty');

  useGameStore.getState().addStoryLine(outcome.line, 'personal', `talk:${script.id}`);
  useActivityStore.getState().tally('people');
  if (person.role === 'partner') useActivityStore.getState().tally('love');

  checkIdentityNow();
  saveProgress();

  return { outcome, person: usePeopleStore.getState().get(person.id) ?? null, effects };
}

function emptyOutcome(): TalkOutcome {
  return { affinity: 0, line: '', mood: 'mixed', leaning: null };
}
