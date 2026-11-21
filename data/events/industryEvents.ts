import type { GameEvent } from '../../types/events';

/**
 * Phase 3 events. These are the data-driven hooks that let the Phase 1
 * event engine spawn Phase 3 system state (contract offers, interviews,
 * controversies, rivalry heat, mental pressure) via the extended
 * consequence fields. No system logic lives here — only content.
 */
export const INDUSTRY_EVENTS: GameEvent[] = [
  {
    id: 'p3-indie-offer',
    category: 'opportunity',
    title: 'An Indie Label Wants a Meeting',
    description:
      'A respected indie label has been watching your numbers climb. They want to talk a real deal — modest money, but creative freedom and a genuine push.',
    weight: 7,
    triggers: [
      { type: 'fans_gte', value: 5_000 },
      { type: 'lacks_contract' },
      { type: 'lacks_tag', tag: 'indie-for-life' },
    ],
    choices: [
      {
        id: 'hear-them-out',
        text: 'Hear them out.',
        consequences: {
          spawnContractOfferTier: 'indie',
          statChanges: [{ stat: 'industryRespect', delta: 4 }],
          flavorText: 'They put an offer on the table. It is sitting in your inbox.',
        },
      },
      {
        id: 'stay-indie',
        text: 'Stay fully independent.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 8 }],
          socialReaction: 'positive',
          flavorText: 'You pass. The underground respects the conviction.',
        },
      },
    ],
    tags: ['label', 'phase3'],
    cooldown: 8,
  },
  {
    id: 'p3-major-circling',
    category: 'opportunity',
    title: 'The Majors Are Circling',
    description:
      'A major label A&R flew out to see you. The money is life-changing. So is the fine print.',
    variants: [
      {
        title: 'An A&R Flew Out',
        description: 'A major\'s A&R came to {city} to watch you from the back of a room, then bought drinks and said {song} is "a great starting point", which is a sentence with a lot in it.',
      },
      {
        title: 'The Majors Are Circling',
        description: 'Two of them now, calling separately, each pretending the other is not interested. The money is life-changing. So is clause fourteen.',
      },
    ],
    weight: 6,
    triggers: [
      { type: 'fans_gte', value: 200_000 },
      { type: 'stat_gte', stat: 'industryRespect', value: 35 },
    ],
    choices: [
      {
        id: 'take-meeting',
        text: 'Take the meeting.',
        consequences: {
          spawnContractOfferTier: 'major',
          flavorText: 'A major-label offer materializes. This decision will define your career.',
        },
      },
      {
        id: 'leverage-it',
        text: 'Leak the interest to create a bidding war.',
        consequences: {
          spawnContractOfferTier: 'major',
          statChanges: [{ stat: 'industryRespect', delta: -3 }],
          spawnControversyId: 'ctrl-industry-plant',
          flavorText: 'The leak works — and brands you as a operator. Offer still stands.',
        },
      },
    ],
    tags: ['label', 'phase3'],
    cooldown: 12,
  },
  {
    id: 'p3-podcast-invite',
    category: 'opportunity',
    title: 'A Big Podcast Wants You On',
    description:
      'A culture podcast with a huge, opinionated audience invited you on. Great reach. They also love a viral gotcha moment.',
    variants: [
      {
        title: 'Three Hours, One Microphone',
        description: 'A podcast that goes three hours and clips the worst ninety seconds wants to talk about {song}. Their audience is enormous and takes everything literally.',
      },
      {
        title: 'They Want You On the Show',
        description: 'The booker says it is a conversation about {genre}, not a grilling. The last {genre} artist who sat in that chair is still apologising on the internet.',
      },
    ],
    weight: 8,
    triggers: [{ type: 'fans_gte', value: 10_000 }],
    choices: [
      {
        id: 'do-it',
        text: 'Do the interview.',
        consequences: {
          bookInterviewKind: 'podcast',
          flavorText: 'You are booked. Time to decide how candid you want to be.',
        },
      },
      {
        id: 'decline',
        text: 'Decline — too risky right now.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: -1 }],
          flavorText: 'You pass. Safe, but the silence gets noticed.',
        },
      },
    ],
    tags: ['media', 'phase3'],
    cooldown: 5,
  },
  {
    id: 'p3-burnout-warning',
    category: 'personal',
    title: 'You Are Running on Empty',
    description:
      'You have not had a real day off in months. Your body is sending warnings you keep ignoring.',
    weight: 7,
    triggers: [
      { type: 'mental_gte', mentalAxis: 'burnout', value: 55 },
    ],
    choices: [
      {
        id: 'push-through',
        text: 'Push through. The schedule does not stop.',
        consequences: {
          mentalChanges: [
            { axis: 'burnout', delta: 10 },
            { axis: 'anxiety', delta: 8 },
          ],
          statChanges: [{ stat: 'energy', delta: -10 }],
          flavorText: 'You push. Something is going to give eventually.',
        },
      },
      {
        id: 'take-break',
        text: 'Cancel commitments and actually rest.',
        consequences: {
          mentalChanges: [
            { axis: 'burnout', delta: -22 },
            { axis: 'anxiety', delta: -10 },
          ],
          statChanges: [{ stat: 'energy', delta: 15 }],
          fansDelta: -2_000,
          historyRecord: {
            kind: 'statement',
            summary: 'stepped back from the spotlight to protect their health',
            severity: 30,
            tags: ['mental-health', 'hiatus'],
          },
          flavorText: 'You disappear for a bit. Some fans drift; the right ones understand.',
        },
      },
    ],
    tags: ['personal', 'mental-health', 'phase3'],
    cooldown: 6,
  },
  {
    id: 'p3-rival-provocation',
    category: 'rivalry',
    title: 'A Rival Took a Shot',
    description:
      'A rival name-dropped you dismissively in a viral interview. The internet is waiting for your response.',
    variants: [
      {
        title: 'Your Name, In Their Mouth',
        description: 'Asked who is actually carrying {genre}, they paused, said your name, and laughed. The clip is four seconds long and it is everywhere.',
      },
      {
        title: 'A Shot, On Camera',
        description: 'They called {song} "fine", which is worse than anything they could have said, and the internet has decided you are going to answer it today.',
      },
    ],
    weight: 7,
    triggers: [
      { type: 'fans_gte', value: 50_000 },
      { type: 'rivalry_intensity_gte', value: 20 },
    ],
    choices: [
      {
        id: 'fire-back',
        text: 'Fire back publicly and hard.',
        consequences: {
          rivalryIntensityDelta: { delta: 20 },
          mentalChanges: [{ axis: 'paranoia', delta: 6 }],
          statChanges: [{ stat: 'reputation', delta: -2 }],
          socialReaction: 'mixed',
          historyRecord: {
            kind: 'feud',
            summary: 'escalated a public feud after being provoked',
            severity: 45,
            tags: ['rivalry', 'beef'],
          },
          flavorText: 'You do not let it slide. The war is officially on.',
        },
      },
      {
        id: 'ignore-it',
        text: 'Stay above it. No response.',
        consequences: {
          rivalryIntensityDelta: { delta: -8 },
          statChanges: [
            { stat: 'reputation', delta: 4 },
            { stat: 'industryRespect', delta: 3 },
          ],
          socialReaction: 'positive',
          flavorText: 'You say nothing. The maturity reads well.',
        },
      },
    ],
    tags: ['rivalry', 'phase3'],
    cooldown: 5,
  },
  // ─── More of the business (2026-10 content pass) ───────────────────────────
  {
    id: 'p3-ghostwrite-hook',
    category: 'opportunity',
    title: 'Write It, Don’t Sign It',
    description:
      'A much bigger artist’s team heard your writing and wants a hook. Good money. One condition: your name goes nowhere near the credits.',
    weight: 5,
    triggers: [{ type: 'fans_gte', value: 15_000 }, { type: 'stat_gte', stat: 'writing', value: 45 }],
    cooldown: 30,
    tags: ['writing', 'industry'],
    choices: [
      {
        id: 'take',
        text: 'Take the money. Nobody needs to know.',
        consequences: {
          moneyDelta: 12_000,
          statChanges: [{ stat: 'writing', delta: 3 }, { stat: 'authenticity', delta: -2 }],
          flavorText: 'The song went top ten. You hear your hook in every grocery store, sung by someone else. The check cleared fast.',
        },
      },
      {
        id: 'credit',
        text: 'Ask for a writing credit, or no deal.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: 5 }],
          moneyDelta: 5_000,
          flavorText: 'They grumbled, then said yes. Your name is in small print under a big one. People in the industry read small print.',
        },
      },
      {
        id: 'keep',
        text: 'Keep the hook. It’s yours.',
        consequences: {
          statChanges: [{ stat: 'creativity', delta: 3 }, { stat: 'authenticity', delta: 3 }],
          flavorText: 'You kept it. It might be the best thing you’ve written. Now you have to prove that yourself.',
        },
      },
    ],
  },
  {
    id: 'p3-sync-offer',
    category: 'opportunity',
    title: 'A TV Show Wants Your Song',
    description:
      'A music supervisor wants your song for the last scene of a big streaming drama’s season finale. The fee is small. The reach is not.',
    weight: 5,
    triggers: [{ type: 'has_released_track' }, { type: 'fans_gte', value: 5_000 }],
    cooldown: 26,
    tags: ['sync', 'industry'],
    variants: [
      { title: 'A Car Commercial Calls', description: 'An ad agency wants your song under a car commercial that will run for a year. The money is good. The comments will say “sellout.” Both will be loud.' },
    ],
    choices: [
      {
        id: 'license',
        text: 'License it. Let people find you.',
        consequences: {
          moneyDelta: 4_000,
          fansDelta: 6_000,
          socialReaction: 'positive',
          flavorText: 'The scene aired and the song charted on the soundtrack lists by morning. Thousands of people searched “song from the end of the show.”',
        },
      },
      {
        id: 'negotiate',
        text: 'Negotiate. They need you more than they’re saying.',
        consequences: {
          moneyDelta: 15_000,
          fansDelta: 3_000,
          statChanges: [{ stat: 'industryRespect', delta: 2 }],
          flavorText: 'They paid triple and used a shorter cut. You framed the invoice.',
        },
      },
      {
        id: 'no',
        text: 'Pass. You don’t want it attached to someone else’s story.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 3 }],
          flavorText: 'They used someone else’s song. It went viral. You don’t regret it. Mostly.',
        },
      },
    ],
  },
  {
    id: 'p3-fake-streams',
    category: 'drama',
    title: 'A Promo Service Has an Offer',
    description:
      'A slick account offers “guaranteed playlist growth”: half a million streams for $3,000. Everyone knows what that means. Half your peers do it anyway.',
    weight: 5,
    triggers: [{ type: 'has_released_track' }, { type: 'fans_lte', value: 200_000 }],
    cooldown: 40,
    tags: ['streams', 'industry'],
    choices: [
      {
        id: 'buy',
        text: 'Buy them. Numbers bring real numbers.',
        consequences: {
          moneyDelta: -3_000,
          fansDelta: 2_000, songLift: { addStreams: 500_000 },
          statChanges: [{ stat: 'authenticity', delta: -4 }],
          addTags: ['bought-streams'],
          flavorText: 'The numbers jumped overnight. The comments didn’t. A song with half a million plays and nine comments looks exactly like what it is.',
        },
      },
      {
        id: 'block',
        text: 'Block them.',
        consequences: {
          statChanges: [{ stat: 'discipline', delta: 2 }],
          flavorText: 'Blocked. Your numbers stay small and honest, which is a sentence nobody puts on a poster.',
        },
      },
      {
        id: 'expose',
        text: 'Screenshot it and post the whole scam.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 4 }, { stat: 'industryRespect', delta: -2 }],
          socialReaction: 'viral',
          moment: { kind: 'best', headline: '{playerName} Exposed a Fake-Streams Service, and Some Big Names Look Nervous', topic: 'the fake streams exposé', heat: 45, valence: 40, tags: ['industry'] },
          flavorText: 'The thread went everywhere. Three bigger artists quietly deleted their old posts that weekend.',
        },
      },
    ],
  },
  {
    id: 'p3-release-bumped',
    category: 'career',
    title: 'The Label Moved Your Date',
    description:
      'Your release was set for Friday. The label just moved it six weeks, because a bigger artist on the roster is dropping the same week. Nobody asked you.',
    weight: 6,
    triggers: [{ type: 'has_contract' }, { type: 'has_released_track' }],
    cooldown: 24,
    tags: ['label', 'industry'],
    choices: [
      {
        id: 'accept',
        text: 'Accept it. Pick your battles.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: 2 }, { stat: 'mentalHealth', delta: -2 }],
          flavorText: 'You waited. Six weeks felt like six months. The label sent flowers, which was not the point.',
        },
      },
      {
        id: 'fight',
        text: 'Fight it. Loudly. Internally.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: -3 }, { stat: 'authenticity', delta: 2 }],
          mentalChanges: [{ axis: 'anxiety', delta: 4 }],
          flavorText: 'You got your date back and a reputation at the label as “difficult.” Both will matter.',
        },
      },
      {
        id: 'leak',
        text: 'Tell the fans exactly what happened.',
        consequences: {
          statChanges: [{ stat: 'fanLoyalty', delta: 5 }, { stat: 'industryRespect', delta: -5 }],
          socialReaction: 'viral',
          moment: { kind: 'scandal', headline: '{playerName}’s Label Pushed Their Album for a Bigger Star, and the Fans Found Out', topic: 'the pushed release', heat: 50, valence: 10, tags: ['label'] },
          flavorText: 'The fans flooded the label’s comments. You got your date back by Wednesday. Nobody there will forget this.',
        },
      },
    ],
  },
  {
    id: 'p3-credit-dispute',
    category: 'drama',
    title: 'A Producer Wants Writing Credit',
    description:
      'A producer you worked with says the melody on your latest song was theirs. They want songwriting credit and a share of the publishing. You remember it differently.',
    weight: 5,
    triggers: [{ type: 'has_released_track' }, { type: 'fans_gte', value: 20_000 }],
    cooldown: 36,
    tags: ['credit', 'industry'],
    choices: [
      {
        id: 'give',
        text: 'Give them the credit. Keep the peace.',
        consequences: {
          moneyDelta: -4_000,
          statChanges: [{ stat: 'industryRespect', delta: 3 }],
          flavorText: 'You split it. The producer told everyone you were fair. In this business that travels further than the money.',
        },
      },
      {
        id: 'fight',
        text: 'Lawyer up. It’s your song.',
        consequences: {
          moneyDelta: -8_000,
          statChanges: [{ stat: 'authenticity', delta: 2 }],
          mentalChanges: [{ axis: 'anxiety', delta: 5 }],
          flavorText: 'It settled after four months of emails. You kept the credit. You lost a producer, and some sleep.',
        },
      },
    ],
  },
  {
    id: 'p3-industry-dinner',
    category: 'opportunity',
    title: 'The Industry Dinner',
    description:
      'You got a seat at the dinner where the deals of next year get made: label heads, a streaming exec, two managers who run half the charts. Nobody here is eating.',
    weight: 5,
    triggers: [{ type: 'fans_gte', value: 200_000 }],
    cooldown: 30,
    tags: ['industry'],
    variants: [
      { title: 'A Seat at the Table', description: 'A private dinner after the awards: the people who decide what gets pushed next year, in one room, pretending to be relaxed. Someone saved you a chair.' },
    ],
    choices: [
      {
        id: 'work',
        text: 'Work the room. Every handshake.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: 6 }, { stat: 'energy', delta: -10 }],
          flavorText: 'You left with nine numbers, two lunch invites and a headache. Three of those numbers will matter.',
        },
      },
      {
        id: 'listen',
        text: 'Say little. Listen to everything.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: 3 }, { stat: 'discipline', delta: 2 }],
          flavorText: 'You learned which label is in trouble and which exec is leaving. Nobody learned anything about you.',
        },
      },
      {
        id: 'leave',
        text: 'Eat, smile, leave before dessert.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 2 }],
          flavorText: 'You were home by ten. Someone at the dinner said you were “refreshingly uninterested.” You’ll take it.',
        },
      },
    ],
  },
  {
    id: 'p3-opening-slot',
    category: 'opportunity',
    title: 'An Opening Slot',
    description:
      'A bigger artist’s tour needs an opener for twelve cities. The pay barely covers the van. The crowds are ten times anything you’ve played to.',
    weight: 6,
    triggers: [{ type: 'fans_gte', value: 10_000 }, { type: 'fans_lte', value: 500_000 }, { type: 'not_in_jail' }],
    cooldown: 30,
    tags: ['touring', 'industry'],
    choices: [
      {
        id: 'go',
        text: 'Get in the van.',
        consequences: {
          fansDelta: 8_000,
          moneyDelta: 2_000,
          addTags: ['played-live'],
          statChanges: [{ stat: 'energy', delta: -20 }, { stat: 'charisma', delta: 3 }],
          flavorText: 'Twelve cities, eleven half-empty rooms by your set, one night where the whole place sang back. That one night was worth the van.',
        },
      },
      {
        id: 'no',
        text: 'Pass. You’re not anybody’s warm-up.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 1 }],
          flavorText: 'You said no. Somebody hungrier said yes and is posting tour photos from your city.',
        },
      },
    ],
  },
  {
    id: 'p3-critic-takedown',
    category: 'drama',
    title: 'The Review',
    description:
      'The most feared critic in music reviewed your latest song. The headline calls it “expensive wallpaper.” Everyone you know has sent you the link, some of them gleefully.',
    weight: 5,
    triggers: [{ type: 'has_released_track' }, { type: 'fans_gte', value: 50_000 }],
    cooldown: 30,
    tags: ['press', 'critics'],
    choices: [
      {
        id: 'ignore',
        text: 'Don’t read it. Don’t respond.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 2 }],
          flavorText: 'You didn’t read it. You know the headline anyway. It fades by Thursday.',
        },
      },
      {
        id: 'frame',
        text: 'Print the headline on a T-shirt and sell it.',
        consequences: {
          moneyDelta: 6_000,
          statChanges: [{ stat: 'charisma', delta: 3 }],
          socialReaction: 'viral',
          moment: { kind: 'meme', headline: '{playerName} Is Selling “Expensive Wallpaper” Shirts and They’re Sold Out', topic: 'the wallpaper shirts', heat: 45, valence: 50, tags: ['critics'] },
          flavorText: 'The shirts sold out in an hour. The critic posted a photo of themself wearing one. Truce, sort of.',
        },
      },
      {
        id: 'clap',
        text: 'Write a long, angry reply.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: -3 }],
          mentalChanges: [{ axis: 'anxiety', delta: 4 }],
          socialReaction: 'negative',
          flavorText: 'The reply was longer than the review and got more readers. Nobody remembers the song now. Everybody remembers the reply.',
        },
      },
    ],
  },
];
