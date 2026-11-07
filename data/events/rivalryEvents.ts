import type { GameEvent } from '../../types/events';

export const RIVALRY_EVENTS: GameEvent[] = [
  {
    id: 'sneak-diss',
    category: 'rivalry',
    title: 'You Just Got Sneakily Dissed',
    description:
      'A major artist dropped a track with a line that is definitely about you — but they never said your name. The internet is connecting the dots and your mentions are flooding.',
    weight: 8,
    triggers: [
      { type: 'fans_gte', value: 10000 },
      { type: 'random', value: 0.4 },
    ],
    choices: [
      {
        id: 'respond-directly',
        text: 'Address it directly. Name the person.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 10 },
            { stat: 'reputation', delta: -5 },
            { stat: 'fanLoyalty', delta: 10 },
          ],
          addTags: ['beef-active'],
          socialReaction: 'mixed',
          flavorText:
            'You name them. The beef is officially public. The internet picks sides.',
        },
      },
      {
        id: 'vague-response',
        text: 'Post something vague that only listeners will understand.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 5 },
            { stat: 'creativity', delta: 5 },
          ],
          addTags: ['beef-brewing'],
          socialReaction: 'positive',
          flavorText:
            'The subtlety earns respect. Your listeners decode it. The tension builds.',
        },
      },
      {
        id: 'ignore-diss',
        text: 'Ignore it completely. Don\'t give it oxygen.',
        consequences: {
          statChanges: [
            { stat: 'discipline', delta: 5 },
            { stat: 'mentalHealth', delta: 3 },
          ],
          flavorText:
            'The lack of response frustrates them. Some say you\'re above it. Some say you\'re scared.',
        },
      },
      {
        id: 'diss-track-response',
        text: 'Drop a diss track. No vagueness. Put them on the track.',
        consequences: {
          statChanges: [
            { stat: 'writing', delta: 8 },
            { stat: 'charisma', delta: 12 },
            { stat: 'fanLoyalty', delta: 20 },
            { stat: 'reputation', delta: -10 },
          ],
          fansDelta: 50000,
          addTags: ['diss-track-dropped', 'beef-active'],
          socialReaction: 'viral',
          flavorText:
            'The diss track shakes the internet. Streams go insane. The rivalry is fully on.',
        },
      },
    ],
    tags: ['rivalry', 'diss', 'beef'],
    cooldown: 8,
  },
  {
    id: 'direct-callout',
    category: 'rivalry',
    title: 'They Called You Out By Name',
    description:
      'No subtlety this time. A rival artist used your full artist name in an interview and said you were overrated, fake, and haven\'t earned your position. The clip is viral.',
    weight: 6,
    triggers: [
      { type: 'fans_gte', value: 30000 },
      { type: 'has_tag', tag: 'beef-brewing' },
    ],
    choices: [
      {
        id: 'go-to-war',
        text: 'Go to war. Release a diss track within 48 hours.',
        consequences: {
          statChanges: [
            { stat: 'fanLoyalty', delta: 25 },
            { stat: 'reputation', delta: -15 },
            { stat: 'writing', delta: 10 },
            { stat: 'charisma', delta: 8 },
          ],
          fansDelta: 100000,
          addTags: ['beef-active', 'diss-track-dropped'],
          socialReaction: 'viral',
          flavorText:
            'The diss track breaks the internet. The beef is a cultural moment.',
        },
      },
      {
        id: 'press-conference',
        text: 'Call a press conference and address it professionally.',
        consequences: {
          statChanges: [
            { stat: 'industryRespect', delta: 15 },
            { stat: 'charisma', delta: 10 },
            { stat: 'reputation', delta: 5 },
          ],
          fansDelta: 20000,
          socialReaction: 'positive',
          flavorText:
            'The maturity stuns everyone. You make them look childish without saying a word against them.',
        },
      },
      {
        id: 'ignore-callout',
        text: 'Post music. Don\'t respond to the noise.',
        consequences: {
          statChanges: [
            { stat: 'discipline', delta: 8 },
            { stat: 'authenticity', delta: 8 },
          ],
          socialReaction: 'mixed',
          flavorText:
            'The silence is strategic. The music you post gets compared favorably. You let the work respond.',
        },
      },
    ],
    tags: ['rivalry', 'beef', 'major'],
    cooldown: 15,
  },
  {
    id: 'stolen-collab',
    category: 'rivalry',
    title: 'They Took Your Collab',
    description:
      'A rival artist swooped in and took a collab with a producer you\'ve been building with for months. You were supposed to be next. The track drops this Friday. With their name on it.',
    weight: 7,
    triggers: [
      { type: 'fans_gte', value: 5000 },
      { type: 'has_tag', tag: 'producer-collab' },
    ],
    choices: [
      {
        id: 'call-out-theft',
        text: 'Call it out publicly. The fans need to know.',
        consequences: {
          statChanges: [
            { stat: 'reputation', delta: -8 },
            { stat: 'fanLoyalty', delta: 12 },
          ],
          addTags: ['beef-brewing'],
          socialReaction: 'mixed',
          flavorText:
            'The post gets attention. Some believe you. Some say you\'re being salty.',
        },
      },
      {
        id: 'move-different',
        text: 'Say nothing. Find a better producer and make a better record.',
        consequences: {
          statChanges: [
            { stat: 'discipline', delta: 10 },
            { stat: 'creativity', delta: 8 },
          ],
          addTags: ['motivated-by-betrayal'],
          flavorText:
            'Anger becomes fuel. You find a better situation and the product proves it.',
        },
      },
      {
        id: 'confront-producer',
        text: 'Confront the producer privately. Salvage the relationship.',
        consequences: {
          statChanges: [
            { stat: 'industryRespect', delta: 5 },
            { stat: 'charisma', delta: 5 },
          ],
          flavorText:
            'The conversation is tense. The relationship is not fully repaired but the door stays open.',
        },
      },
    ],
    tags: ['rivalry', 'betrayal', 'producer'],
    cooldown: 15,
  },
  {
    id: 'award-rivalry',
    category: 'rivalry',
    title: 'You\'re Both Up for the Same Award',
    description:
      'The category is announced. You and your main rival are both nominated. The industry is framing it as the defining showdown of the year. The fan voting starts now.',
    weight: 5,
    triggers: [
      { type: 'fans_gte', value: 50000 },
      { type: 'stat_gte', stat: 'industryRespect', value: 50 },
    ],
    choices: [
      {
        id: 'campaign-hard',
        text: 'Campaign for votes. Make it a public thing.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 8 },
            { stat: 'fanLoyalty', delta: 15 },
          ],
          fansDelta: 25000,
          socialReaction: 'positive',
          flavorText:
            'The campaign unites your fanbase. Whether you win or lose, the solidarity was real.',
        },
      },
      {
        id: 'act-above',
        text: 'Act above the politics. Let the music speak.',
        consequences: {
          statChanges: [
            { stat: 'authenticity', delta: 10 },
            { stat: 'industryRespect', delta: 8 },
          ],
          socialReaction: 'positive',
          flavorText:
            'The humility is noted by critics. The industry watches how you carry yourself.',
        },
      },
      {
        id: 'shade-rival',
        text: 'Drop a subtle dig at the rival in interviews.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 5 },
            { stat: 'reputation', delta: -8 },
          ],
          addTags: ['beef-brewing'],
          socialReaction: 'mixed',
          flavorText:
            'The digs go viral. The award show becomes appointment television.',
        },
      },
    ],
    tags: ['rivalry', 'awards', 'competition'],
    cooldown: 20,
  },
  {
    id: 'peace-offering',
    category: 'rivalry',
    title: 'The Rival Reached Out for Peace',
    description:
      'Out of nowhere, your rival\'s team sent a message. They want to squash it. No specific reason given. Could be strategic. Could be genuine.',
    weight: 5,
    triggers: [
      { type: 'has_tag', tag: 'beef-active' },
      { type: 'week_gte', value: 3 },
    ],
    choices: [
      {
        id: 'accept-peace',
        text: 'Accept it. Life is too short for lasting beef.',
        consequences: {
          statChanges: [
            { stat: 'reputation', delta: 12 },
            { stat: 'industryRespect', delta: 10 },
          ],
          addTags: ['former-rival'],
          removeTags: ['beef-active'],
          socialReaction: 'positive',
          flavorText:
            'The reconciliation is posted. The internet is shocked. Both fanbases are relieved.',
        },
      },
      {
        id: 'reject-peace',
        text: 'Reject it publicly. The damage was done.',
        consequences: {
          statChanges: [
            { stat: 'fanLoyalty', delta: 10 },
            { stat: 'reputation', delta: -8 },
          ],
          socialReaction: 'mixed',
          flavorText:
            'The rejection hardens your brand. Your fans think you\'re locked in. The industry thinks you\'re stubborn.',
        },
      },
      {
        id: 'collab-from-beef',
        text: 'Propose turning the beef into a collab. Money over drama.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 15 },
            { stat: 'creativity', delta: 8 },
            { stat: 'industryRespect', delta: 15 },
          ],
          fansDelta: 80000,
          removeTags: ['beef-active'],
          addTags: ['former-rival', 'collab-history'],
          socialReaction: 'viral',
          flavorText:
            'The collab announcement breaks the internet. Former enemies making music together is the story of the year.',
        },
      },
    ],
    tags: ['rivalry', 'resolution', 'beef'],
    cooldown: 5,
  },
  {
    id: 'chart-competition',
    category: 'rivalry',
    title: 'You\'re Releasing the Same Week as Your Rival',
    description:
      'The schedules clash. You both announced Friday drops. The fans are picking sides. The label wants you to move your date. You refuse. It\'s war at the chart.',
    variants: [
      {
        title: 'Same Friday as {rival}',
        description: 'You and {rival} announced the same Friday within an hour of each other. Nobody is moving. The {genre} blogs have already made the split-screen graphic.',
      },
      {
        title: 'A Date Neither of You Will Move',
        description: '{rival} drops the same day you do. {label} spent twenty minutes explaining why you should move it and you spent one word declining.',
      },
      {
        title: 'Picking Sides',
        description: 'Two records, one Friday, and every playlist and radio show in {city} being asked to choose. The chart will settle it in nine days.',
      },
    ],
    weight: 7,
    triggers: [
      { type: 'has_released_track' },
      { type: 'fans_gte', value: 20000 },
    ],
    choices: [
      {
        id: 'hold-release',
        text: 'Hold the release date. You were here first.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 8 },
            { stat: 'fanLoyalty', delta: 10 },
          ],
          socialReaction: 'positive',
          addTags: ['chart-battle'],
          flavorText:
            'The chart battle begins. Fans stream war is declared. The numbers will decide everything.',
        },
      },
      {
        id: 'move-date',
        text: 'Move your date strategically. Pick a clearer week.',
        consequences: {
          statChanges: [
            { stat: 'discipline', delta: 5 },
            { stat: 'industryRespect', delta: 5 },
          ],
          flavorText:
            'You move. Some see it as smart chess. Others think you blinked.',
        },
      },
    ],
    tags: ['rivalry', 'charts', 'competition'],
    cooldown: 10,
  },
  {
    id: 'mutual-fan-war',
    category: 'rivalry',
    title: 'The Fan War Is Getting Dangerous',
    description:
      'What started as chart competition escalated to your fans and their fans sharing addresses, hacking accounts, and coordinating harassment campaigns. Both artists are being held responsible.',
    weight: 4,
    triggers: [
      { type: 'has_tag', tag: 'chart-battle' },
      { type: 'has_tag', tag: 'enabled-fanbase' },
    ],
    choices: [
      {
        id: 'mutual-call-truce',
        text: 'Reach out to the rival. Joint post calling it off.',
        consequences: {
          statChanges: [
            { stat: 'reputation', delta: 15 },
            { stat: 'industryRespect', delta: 12 },
          ],
          removeTags: ['chart-battle', 'beef-active'],
          socialReaction: 'positive',
          flavorText:
            'The joint post goes viral. Both artists look mature. The press runs positive coverage for days.',
        },
      },
      {
        id: 'blame-them',
        text: 'Publicly blame their fanbase. Your fans are just defending themselves.',
        consequences: {
          statChanges: [
            { stat: 'fanLoyalty', delta: 15 },
            { stat: 'reputation', delta: -20 },
            { stat: 'industryRespect', delta: -15 },
          ],
          socialReaction: 'negative',
          flavorText:
            'The blame war escalates. Industry insiders start distancing themselves from both camps.',
        },
      },
    ],
    tags: ['rivalry', 'fans', 'danger'],
    cooldown: 20,
    unique: false,
  },
  // ─── More rivals (2026-10 content pass) ────────────────────────────────────
  {
    id: 'rival-same-producer',
    category: 'rivalry',
    title: '{rival} Booked Your Producer',
    description:
      'The producer who made your best song just posted a studio selfie with {rival}. Same room, same board, same snare you thought was yours.',
    weight: 5,
    triggers: [{ type: 'fans_gte', value: 5_000 }],
    cooldown: 30,
    tags: ['rivalry', 'studio'],
    choices: [
      {
        id: 'shrug',
        text: 'It’s a business. Book someone new.',
        consequences: {
          statChanges: [{ stat: 'creativity', delta: 3 }],
          flavorText: 'You found a kid in a basement with a sound nobody’s heard. Sometimes losing a producer is how you find the next one.',
        },
      },
      {
        id: 'call',
        text: 'Call the producer. Loyalty matters.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: -2 }],
          rivalryIntensityDelta: { delta: 8 },
          flavorText: 'The producer said “it’s just work, man.” {rival} heard about the call by dinner.',
        },
      },
    ],
  },
  {
    id: 'rival-birthday-party',
    category: 'rivalry',
    title: 'Same Party, Same Room',
    description:
      'A friend you share with {rival} is throwing a birthday party. You’re both invited. Everybody there knows it, and some people are only coming to watch.',
    weight: 5,
    triggers: [{ type: 'rivalry_intensity_gte', value: 25 }],
    cooldown: 30,
    tags: ['rivalry', 'nightlife'],
    choices: [
      {
        id: 'talk',
        text: 'Walk over and say hi first.',
        consequences: {
          rivalryIntensityDelta: { delta: -12 },
          warSwing: 4,
          statChanges: [{ stat: 'charisma', delta: 2 }],
          flavorText: 'You walked over. {rival} looked surprised, then laughed. You talked for ten minutes about nothing. The room exhaled.',
        },
      },
      {
        id: 'ignore',
        text: 'Opposite corners all night.',
        consequences: {
          rivalryIntensityDelta: { delta: 3 },
          flavorText: 'Two corners, one party, a hundred people glancing back and forth. Somebody posted a photo that looks like a boxing poster.',
        },
      },
      {
        id: 'skip',
        text: 'Send a gift and stay home.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 2 }],
          flavorText: 'You sent a good gift. {rival} showed up and was, apparently, unbearable. Your friend thanked you for staying home.',
        },
      },
    ],
  },
  {
    id: 'rival-fake-account',
    category: 'rivalry',
    title: 'A Fake {rival} Account',
    description:
      'Someone made an account pretending to be {rival} and is posting awful things about you. Half the internet thinks it’s real. {rival} hasn’t said anything yet.',
    weight: 4,
    triggers: [{ type: 'fans_gte', value: 20_000 }],
    cooldown: 40,
    tags: ['rivalry', 'social'],
    choices: [
      {
        id: 'clear',
        text: 'Post that it’s fake, even though it helps them.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: 3 }],
          rivalryIntensityDelta: { delta: -8 },
          warSwing: 5,
          flavorText: 'You cleared {rival}’s name before they did. People noticed which of you did it first.',
        },
      },
      {
        id: 'let',
        text: 'Let it run. Not your problem.',
        consequences: {
          rivalryIntensityDelta: { delta: 10 },
          statChanges: [{ stat: 'reputation', delta: -1 }],
          flavorText: 'It ran for a week before anyone took it down. {rival} assumes you knew. You did.',
        },
      },
    ],
  },
  {
    id: 'rival-health-scare',
    category: 'rivalry',
    title: '{rival} Is in the Hospital',
    description:
      'News broke an hour ago: {rival} collapsed after a show and is in the hospital. Nobody knows how bad. Your phone is full of people waiting to see what you say.',
    weight: 3,
    triggers: [{ type: 'rivalry_intensity_gte', value: 20 }, { type: 'random', value: 0.4 }],
    cooldown: 60,
    tags: ['rivalry'],
    choices: [
      {
        id: 'kind',
        text: 'Post something kind. Mean it.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: 4 }],
          rivalryIntensityDelta: { delta: -20 },
          warSwing: 6,
          flavorText: '{rival} pulled through. Weeks later they sent a one-line message: “saw what you posted. thank you.”',
        },
      },
      {
        id: 'private',
        text: 'Send flowers. Say nothing in public.',
        consequences: {
          rivalryIntensityDelta: { delta: -10 },
          flavorText: 'Nobody knows you sent flowers except {rival}, which was the point.',
        },
      },
    ],
  },
  {
    id: 'rival-copied-era',
    category: 'rivalry',
    title: '{rival}’s New Look Is Your Old One',
    description:
      'The colors, the fonts, the haircut, even the way the cover is lit. {rival}’s new era looks exactly like yours did. Your fans have made comparison slides.',
    weight: 4,
    triggers: [{ type: 'fans_gte', value: 50_000 }],
    cooldown: 40,
    tags: ['rivalry', 'era'],
    choices: [
      {
        id: 'flattered',
        text: '“Flattered.” One word. Post it.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 3 }],
          warSwing: 6,
          socialReaction: 'viral',
          flavorText: 'One word, a million likes. {rival}’s comments are now entirely about you.',
        },
      },
      {
        id: 'evolve',
        text: 'Change your look completely. Stay ahead.',
        consequences: {
          statChanges: [{ stat: 'creativity', delta: 4 }],
          flavorText: 'By the time their era peaked, yours had moved on. Being copied is a compliment you can only enjoy from the front.',
        },
      },
    ],
  },
  {
    id: 'rival-shared-stage',
    category: 'rivalry',
    title: 'Back to Back on the Bill',
    description:
      'The festival put you and {rival} back to back on the same stage. Whoever goes second gets the bigger crowd. The organizers want you two to sort it out.',
    weight: 4,
    triggers: [{ type: 'fans_gte', value: 30_000 }, { type: 'not_in_jail' }],
    cooldown: 36,
    tags: ['rivalry', 'performance'],
    choices: [
      {
        id: 'first',
        text: 'Go first. Burn the stage down for them.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 3 }, { stat: 'energy', delta: -10 }],
          warSwing: 7,
          fansDelta: 3_000,
          flavorText: 'You left the crowd so tired that half of them sat down for {rival}’s set. The clips are brutal for them.',
        },
      },
      {
        id: 'second',
        text: 'Demand the later slot.',
        consequences: {
          rivalryIntensityDelta: { delta: 6 },
          fansDelta: 2_000,
          flavorText: 'You got the slot and the bigger crowd. You also got a reputation with the festival as someone who negotiates through the press.',
        },
      },
    ],
  },
];
