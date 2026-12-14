import type { TalkScript } from '../../types/talk';

/**
 * THE CONVERSATIONS.
 *
 * Each one is a small graph: they say something, you pick what to say back,
 * and the reply decides what they say next. Three rules held throughout:
 *
 *  1. Every choice is a line a person would actually say out loud. None of
 *     them is "Be nice (+5)". The tone is carried by the words.
 *  2. No choice is the right one. Warm costs you with someone who wants the
 *     truth; sharp is sometimes the only honest thing in the room.
 *  3. The conversation is about something — money, time, fear, the work —
 *     and it ends having moved it, not having filled a bar.
 *
 * Tokens: {name}, {title} ("your mom"), {Title}, {playerName}.
 */
export const TALK_SCRIPTS: TalkScript[] = [
  // ─── Family ─────────────────────────────────────────────────────────────────
  {
    id: 'are-you-eating',
    title: 'Checking in',
    roles: ['parent'],
    place: 'cafe',
    energyCost: 8,
    cooldown: 6,
    open: 'open',
    beats: [
      {
        id: 'open',
        line: 'You look thin. I’m not starting anything, I’m just saying what I see.',
        line2: 'Sit down. Are you eating?',
        choices: [
          {
            id: 'yes',
            label: 'I’m eating. I’m just working.',
            tone: 'cool',
            next: 'working',
          },
          {
            id: 'truth',
            label: 'Honestly? Not much. It’s been a run.',
            tone: 'honest',
            affinity: 3,
            next: 'truth',
          },
          {
            id: 'snap',
            label: 'You say that every time I see you.',
            tone: 'sharp',
            affinity: -4,
            next: 'snap',
          },
        ],
      },
      {
        id: 'working',
        line: '“Working.” That’s the word you’ve used since you were nineteen.',
        choices: [
          {
            id: 'proof',
            label: 'It’s different now. People know the songs.',
            tone: 'warm',
            affinity: 2,
            next: 'proud',
          },
          {
            id: 'tired',
            label: 'I know. I don’t have another word for it yet.',
            tone: 'honest',
            affinity: 4,
            next: 'truth',
          },
        ],
      },
      {
        id: 'truth',
        line: '{Title} doesn’t say anything for a moment. Then: “Come on Sunday. I’ll cook. You don’t have to talk to anyone.”',
        choices: [
          {
            id: 'accept',
            label: 'Sunday. I’ll be there.',
            tone: 'warm',
            affinity: 6,
            consequences: {
              statChanges: [{ stat: 'mentalHealth', delta: 6 }],
              mentalChanges: [{ axis: 'isolation', delta: -8 }],
              flavorText: 'You said yes to Sunday at {title}’s, and meant it.',
            },
          },
          {
            id: 'maybe',
            label: 'I’ll try. I can’t promise.',
            tone: 'cool',
            affinity: 1,
            hint: 'They have heard this before',
          },
          {
            id: 'cant',
            label: 'I can’t. There’s a session.',
            tone: 'honest',
            affinity: -2,
            consequences: { flavorText: 'You chose the session over Sunday, and said so plainly.' },
          },
        ],
      },
      {
        id: 'proud',
        line: '“I know people know the songs.” {Title} taps the table. “I’m not asking about the songs.”',
        choices: [
          {
            id: 'soften',
            label: 'I know. I’m sorry. Ask me again.',
            tone: 'warm',
            affinity: 5,
            next: 'truth',
          },
          {
            id: 'hold',
            label: 'Then ask me something else.',
            tone: 'sharp',
            affinity: -5,
          },
        ],
      },
      {
        id: 'snap',
        line: '“Because every time I see you it’s true.” {Title} picks their coat off the chair, then puts it back down.',
        choices: [
          {
            id: 'apologise',
            label: 'That came out wrong. Sit down.',
            tone: 'warm',
            affinity: 4,
            next: 'truth',
          },
          {
            id: 'double',
            label: 'Maybe see me less, then.',
            tone: 'sharp',
            affinity: -8,
            consequences: {
              statChanges: [{ stat: 'mentalHealth', delta: -5 }],
              flavorText: 'You said something to {name} you can’t take back over coffee.',
            },
          },
        ],
      },
    ],
  },

  // ─── Manager ────────────────────────────────────────────────────────────────
  {
    id: 'the-ask',
    title: 'The ask',
    roles: ['manager'],
    place: 'office',
    energyCost: 10,
    cooldown: 8,
    requires: { minWeek: 6 },
    open: 'open',
    beats: [
      {
        id: 'open',
        line: 'I’m going to say a number and you’re going to hate it. The slot is yours if you want it, but they’re paying scale.',
        line2: 'I can push. Pushing costs us something with them later.',
        choices: [
          {
            id: 'push',
            label: 'Push. I’m not the cheap option any more.',
            tone: 'sharp',
            affinity: 1,
            next: 'pushed',
          },
          {
            id: 'take',
            label: 'Take it. The room matters more than the fee.',
            tone: 'cool',
            affinity: 3,
            next: 'took',
          },
          {
            id: 'ask',
            label: 'What would you do if it was your name on it?',
            tone: 'honest',
            affinity: 5,
            next: 'advice',
          },
        ],
      },
      {
        id: 'advice',
        line: '{name} sits back. “I’d take it, and I’d make sure everyone in that building knew who you were by the time you left.”',
        choices: [
          {
            id: 'follow',
            label: 'Then that’s what we do.',
            tone: 'warm',
            affinity: 6,
            next: 'took',
          },
          {
            id: 'override',
            label: 'Noted. Push anyway.',
            tone: 'cool',
            next: 'pushed',
          },
        ],
      },
      {
        id: 'pushed',
        line: '“Alright.” {name} is already typing. “If they say no, we don’t get asked twice.”',
        choices: [
          {
            id: 'own',
            label: 'Then they say no. That’s on me.',
            tone: 'honest',
            affinity: 4,
            consequences: {
              statChanges: [{ stat: 'industryRespect', delta: 3 }],
              flavorText: 'You told {name} to push, and put your own name behind the risk.',
            },
          },
          {
            id: 'blame',
            label: 'Make sure they don’t say no.',
            tone: 'sharp',
            affinity: -6,
            consequences: { flavorText: 'You handed {name} a problem and called it an instruction.' },
          },
        ],
      },
      {
        id: 'took',
        line: '“Done.” {name} closes the laptop. “Wear something they’ll photograph.”',
        choices: [
          {
            id: 'thanks',
            label: 'Thank you. For the honest number.',
            tone: 'warm',
            affinity: 5,
            consequences: {
              statChanges: [{ stat: 'industryRespect', delta: 2 }],
              flavorText: 'You took the room over the money, and {name} noticed you took the advice.',
            },
          },
          {
            id: 'next',
            label: 'What’s next on the list?',
            tone: 'cool',
            affinity: 1,
          },
        ],
      },
    ],
  },

  // ─── Partner ────────────────────────────────────────────────────────────────
  {
    id: 'the-calendar',
    title: 'The calendar',
    roles: ['partner'],
    place: 'home',
    energyCost: 9,
    cooldown: 8,
    open: 'open',
    beats: [
      {
        id: 'open',
        line: '{name} has your tour routing open on their phone. They’ve been looking at it for a while.',
        line2: '“There’s no week in here. Not one. Through to the end of the year.”',
        choices: [
          {
            id: 'defend',
            label: 'This is the year it happens. You know that.',
            tone: 'cool',
            next: 'defend',
          },
          {
            id: 'see',
            label: 'You’re right. I didn’t look at it like that.',
            tone: 'honest',
            affinity: 5,
            next: 'see',
          },
          {
            id: 'carve',
            label: 'Pick a week. I’ll move whatever’s in it.',
            tone: 'warm',
            affinity: 7,
            minAffinity: 20,
            next: 'carve',
          },
        ],
      },
      {
        id: 'defend',
        line: '“I do know that. I’ve known it for two years.” They put the phone face down.',
        choices: [
          {
            id: 'hear',
            label: 'And you’ve never once asked me to stop.',
            tone: 'honest',
            affinity: 4,
            next: 'see',
          },
          {
            id: 'dismiss',
            label: 'Then you know how this works.',
            tone: 'sharp',
            affinity: -7,
            consequences: {
              mentalChanges: [{ axis: 'isolation', delta: 6 }],
              flavorText: 'You won the argument with {name}, which was not the thing to win.',
            },
          },
        ],
      },
      {
        id: 'see',
        line: '“I’m not asking you to be smaller.” {name} finally looks up. “I’m asking to be in it somewhere.”',
        choices: [
          {
            id: 'bring',
            label: 'Come out with me. Two weeks, the good cities.',
            tone: 'warm',
            affinity: 8,
            consequences: {
              statChanges: [{ stat: 'mentalHealth', delta: 5 }],
              mentalChanges: [{ axis: 'isolation', delta: -10 }],
              flavorText: '{name} is coming out on the road with you for two weeks.',
            },
          },
          {
            id: 'week',
            label: 'One week, cleared. I’ll tell them tonight.',
            tone: 'honest',
            affinity: 6,
            consequences: {
              statChanges: [{ stat: 'energy', delta: -6 }],
              flavorText: 'You cleared a week off the routing for {name}, and told the team the same night.',
            },
            hint: 'Costs you a week of momentum',
          },
          {
            id: 'after',
            label: 'After this run. I mean it this time.',
            tone: 'cool',
            affinity: -1,
          },
        ],
      },
      {
        id: 'carve',
        line: '{name} scrolls, picks a week in the middle of everything, and turns the screen around. “That one.”',
        choices: [
          {
            id: 'done',
            label: 'Then it’s gone. Nobody books it.',
            tone: 'warm',
            affinity: 8,
            consequences: {
              statChanges: [{ stat: 'mentalHealth', delta: 7 }],
              mentalChanges: [{ axis: 'isolation', delta: -10 }],
              flavorText: 'You blacked out a week in the middle of the run, for {name}.',
            },
          },
        ],
      },
    ],
  },

  // ─── Producer ───────────────────────────────────────────────────────────────
  {
    id: 'the-verse',
    title: 'The verse',
    roles: ['producer'],
    place: 'studio',
    energyCost: 10,
    cooldown: 5,
    open: 'open',
    beats: [
      {
        id: 'open',
        line: '{name} plays it back twice, then kills the monitors in the middle of the second chorus.',
        line2: '“The verse is a lie. Everything else is you. That verse is somebody you heard.”',
        choices: [
          {
            id: 'defend',
            label: 'That verse is the hook. Leave it.',
            tone: 'sharp',
            next: 'defend',
          },
          {
            id: 'agree',
            label: 'I know. I’ve known since Tuesday.',
            tone: 'honest',
            affinity: 6,
            next: 'rewrite',
          },
          {
            id: 'ask',
            label: 'What would you put there instead?',
            tone: 'warm',
            affinity: 3,
            next: 'theirs',
          },
        ],
      },
      {
        id: 'defend',
        line: '“It is the hook. That’s why it’s the problem.” {name} shrugs. “Your record.”',
        choices: [
          {
            id: 'keep',
            label: 'My record. It stays.',
            tone: 'cool',
            affinity: -3,
            consequences: { flavorText: 'You kept the verse {name} called a lie.' },
          },
          {
            id: 'relent',
            label: 'Say the thing you’re not saying.',
            tone: 'honest',
            affinity: 5,
            next: 'rewrite',
          },
        ],
      },
      {
        id: 'theirs',
        line: '“Nothing. That’s the point — I’d take it out and see if the song misses it.”',
        choices: [
          {
            id: 'try',
            label: 'Pull it. Let’s hear the hole.',
            tone: 'honest',
            affinity: 5,
            next: 'rewrite',
          },
          {
            id: 'no',
            label: 'A song with a hole in it is a demo.',
            tone: 'sharp',
            affinity: -4,
          },
        ],
      },
      {
        id: 'rewrite',
        line: '{name} loops eight bars and leaves the room. The light stays red. You have about an hour before anyone comes back.',
        choices: [
          {
            id: 'write',
            label: 'Write the true version.',
            tone: 'honest',
            affinity: 4,
            needs: { stat: 'talent', min: 35, why: 'You can hear it. You can’t write it yet.' },
            consequences: {
              statChanges: [
                { stat: 'talent', delta: 2 },
                { stat: 'energy', delta: -10 },
              ],
              flavorText: 'You rewrote the verse alone in a red-lit room, and it is yours now.',
            },
            hint: 'An hour of real work',
          },
          {
            id: 'sit',
            label: 'Sit with it. Come back tomorrow.',
            tone: 'cool',
            affinity: 1,
            consequences: { flavorText: 'You left the verse unfinished and the loop running.' },
          },
        ],
      },
    ],
  },

  // ─── Friend ─────────────────────────────────────────────────────────────────
  {
    id: 'before-you-were',
    title: 'Before you were',
    roles: ['friend', 'sibling'],
    place: 'street',
    energyCost: 7,
    cooldown: 7,
    open: 'open',
    beats: [
      {
        id: 'open',
        line: 'Somebody stops you on the pavement mid-sentence, takes a photo, and walks off without a word.',
        line2: '{name} watches them go. “Does that still feel like anything?”',
        choices: [
          {
            id: 'no',
            label: 'No. That’s the part nobody warns you about.',
            tone: 'honest',
            affinity: 5,
            next: 'honest',
          },
          {
            id: 'love',
            label: 'Every time. That’s the job working.',
            tone: 'warm',
            affinity: 2,
            next: 'love',
          },
          {
            id: 'brush',
            label: 'It’s a Tuesday. Where were we?',
            tone: 'cool',
            affinity: 1,
            next: 'brush',
          },
        ],
      },
      {
        id: 'honest',
        line: '“Good.” {name} starts walking again. “I was worried you’d say yes.”',
        choices: [
          {
            id: 'why',
            label: 'Why would that worry you?',
            tone: 'honest',
            affinity: 3,
            next: 'answer',
          },
          {
            id: 'thanks',
            label: 'You’re the only one who asks.',
            tone: 'warm',
            affinity: 6,
            consequences: {
              statChanges: [{ stat: 'mentalHealth', delta: 5 }],
              mentalChanges: [{ axis: 'isolation', delta: -7 }],
              flavorText: 'On a normal street, {name} asked you a question nobody else asks.',
            },
          },
        ],
      },
      {
        id: 'answer',
        line: '“Because the ones who say yes stop calling.” They say it like a fact, not an accusation.',
        choices: [
          {
            id: 'promise',
            label: 'I’ll keep calling.',
            tone: 'warm',
            affinity: 7,
            consequences: {
              mentalChanges: [{ axis: 'isolation', delta: -8 }],
              flavorText: 'You told {name} you would keep calling. They wrote it down somewhere in their head.',
            },
          },
          {
            id: 'cant',
            label: 'I can’t promise that and you know it.',
            tone: 'honest',
            affinity: 4,
            consequences: { flavorText: 'You refused {name} a promise you weren’t sure you could keep.' },
          },
        ],
      },
      {
        id: 'love',
        line: '{name} laughs. “You used to hide in the toilets at open mics.”',
        choices: [
          {
            id: 'both',
            label: 'Both things are true.',
            tone: 'honest',
            affinity: 5,
            next: 'honest',
          },
          {
            id: 'dismiss',
            label: 'Different person.',
            tone: 'sharp',
            affinity: -5,
            consequences: { flavorText: 'You told {name} the person they knew was a different person.' },
          },
        ],
      },
      {
        id: 'brush',
        line: '“Nowhere. You were telling me nothing, like usual.” It is almost a joke.',
        choices: [
          {
            id: 'open-up',
            label: 'Ask me again and I’ll answer properly.',
            tone: 'honest',
            affinity: 5,
            next: 'honest',
          },
          {
            id: 'keep-walking',
            label: 'Keep walking. I’m fine.',
            tone: 'cool',
            affinity: -2,
          },
        ],
      },
    ],
  },

  // ─── Team ───────────────────────────────────────────────────────────────────
  {
    id: 'the-story',
    title: 'The story',
    roles: ['publicist'],
    place: 'backstage',
    energyCost: 8,
    cooldown: 6,
    requires: { minWeek: 10 },
    open: 'open',
    beats: [
      {
        id: 'open',
        line: '“They’re going to ask about last month. I need to know what you’re going to say before you say it.”',
        line2: '{name} has three versions written down. None of them is exactly true.',
        choices: [
          {
            id: 'truth',
            label: 'I’ll tell them what actually happened.',
            tone: 'honest',
            affinity: 4,
            next: 'truth',
          },
          {
            id: 'script',
            label: 'Give me the safest one.',
            tone: 'cool',
            affinity: 2,
            next: 'script',
          },
          {
            id: 'refuse',
            label: 'I’m not answering it at all.',
            tone: 'sharp',
            next: 'refuse',
          },
        ],
      },
      {
        id: 'truth',
        line: '“Then say it once, in your own words, and don’t say it again all week.” {name} puts the notes away.',
        choices: [
          {
            id: 'ok',
            label: 'Once. Then it’s done.',
            tone: 'honest',
            affinity: 5,
            consequences: {
              statChanges: [{ stat: 'reputation', delta: 3 }],
              flavorText: 'You told the truth about last month, once, and let it stand.',
            },
          },
        ],
      },
      {
        id: 'script',
        line: '“Safest is the boring one. Boring works. Boring is a week nobody writes about.”',
        choices: [
          {
            id: 'take',
            label: 'Boring it is.',
            tone: 'cool',
            affinity: 3,
            consequences: {
              statChanges: [{ stat: 'reputation', delta: 1 }],
              flavorText: 'You took the boring answer. Nobody wrote about it, which was the point.',
            },
          },
          {
            id: 'switch',
            label: 'Actually — no. I’ll just say it straight.',
            tone: 'honest',
            affinity: 3,
            next: 'truth',
          },
        ],
      },
      {
        id: 'refuse',
        line: '“You can do that.” A pause. “They’ll write the version where you refused.”',
        choices: [
          {
            id: 'fine',
            label: 'Let them.',
            tone: 'sharp',
            affinity: -3,
            consequences: {
              statChanges: [{ stat: 'reputation', delta: -2 }],
              flavorText: 'You refused the question and let the room write what it liked.',
            },
          },
          {
            id: 'relent',
            label: 'Fine. Give me the words.',
            tone: 'cool',
            affinity: 2,
            next: 'script',
          },
        ],
      },
    ],
  },
];

export function getScript(id: string): TalkScript | undefined {
  return TALK_SCRIPTS.find((s) => s.id === id);
}

/** Every conversation written for someone in this role. */
export function scriptsForRole(role: string): TalkScript[] {
  return TALK_SCRIPTS.filter((s) => (s.roles as readonly string[]).includes(role));
}
