import type { EventConsequence } from './events';
import type { PersonRole } from './people';
import type { PlayerStats } from './player';

/**
 * A CONVERSATION.
 *
 * The game already had interactions: pick an action, roll an outcome, read a
 * line. That is a slot machine with a person's face on it. A conversation is
 * the other thing — somebody says something, you choose what to say back,
 * and what you said changes what they say next.
 *
 * A script is a small graph of beats. Every edge is a line the artist could
 * actually say, every edge carries a tone, and the tones are remembered: how
 * the conversation lands at the end depends on how you talked through it,
 * not on a dice roll at the door.
 */

/** How a line is said. The one thing the conversation keeps score of. */
export type TalkTone =
  /** Kind, generous, reassuring. */
  | 'warm'
  /** Measured, guarded, professional. */
  | 'cool'
  /** Cutting. Honest in a way that costs something. */
  | 'sharp'
  /** Straight, without softening it. */
  | 'honest';

/** Where the conversation happens — it picks the room you see behind it. */
export type TalkPlace =
  | 'cafe'
  | 'home'
  | 'studio'
  | 'backstage'
  | 'street'
  | 'car'
  | 'office'
  | 'party'
  | 'hotel';

export interface TalkChoice {
  id: string;
  /** What the artist says. Supports the person tokens. */
  label: string;
  tone: TalkTone;
  /** The beat this leads to. Omitted means the conversation ends here. */
  next?: string;
  /** What saying it does to how they feel about you, before tone is weighed. */
  affinity?: number;
  /** A stat this line needs to land. Below it, the line is there but locked. */
  needs?: { stat: keyof PlayerStats; min: number; why: string };
  /** Only offered once they already feel this way about you. */
  minAffinity?: number;
  /** Anything beyond the relationship: money, stats, a story beat. */
  consequences?: EventConsequence;
  /** Printed under the choice, so a real cost is never a surprise. */
  hint?: string;
}

export interface TalkBeat {
  id: string;
  /** What they say. */
  line: string;
  /** A second line of theirs, when one is not enough. */
  line2?: string;
  /** Up to three replies. A beat with none is the last thing they say. */
  choices: TalkChoice[];
}

export interface TalkScript {
  id: string;
  /** The chip at the top of the scene: what this conversation is about. */
  title: string;
  /** Who it can happen with. */
  roles: PersonRole[];
  place: TalkPlace;
  energyCost: number;
  /** Gates, checked before it is offered. */
  requires?: {
    minAffinity?: number;
    maxAffinity?: number;
    /** Career week it unlocks at. */
    minWeek?: number;
    /** A trait the person must have. */
    trait?: string;
  };
  /** Weeks before it can happen with the same person again. */
  cooldown?: number;
  /** Beat id the conversation opens on. */
  open: string;
  beats: TalkBeat[];
}

/** What the artist said, in order, as the conversation runs. */
export interface TalkTurn {
  beatId: string;
  choiceId: string;
  label: string;
  tone: TalkTone;
}

export interface TalkState {
  scriptId: string;
  personId: string;
  /** The beat on screen, or null once the conversation is over. */
  beatId: string | null;
  turns: TalkTurn[];
  /** Affinity banked from the choices so far, before the closing read. */
  affinity: number;
  /** Consequences the choices picked up, applied when it ends. */
  consequences: EventConsequence[];
  done: boolean;
}

/** How the whole conversation landed. */
export interface TalkOutcome {
  /** Total affinity swing, choices plus the read of how you talked. */
  affinity: number;
  /** The one line that closes the scene. */
  line: string;
  /** Which way it went, for the colour of the closing card. */
  mood: 'good' | 'mixed' | 'bad';
  /** The tone the artist leant on, if they leant on one. */
  leaning: TalkTone | null;
}
