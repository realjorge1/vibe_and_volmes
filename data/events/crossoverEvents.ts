import type { GameEvent } from '../../types/events';

/**
 * THE CAREER OUTSIDE MUSIC, THE TEAM, AND THE WORLD NOTICING.
 *
 * Crossover events fire while a brand deal runs (`brand-deal` tag), while a
 * role is filming (`filming`), and on halftime night. Team events need the
 * person ({publicist}, {stylist}, {agent} are bound when slated). The fame
 * beats are the world reacting to how known the artist has become: each
 * happens once, in the window where it belongs.
 */
export const CROSSOVER_EVENTS: GameEvent[] = [
  // ─── The biggest stage there is ────────────────────────────────────────────
  {
    id: 'halftime-night',
    category: 'opportunity',
    title: 'Halftime',
    description:
      'Fourteen minutes. A hundred million people. The stage rolls out in pieces while the players walk off, and when the lights come up it will be you, on the field, in front of everyone who has ever heard your name and plenty who haven’t.',
    weight: 10,
    priority: true,
    unique: true,
    triggers: [{ type: 'has_tag', tag: 'halftime-booked' }],
    tags: ['halftime', 'performance'],
    choices: [
      {
        id: 'hits',
        text: 'Hits only. Perfect choreography. Give them the show they came for.',
        consequences: {
          fansDelta: 2_000_000,
          statChanges: [{ stat: 'reputation', delta: 4 }, { stat: 'charisma', delta: 3 }],
          removeTags: ['halftime-booked'],
          addTags: ['halftime-played'],
          socialReaction: 'viral',
          moment: { kind: 'best', headline: '{playerName} Delivered a Flawless Halftime Show', topic: 'the halftime show', heat: 90, valence: 75, hashtag: '{playerName}Halftime', tags: ['halftime'] },
          historyRecord: { kind: 'triumph', summary: 'played the Championship halftime show, flawlessly', severity: 92, tags: ['halftime'] },
          flavorText: 'Every cue hit. Every hit landed. Fourteen minutes went by in about four, and the replays have already passed the game.',
        },
      },
      {
        id: 'guests',
        text: 'Bring out everyone you’ve ever made a song with.',
        consequences: {
          fansDelta: 2_500_000,
          statChanges: [{ stat: 'industryRespect', delta: 6 }, { stat: 'fanLoyalty', delta: 3 }],
          removeTags: ['halftime-booked'],
          addTags: ['halftime-played'],
          socialReaction: 'viral',
          moment: { kind: 'best', headline: 'Surprise After Surprise: {playerName}’s Halftime Guest List Broke the Internet', topic: 'the halftime guests', heat: 92, valence: 80, hashtag: '{playerName}Halftime', tags: ['halftime'] },
          historyRecord: { kind: 'triumph', summary: 'turned the Championship halftime show into a family reunion of hits', severity: 92, tags: ['halftime'] },
          flavorText: 'Every two minutes another door opened on the stage and another voice everybody knew walked out. The internet ran out of capital letters.',
        },
      },
      {
        id: 'statement',
        text: 'Use the biggest stage there is to say something real.',
        consequences: {
          fansDelta: 1_500_000,
          statChanges: [{ stat: 'authenticity', delta: 7 }, { stat: 'reputation', delta: -2 }],
          removeTags: ['halftime-booked'],
          addTags: ['halftime-played'],
          socialReaction: 'mixed',
          moment: { kind: 'best', headline: '{playerName}’s Halftime Show Is the Only Thing Anyone Is Arguing About', topic: 'the halftime statement', heat: 95, valence: 30, hashtag: '{playerName}Halftime', tags: ['halftime'] },
          historyRecord: { kind: 'statement', summary: 'made a statement at the Championship halftime show that people are still arguing about', severity: 90, tags: ['halftime'] },
          flavorText: 'You stopped the music for eight seconds and said it. Half the country stood up. The other half wrote to the network.',
        },
      },
      {
        id: 'new-song',
        text: 'Close with a song nobody has heard yet.',
        consequences: {
          fansDelta: 1_800_000,
          statChanges: [{ stat: 'creativity', delta: 4 }],
          removeTags: ['halftime-booked'],
          addTags: ['halftime-played'],
          socialReaction: 'viral',
          moment: { kind: 'best', headline: '{playerName} Debuted a New Song at Halftime, and Everyone Wants It Now', topic: 'the halftime debut', heat: 88, valence: 65, hashtag: '{playerName}Halftime', tags: ['halftime'] },
          historyRecord: { kind: 'triumph', summary: 'debuted a new song in front of a hundred million people at halftime', severity: 90, tags: ['halftime'] },
          flavorText: 'Thirteen minutes of hits, then one minute of something new. By the end of the game it was the most searched song on earth, and it isn’t even out.',
        },
      },
    ],
  },

  // ─── Brand deals ───────────────────────────────────────────────────────────
  {
    id: 'brand-typo-ad',
    category: 'social',
    title: 'The Ad Went Up With a Typo',
    description: 'The brand’s social team posted your sponsored post for you. It spells your name wrong. It has been up for three hours and has four hundred thousand likes.',
    weight: 4,
    triggers: [{ type: 'has_tag', tag: 'brand-deal' }],
    cooldown: 24,
    tags: ['brand', 'social'],
    variants: [
      { description: 'The sponsored post the brand wrote for you went live with the instructions still in it: "[ARTIST: say something casual here]". Everyone has screenshotted it.' },
    ],
    choices: [
      {
        id: 'laugh',
        text: 'Quote it and roast them. Lovingly.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 2 }, { stat: 'authenticity', delta: 2 }],
          socialReaction: 'viral',
          moment: { kind: 'meme', headline: '{playerName} Roasted Their Own Sponsor, and the Sponsor Loved It', topic: 'the sponsor roast', heat: 40, valence: 45, tags: ['brand'] },
          flavorText: 'You quote-posted it with one word. The brand replied with a crying emoji. Engagement on the ad tripled. Marketing is a strange business.',
        },
      },
      {
        id: 'quiet',
        text: 'Have your team quietly get it deleted.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: 1 }],
          socialReaction: 'neutral',
          flavorText: 'It came down within the hour. The screenshots didn’t, but they faded by the weekend.',
        },
      },
    ],
  },
  {
    id: 'brand-old-post',
    category: 'drama',
    title: 'You Used to Hate This Brand',
    description: 'A fan account found a post from years ago where you said the thing you now advertise was "for people who have given up." It has more views than the campaign.',
    weight: 4,
    triggers: [{ type: 'has_tag', tag: 'brand-deal' }, { type: 'week_gte', value: 30 }],
    cooldown: 40,
    tags: ['brand', 'drama'],
    choices: [
      {
        id: 'own',
        text: '“I was broke and bitter. Now I’m neither.”',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 2 }, { stat: 'charisma', delta: 2 }],
          socialReaction: 'positive',
          flavorText: 'You owned it in one line. People respected the honesty more than they cared about the hypocrisy.',
        },
      },
      {
        id: 'delete',
        text: 'Delete the old post and say nothing.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: -3 }],
          socialReaction: 'negative',
          moment: { kind: 'scandal', headline: '{playerName} Deleted an Old Post About Their Own Sponsor', topic: 'the deleted post', heat: 35, valence: -25, tags: ['brand'] },
          flavorText: 'Deleting it was worse than the post. Now it’s a "receipts" thread with your name at the top.',
        },
      },
    ],
  },
  {
    id: 'brand-store-opening',
    category: 'opportunity',
    title: 'The Flagship Opening',
    description: 'Your sponsor is opening a flagship store across the country and wants you there to cut the ribbon. Two thousand people are already lined up for a glimpse.',
    weight: 4,
    triggers: [{ type: 'has_tag', tag: 'brand-deal' }],
    cooldown: 20,
    tags: ['brand'],
    choices: [
      {
        id: 'go',
        text: 'Fly out. Sign everything. Stay till the line is gone.',
        consequences: {
          statChanges: [{ stat: 'energy', delta: -15 }, { stat: 'fanLoyalty', delta: 3 }],
          moneyDelta: 10_000,
          socialReaction: 'positive',
          flavorText: 'You stayed six hours and signed everything they put in front of you, including a man’s forearm. The brand added a bonus.',
        },
      },
      {
        id: 'video',
        text: 'Send a video message instead.',
        consequences: {
          statChanges: [{ stat: 'fanLoyalty', delta: -1 }],
          socialReaction: 'neutral',
          flavorText: 'The video played on a big screen. The line clapped politely. Some of them had driven nine hours.',
        },
      },
    ],
  },

  // ─── On set ────────────────────────────────────────────────────────────────
  {
    id: 'filming-costar',
    category: 'social',
    title: 'You and Your Co-Star, Leaving Set',
    description: 'A photographer caught you and your co-star leaving set together at two in the morning. You were running lines. That is not the caption.',
    weight: 5,
    triggers: [{ type: 'has_tag', tag: 'filming' }],
    cooldown: 16,
    tags: ['acting', 'romance'],
    choices: [
      {
        id: 'nothing',
        text: 'Say nothing. Let them wonder.',
        consequences: {
          fansDelta: 3_000,
          socialReaction: 'viral',
          moment: { kind: 'romance', headline: 'Are {playerName} and Their Co-Star Together? The Set Photos Say Maybe', topic: 'the co-star rumors', heat: 50, valence: 20, tags: ['acting'] },
          flavorText: 'You said nothing, which the internet took as a yes. The movie hasn’t even come out and people are already invested.',
        },
      },
      {
        id: 'deny',
        text: 'Post a picture of the script with your notes all over it.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 2 }],
          socialReaction: 'positive',
          flavorText: 'The annotated script shut it down. A few people decided that was even more romantic.',
        },
      },
    ],
  },
  {
    id: 'filming-haircut',
    category: 'personal',
    title: 'The Director Wants a New Look',
    description: 'The director wants you unrecognizable for the role: the hair, the teeth, twenty pounds. “Musicians always want to look like themselves,” they said. It sounded like a dare.',
    weight: 4,
    triggers: [{ type: 'has_tag', tag: 'filming' }],
    cooldown: 30,
    tags: ['acting'],
    choices: [
      {
        id: 'commit',
        text: 'Do all of it. Disappear into the role.',
        consequences: {
          statChanges: [{ stat: 'discipline', delta: 4 }, { stat: 'creativity', delta: 3 }, { stat: 'mentalHealth', delta: -4 }],
          socialReaction: 'mixed',
          moment: { kind: 'meme', headline: 'Is That {playerName}? The Set Photos Are Unrecognizable', topic: 'the transformation', heat: 45, valence: 20, tags: ['acting'] },
          flavorText: 'Your own mother walked past you on set. The director finally smiled at you, once.',
        },
      },
      {
        id: 'compromise',
        text: 'The hair, yes. The rest, no.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 1 }],
          socialReaction: 'neutral',
          flavorText: 'You met in the middle. The director called it “a choice.” You decided to take it as praise.',
        },
      },
    ],
  },
  {
    id: 'filming-method',
    category: 'drama',
    title: 'You Stayed in Character',
    description: 'You haven’t broken character in nine days. You ordered coffee in an accent. Your group chat has started a thread called “who is this.”',
    weight: 3,
    triggers: [{ type: 'has_tag', tag: 'filming' }, { type: 'random', value: 0.5 }],
    cooldown: 40,
    tags: ['acting'],
    choices: [
      {
        id: 'keep',
        text: 'Stay in it. The work demands it.',
        consequences: {
          statChanges: [{ stat: 'creativity', delta: 3 }, { stat: 'reputation', delta: -2 }],
          mentalChanges: [{ axis: 'isolation', delta: 6 }],
          socialReaction: 'mixed',
          moment: { kind: 'meme', headline: '{playerName} Is Doing Method Acting and Their Friends Are Not Okay', topic: 'the method acting', heat: 45, valence: -5, tags: ['acting'] },
          flavorText: 'You stayed in character through a birthday and a funeral. The clips of you in interviews are a genre now.',
        },
      },
      {
        id: 'break',
        text: 'Come back to yourself on weekends.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 3 }],
          socialReaction: 'neutral',
          flavorText: 'Weekends you were you again. Your friends were relieved. Your performance didn’t seem to mind.',
        },
      },
    ],
  },

  // ─── The team ──────────────────────────────────────────────────────────────
  {
    id: 'team-publicist-kills-story',
    category: 'drama',
    title: '{Publicist} Can Make It Go Away',
    description: '{publicist} heard a tabloid is running a story about you on Friday. “I can kill it,” they said. “It’ll cost us a favor with people we don’t want to owe.”',
    weight: 6,
    triggers: [{ type: 'has_person', role: 'publicist' }, { type: 'fans_gte', value: 200_000 }],
    cooldown: 16,
    tags: ['team', 'press'],
    choices: [
      {
        id: 'kill',
        text: 'Kill it.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: 2 }],
          plantSeed: { kind: 'owed-favor', after: [6, 18], who: 'publicist', note: 'You had {publicist} kill a tabloid story. Somebody is owed for it.' },
          socialReaction: 'none',
          flavorText: 'Friday came and the story didn’t. {publicist} looked tired. Somewhere, somebody wrote your name in a ledger.',
        },
      },
      {
        id: 'run',
        text: 'Let it run. You don’t want to owe those people.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: -3 }, { stat: 'authenticity', delta: 2 }],
          socialReaction: 'negative',
          moment: { kind: 'scandal', headline: 'The {playerName} Story Their Team Couldn’t Stop', topic: 'the tabloid story', heat: 45, valence: -35, tags: ['press'] },
          flavorText: 'The story ran. It was mostly wrong and a little right, and the little right part is what people remember.',
        },
      },
    ],
  },
  {
    id: 'team-raise',
    category: 'career',
    title: '{Publicist} Wants a Raise',
    description: '“I’ve kept you out of four disasters this year,” {publicist} said. “Two of them you don’t even know about.” They want twenty percent more, or they take a call from another client.',
    weight: 5,
    triggers: [{ type: 'has_person', role: 'publicist' }, { type: 'week_gte', value: 20 }],
    cooldown: 36,
    tags: ['team'],
    choices: [
      {
        id: 'pay',
        text: 'Pay them. They’ve earned it.',
        consequences: {
          moneyDelta: -15_000,
          personChanges: [{ role: 'publicist', delta: 25 }],
          socialReaction: 'none',
          flavorText: '{publicist} took the raise and finally told you about the two disasters. You paid the right amount.',
        },
      },
      {
        id: 'refuse',
        text: 'Not this year.',
        consequences: {
          personChanges: [{ role: 'publicist', delta: -30 }],
          socialReaction: 'none',
          flavorText: '{publicist} nodded and said “okay” the way people say it when it isn’t.',
        },
      },
    ],
  },
  {
    id: 'team-stylist-gala',
    category: 'social',
    title: 'The Lumen Gala',
    description: 'The year’s most photographed party has a theme nobody understands. {stylist} has three looks on rails and a fourth one in a garment bag they won’t open yet.',
    weight: 5,
    triggers: [{ type: 'has_person', role: 'stylist' }, { type: 'fans_gte', value: 1_000_000 }],
    cooldown: 24,
    tags: ['team', 'fashion'],
    variants: [
      { title: 'The Midsummer Ball', description: 'Every camera in fashion will be on the steps of the Midsummer Ball. {stylist} has been sketching since February and refuses to show you the last page.' },
    ],
    choices: [
      {
        id: 'trust',
        text: 'Open the garment bag. Trust {stylist}.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 4 }],
          fansDelta: 25_000,
          personChanges: [{ role: 'stylist', delta: 15 }],
          socialReaction: 'viral',
          moment: { kind: 'best', headline: '{playerName} Won the Night, and It’s Not Close', topic: 'the gala look', heat: 60, valence: 75, hashtag: 'BestDressed', tags: ['fashion'] },
          flavorText: 'It was the look of the night. {stylist} cried in the car. So did you, a little.',
        },
      },
      {
        id: 'safe',
        text: 'Wear the safe one. You know it works.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: 1 }],
          personChanges: [{ role: 'stylist', delta: -5 }],
          socialReaction: 'neutral',
          flavorText: 'You looked great and nobody wrote about it. {stylist} said “it’s fine” twice.',
        },
      },
      {
        id: 'own',
        text: 'Ignore all four. You have an idea.',
        consequences: {
          statChanges: [{ stat: 'creativity', delta: 3 }],
          personChanges: [{ role: 'stylist', delta: -15 }],
          socialReaction: 'mixed',
          moment: { kind: 'meme', headline: 'Nobody Knows What {playerName} Wore to the Gala, Including {playerName}', topic: 'the gala look', heat: 55, valence: -10, tags: ['fashion'] },
          flavorText: 'Your idea is now a meme template. {stylist} has stopped answering texts with full sentences.',
        },
      },
    ],
  },
  {
    id: 'team-agent-cereal',
    category: 'opportunity',
    title: '{Agent} Has a Deal',
    description: '“Hear me out,” {agent} said, which is never good. A cereal company wants to put your face on the box. The cereal would be named after one of your songs.',
    weight: 4,
    triggers: [{ type: 'has_person', role: 'agent' }],
    cooldown: 40,
    tags: ['team', 'brand'],
    variants: [
      { title: '{Agent} Found Something', description: '“It’s weird but it pays,” {agent} said. A candle company wants a scent called “your name, after a show.” Nobody wants to know what that smells like.' },
    ],
    choices: [
      {
        id: 'yes',
        text: 'It’s funny. And it pays. Do it.',
        consequences: {
          moneyDelta: 60_000,
          statChanges: [{ stat: 'authenticity', delta: -2 }, { stat: 'charisma', delta: 2 }],
          socialReaction: 'viral',
          moment: { kind: 'meme', headline: '{playerName} Has a Breakfast Cereal Now, and People Are Buying It Ironically', topic: 'the cereal', heat: 45, valence: 30, tags: ['brand'] },
          flavorText: 'It sold out in a week, mostly to people buying it as a joke. Money from a joke spends the same.',
        },
      },
      {
        id: 'no',
        text: '“Absolutely not.”',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 2 }],
          personChanges: [{ role: 'agent', delta: -5 }],
          socialReaction: 'none',
          flavorText: '{agent} sighed and crossed it off a list. The list was long. You didn’t ask what else was on it.',
        },
      },
    ],
  },
  {
    id: 'team-agent-skim',
    category: 'drama',
    title: 'The Numbers Don’t Add Up',
    description: 'Your accountant flagged it: the deals {agent} brought in paid out less than the contracts say. Not a lot less. Just consistently less.',
    weight: 5,
    triggers: [{ type: 'has_person', role: 'agent' }, { type: 'person_affinity_lte', role: 'agent', value: 15 }],
    cooldown: 30,
    tags: ['team', 'money'],
    choices: [
      {
        id: 'confront',
        text: 'Put the contracts in front of {agent}.',
        consequences: {
          moneyDelta: 20_000,
          personChanges: [{ role: 'agent', delta: -30 }],
          socialReaction: 'none',
          flavorText: '{agent} called it “an accounting thing” and paid it back by Friday. You’ll be reading every statement from now on.',
        },
      },
      {
        id: 'lawyer',
        text: 'Have your lawyer handle {agent}.',
        consequences: {
          moneyDelta: 35_000,
          personChanges: [{ role: 'agent', delta: -60 }],
          historyRecord: { kind: 'betrayal', summary: 'caught {agent} skimming from their deals', severity: 55, tags: ['team', 'money'] },
          socialReaction: 'negative',
          flavorText: 'The settlement came through. So did a long text from {agent} about loyalty, which was rich.',
        },
      },
    ],
  },

  {
    id: 'callback-owed-favor',
    category: 'drama',
    title: 'The Favor Comes Due',
    description:
      'A call from a number you don’t know. The person on the other end mentions the tabloid story {seed} made disappear {ago}, and then tells you what they’d like in return.',
    weight: 8,
    priority: true,
    triggers: [{ type: 'seed_ripe', seed: 'owed-favor' }],
    tags: ['team', 'press', 'callback'],
    choices: [
      {
        id: 'pay',
        text: 'Do the favor. A cameo at their client’s launch.',
        consequences: {
          statChanges: [{ stat: 'energy', delta: -10 }, { stat: 'authenticity', delta: -2 }],
          flavorText: 'You showed up, smiled and left. The ledger is closed. You hope.',
        },
      },
      {
        id: 'refuse',
        text: 'Refuse. You never asked them for anything.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: -4 }],
          socialReaction: 'negative',
          moment: { kind: 'scandal', headline: 'The {playerName} Story That Was Buried Has Resurfaced', topic: 'the buried story', heat: 55, valence: -40, tags: ['press'] },
          flavorText: 'The story ran after all, with a new paragraph about how hard someone worked to bury it.',
        },
      },
    ],
  },

  // ─── The world noticing ────────────────────────────────────────────────────
  {
    id: 'fame-recognized',
    category: 'personal',
    title: 'Someone Recognized You',
    description: 'At the corner store, the kid at the register looked at you twice and said, “Wait. Are you…?” Then said your name. Your actual stage name. Out loud.',
    weight: 8,
    unique: true,
    priority: true,
    triggers: [{ type: 'fans_gte', value: 1_000 }, { type: 'fans_lte', value: 20_000 }],
    tags: ['fame'],
    choices: [
      {
        id: 'cool',
        text: 'Play it cool. “Yeah. Hey.”',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 1 }],
          socialReaction: 'none',
          flavorText: 'You played it cool all the way to the car, where you sat for a full minute grinning at the steering wheel.',
        },
      },
      {
        id: 'photo',
        text: 'Ask them if they want a picture.',
        consequences: {
          fansDelta: 100,
          statChanges: [{ stat: 'fanLoyalty', delta: 2 }],
          socialReaction: 'positive',
          flavorText: 'They wanted the picture. They posted it. It got forty likes, and you looked at every single one.',
        },
      },
    ],
  },
  {
    id: 'fame-paparazzi',
    category: 'personal',
    title: 'There Are Photographers Outside',
    description: 'Two men with long lenses are parked across the street from your place. They’ve been there since morning. They wave when you look out the window.',
    weight: 8,
    unique: true,
    priority: true,
    triggers: [{ type: 'fans_gte', value: 1_000_000 }, { type: 'fans_lte', value: 15_000_000 }],
    tags: ['fame', 'paparazzi'],
    choices: [
      {
        id: 'wave',
        text: 'Walk out, wave back, get your coffee like a normal person.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 2 }],
          socialReaction: 'positive',
          flavorText: 'The photos of you holding a coffee and squinting ran in three outlets. You look tired in all of them. Welcome to it.',
        },
      },
      {
        id: 'hide',
        text: 'Stay in. Close the blinds.',
        consequences: {
          mentalChanges: [{ axis: 'paranoia', delta: 6 }, { axis: 'isolation', delta: 4 }],
          socialReaction: 'none',
          flavorText: 'You stayed in all day. They stayed out all day. Tomorrow there were three of them.',
        },
      },
      {
        id: 'move',
        text: 'Start looking at places with a gate.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 2 }],
          socialReaction: 'none',
          flavorText: 'You spent the evening looking at houses with gates. You didn’t buy one. You will.',
        },
      },
    ],
  },
  {
    id: 'fame-impersonator',
    category: 'social',
    title: 'Someone Is Booking Gigs as You',
    description: 'There is a person two states over performing as you at birthday parties. They are booked solid. Their reviews are better than some of yours.',
    weight: 6,
    unique: true,
    triggers: [{ type: 'fans_gte', value: 5_000_000 }],
    tags: ['fame'],
    choices: [
      {
        id: 'surprise',
        text: 'Show up to one of their gigs, unannounced.',
        consequences: {
          fansDelta: 60_000,
          statChanges: [{ stat: 'charisma', delta: 3 }],
          socialReaction: 'viral',
          moment: { kind: 'best', headline: '{playerName} Crashed Their Own Impersonator’s Gig and It Was Perfect', topic: 'the impersonator gig', heat: 60, valence: 80, tags: ['fame'] },
          flavorText: 'You walked into a ten-year-old’s birthday party and stood next to yourself. The kid will never, ever top that party.',
        },
      },
      {
        id: 'cease',
        text: 'Send a cease and desist.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: -2 }],
          socialReaction: 'negative',
          flavorText: 'The letter went out. The impersonator posted it. Now they get more bookings than before, as “the one they tried to stop.”',
        },
      },
    ],
  },
  {
    id: 'fame-crossword',
    category: 'personal',
    title: 'You’re a Crossword Answer',
    description: 'Seven letters, 23 across: your name. Your aunt sent a photo of the paper with it circled four times and the word “FAMOUS” written in the margin.',
    weight: 6,
    unique: true,
    triggers: [{ type: 'fans_gte', value: 10_000_000 }],
    tags: ['fame'],
    choices: [
      {
        id: 'frame',
        text: 'Frame it.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 3 }],
          socialReaction: 'none',
          flavorText: 'It hangs in your hallway now, between a platinum record and a picture of you at nine. It might be your favorite of the three.',
        },
      },
      {
        id: 'post',
        text: 'Post it with “finally made it.”',
        consequences: {
          fansDelta: 20_000,
          socialReaction: 'positive',
          flavorText: 'It was the most-liked thing you posted all month, beating a song.',
        },
      },
    ],
  },
  {
    id: 'fame-halloween',
    category: 'social',
    title: 'Kids Dressed as You for Halloween',
    description: 'Your feed is full of eight-year-olds in your most famous outfit, holding plastic microphones, refusing to break character for candy.',
    weight: 6,
    unique: true,
    triggers: [{ type: 'fans_gte', value: 20_000_000 }],
    tags: ['fame'],
    choices: [
      {
        id: 'repost',
        text: 'Repost the best ones all night.',
        consequences: {
          statChanges: [{ stat: 'fanLoyalty', delta: 4 }, { stat: 'reputation', delta: 2 }],
          socialReaction: 'viral',
          moment: { kind: 'best', headline: '{playerName} Spent Halloween Reposting Kids Dressed as Them', topic: 'the Halloween reposts', heat: 50, valence: 85, tags: ['fame'] },
          flavorText: 'You reposted forty-one kids. Their parents will tell that story at every wedding for the rest of their lives.',
        },
      },
      {
        id: 'quiet',
        text: 'Enjoy it quietly.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 3 }],
          socialReaction: 'none',
          flavorText: 'You scrolled through them in bed and laughed until you cried a little. Some things you keep.',
        },
      },
    ],
  },
  {
    id: 'fame-wax',
    category: 'opportunity',
    title: 'The Wax Museum Called',
    description: 'They want to measure your face, your hands and, oddly, your ears. Your figure would stand between two people you grew up with on your bedroom wall.',
    weight: 6,
    unique: true,
    triggers: [{ type: 'fans_gte', value: 50_000_000 }],
    tags: ['fame'],
    choices: [
      {
        id: 'yes',
        text: 'Sit for it.',
        consequences: {
          fansDelta: 100_000,
          statChanges: [{ stat: 'reputation', delta: 2 }],
          socialReaction: 'positive',
          moment: { kind: 'best', headline: 'There’s a Wax {playerName} Now, and It’s Uncomfortably Accurate', topic: 'the wax figure', heat: 50, valence: 60, tags: ['fame'] },
          historyRecord: { kind: 'triumph', summary: 'got a wax figure', severity: 55, tags: ['fame'] },
          flavorText: 'The unveiling was strange. The figure is better at standing still than you are. Tourists hug it every day.',
        },
      },
      {
        id: 'no',
        text: 'Say no. That’s for the dead.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 2 }],
          socialReaction: 'none',
          flavorText: 'You said no. They said they’d keep the ear measurements on file, which you will think about at 3 a.m. for years.',
        },
      },
    ],
  },
];
