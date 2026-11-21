import type { GameEvent } from '../../types/events';

/**
 * THE LAW, as story. The court date (pick a lawyer), life inside (only these
 * events reach the artist in jail: they carry `in_jail`), the run, and the
 * homecoming. The machinery is systems/legal; this is what it feels like.
 */

const LEGAL = ['legal'];

export const LEGAL_EVENTS: GameEvent[] = [
  // ─── The court date ─────────────────────────────────────────────────────────
  {
    id: 'legal-pick-lawyer',
    category: 'drama',
    title: 'Your Court Date Is Set',
    description:
      'The {charge} charge is real now. A court date, a docket number, a judge with a reputation. How you fight it decides the next year of your life.',
    variants: [
      {
        title: 'A Date, a Docket, a Judge',
        description: 'The {charge} charge has a date on it now. The courthouse is twenty minutes from where you recorded {song}, which the blogs have already pointed out.',
      },
      {
        title: 'The Paperwork Arrives',
        description: 'A docket number for the {charge} charge, printed next to your legal name — the one almost nobody in {city} uses any more. How you fight it decides the next year.',
      },
    ],
    weight: 20,
    priority: true,
    triggers: [{ type: 'case_pending' }],
    choices: [
      {
        id: 'elite',
        text: 'Hire the best lawyer money can buy.',
        consequences: { lawyer: 'elite', flavorText: 'You hired the lawyer who gets the famous people off. Their first invoice came before their first call.' },
      },
      {
        id: 'solid',
        text: 'Hire a good lawyer.',
        consequences: { lawyer: 'solid', flavorText: 'You hired a good lawyer. Not the TV kind. The kind who reads everything.' },
      },
      {
        id: 'public',
        text: 'Take the public defender.',
        consequences: { lawyer: 'public', flavorText: 'You took the public defender. She has forty cases. She remembered your name on the second try.' },
      },
      {
        id: 'plea',
        text: 'Take the plea deal.',
        consequences: {
          lawyer: 'plea',
          statChanges: [{ stat: 'authenticity', delta: 2 }],
          flavorText: 'You took the plea. Guilty, on the record, for less time. No surprises.',
        },
      },
    ],
    tags: LEGAL,
    cooldown: 0,
  },

  // ─── Inside ─────────────────────────────────────────────────────────────────
  {
    id: 'jail-first-night',
    category: 'personal',
    title: 'First Night Inside',
    description:
      'The door closes with a sound you will hear in your sleep for years. Your cellmate looks at you, then at your shoes, then back at you. "You’re that singer."',
    weight: 30,
    priority: true,
    triggers: [{ type: 'in_jail' }, { type: 'lacks_tag', tag: 'jail-settled' }],
    choices: [
      {
        id: 'humble',
        text: '"Just a person in here now."',
        consequences: {
          addTags: ['jail-settled'],
          statChanges: [{ stat: 'mentalHealth', delta: 2 }],
          flavorText: 'You kept your head down. Your cellmate nodded. That nod is worth more than it looks.',
        },
      },
      {
        id: 'sing',
        text: 'Sing something for the block.',
        consequences: {
          addTags: ['jail-settled'],
          statChanges: [{ stat: 'charisma', delta: 2 }],
          flavorText: 'You sang your quietest song through the bars. The block went quiet. Then someone asked for an encore.',
        },
      },
      {
        id: 'diva',
        text: '"I need to speak to whoever is in charge of the food."',
        requiresTrait: 'diva',
        consequences: {
          addTags: ['jail-settled'],
          statChanges: [{ stat: 'mentalHealth', delta: -4 }],
          flavorText: 'You asked to speak to a manager. In jail. It got around. People call you "Manager" now.',
        },
      },
    ],
    tags: [...LEGAL, 'jail'],
  },
  {
    id: 'jail-yard-tension',
    category: 'drama',
    title: 'Tension in the Yard',
    description: 'Some guys in the yard have decided you think you are better than them. They are walking over.',
    variants: [
      {
        title: 'The Yard Has Opinions',
        description: 'Somebody out here has decided {song} is soft, and said it loud enough that the rest of the yard turned around to see what you would do about it.',
      },
      {
        title: 'Tested by the Fence',
        description: 'Three of them by the fence, waiting for you to walk the long way around. In {city} you knew which corners to avoid. There are no corners in here.',
      },
      {
        title: 'Tension in the Yard',
        description: 'The yard splits into the ones who want a verse and the ones who want to see you bleed, and today the second group got to you first.',
      },
    ],
    weight: 8,
    triggers: [{ type: 'in_jail' }],
    choices: [
      {
        id: 'talk',
        text: 'Talk them down.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 2 }],
          flavorText: 'You talked. They listened. By the end, one of them wanted you to hear his raps.',
        },
      },
      {
        id: 'stand',
        text: 'Stand your ground.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: -2 }, { stat: 'authenticity', delta: 3 }],
          legalCharge: 'inside-fight',
          flavorText: 'It turned into a fight. You held your own. The guards wrote it up anyway.',
        },
      },
      {
        id: 'walk',
        text: 'Walk away to the guards’ side.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: -3 }],
          flavorText: 'You walked toward the guards. Safe. Everyone saw.',
        },
      },
    ],
    tags: [...LEGAL, 'jail'],
    cooldown: 4,
  },
  {
    id: 'jail-fan-mail',
    category: 'social',
    title: 'Bags of Letters',
    description: 'The guard drops two mail bags on your bunk. Letters from fans, in a dozen languages. Some have drawings. One has a lock of hair, which is a lot.',
    variants: [
      {
        title: 'Mail Call',
        description: 'Mail call takes four minutes and three of them are yours. Half the envelopes have {hit} lyrics copied out on the back in handwriting that is still learning joined-up.',
      },
      {
        title: 'Letters from Outside',
        description: 'A bag of letters, and every third one says the same thing a different way: that {song} got them through something. Fourteen of them enclosed stamps so you can write back.',
      },
      {
        title: 'Bags of Letters',
        description: 'Two bags, and one of them is only from {city}. People you went to school with, people who swear they always knew, one who wants $400.',
      },
    ],
    weight: 8,
    triggers: [{ type: 'in_jail' }, { type: 'fans_gte', value: 5_000 }],
    choices: [
      {
        id: 'answer',
        text: 'Answer as many as you can.',
        consequences: {
          statChanges: [{ stat: 'fanLoyalty', delta: 5 }, { stat: 'mentalHealth', delta: 5 }],
          flavorText: 'You answered two hundred letters by hand. Fans are posting your handwriting online like scripture.',
        },
      },
      {
        id: 'read',
        text: 'Just read them. All night.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 7 }],
          flavorText: 'You read every letter. You didn’t know this many people were waiting for you.',
        },
      },
    ],
    tags: [...LEGAL, 'jail'],
    cooldown: 4,
  },
  {
    id: 'jail-free-campaign',
    category: 'social',
    title: '#Free{playerName}',
    description:
      'Outside, fans have started a campaign. There are shirts. There is a mural. A senator’s nephew retweeted it. Your lawyer says public pressure might help an appeal.',
    weight: 10,
    triggers: [{ type: 'in_jail' }, { type: 'fans_gte', value: 50_000 }, { type: 'stat_gte', stat: 'fanLoyalty', value: 45 }],
    choices: [
      {
        id: 'statement',
        text: 'Send a statement through your lawyer.',
        consequences: {
          statChanges: [{ stat: 'fanLoyalty', delta: 6 }, { stat: 'reputation', delta: 3 }],
          fansDelta: 6_000,
          moment: { kind: 'best', headline: 'Free{playerName}: fans paint a mural while the artist sits in a cell', topic: 'the Free campaign', heat: 70, valence: 55, hashtag: 'Free{playerName}' },
          flavorText: 'You sent a statement: "Keep the music on. I’ll be home." The mural got a second wall.',
        },
      },
      {
        id: 'quiet',
        text: 'Ask them to stop. Do your time.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 4 }],
          flavorText: 'You asked fans to stop. Some respected it. Most made more shirts.',
        },
      },
    ],
    tags: [...LEGAL, 'jail'],
    unique: true,
  },
  {
    id: 'jail-visiting-day',
    category: 'personal',
    title: 'Visiting Day',
    description: '{ParentTitle} came. They sat on the other side of the glass and put their hand flat against it, the way they used to on the car window when you were small.',
    variants: [
      {
        title: 'Visiting Day',
        description: '{parent} drove up from {city} and spent the first four minutes of the visit telling you about traffic, because the other subject is right there and neither of you can start it.',
      },
      {
        title: 'Thirty Minutes',
        description: 'Thirty minutes through glass. {ParentTitle} heard {song} on the radio on the way here and cried in a parking lot, and tells you that like it is an ordinary thing to say.',
      },
      {
        title: 'Through the Glass',
        description: '{parent} brought photographs, which they are not allowed to pass through, so they hold each one up to the glass in turn and name everybody in it.',
      },
    ],
    weight: 9,
    triggers: [{ type: 'in_jail' }, { type: 'has_person', role: 'parent' }],
    choices: [
      {
        id: 'promise',
        text: 'Promise you’ll come home different.',
        consequences: {
          personChanges: [{ role: 'parent', delta: 10 }],
          statChanges: [{ stat: 'mentalHealth', delta: 5 }],
          flavorText: 'You promised {parent} you’d come home different. They said they’d hold you to it.',
        },
      },
      {
        id: 'joke',
        text: 'Make them laugh.',
        consequences: {
          personChanges: [{ role: 'parent', delta: 6 }],
          statChanges: [{ stat: 'mentalHealth', delta: 4 }],
          flavorText: 'You did the voice of the guard behind you. {parent} laughed until the guard noticed.',
        },
      },
    ],
    tags: [...LEGAL, 'jail'],
    cooldown: 6,
  },
  {
    id: 'jail-partner-letter',
    category: 'personal',
    title: 'A Letter from {partner}',
    description: '{partner} wrote. Four pages. The first three are love. The fourth page is the hard part: they don’t know if they can wait.',
    weight: 7,
    triggers: [{ type: 'in_jail' }, { type: 'has_partner' }],
    choices: [
      {
        id: 'ask',
        text: 'Ask them to wait.',
        consequences: {
          personChanges: [{ role: 'partner', delta: 6 }],
          statChanges: [{ stat: 'mentalHealth', delta: -2 }],
          flavorText: 'You wrote back asking {partner} to wait. Their reply was one line: "I’m still here."',
        },
      },
      {
        id: 'free',
        text: 'Tell them to go live their life.',
        consequences: {
          personChanges: [{ role: 'partner', delta: -15 }],
          statChanges: [{ stat: 'mentalHealth', delta: -6 }],
          flavorText: 'You told {partner} to go. They didn’t write back. You don’t know which answer you wanted.',
        },
      },
    ],
    tags: [...LEGAL, 'jail'],
    unique: true,
  },
  {
    id: 'jail-documentary',
    category: 'opportunity',
    title: 'A Documentary Crew',
    description: 'A streaming service wants to film you inside. "Unfiltered. Your story, your words." There is a big check and a bigger risk.',
    weight: 6,
    triggers: [{ type: 'in_jail' }, { type: 'fans_gte', value: 20_000 }],
    choices: [
      {
        id: 'yes',
        text: 'Let them film.',
        consequences: {
          moneyDelta: 30_000,
          fansDelta: 8_000,
          statChanges: [{ stat: 'authenticity', delta: 5 }, { stat: 'mentalHealth', delta: -3 }],
          flavorText: 'You let the cameras in. You said things you’ve never said. The trailer has a million views already.',
        },
      },
      {
        id: 'no',
        text: 'Not like this.',
        consequences: { statChanges: [{ stat: 'mentalHealth', delta: 2 }], flavorText: 'You said no. Your story, later, on your terms.' },
      },
    ],
    tags: [...LEGAL, 'jail'],
    unique: true,
  },
  {
    id: 'jail-cellmate-bars',
    category: 'career',
    title: 'Your Cellmate Can Rap',
    description: 'Your cellmate has been rapping under his breath for a week. Tonight you finally hear a whole verse. It’s genuinely great. He has twenty notebooks.',
    weight: 6,
    triggers: [{ type: 'in_jail' }],
    choices: [
      {
        id: 'collab',
        text: 'Write a song together.',
        consequences: {
          statChanges: [{ stat: 'writing', delta: 3 }, { stat: 'creativity', delta: 3 }],
          flavorText: 'You and your cellmate wrote a whole song on the back of a commissary form. It might be the best thing you’ve written.',
          plantSeed: { kind: 'cellmate', after: [10, 26], who: 'none', note: 'You wrote a song with your cellmate behind bars.' },
        },
      },
      {
        id: 'listen',
        text: 'Just listen.',
        consequences: { statChanges: [{ stat: 'mentalHealth', delta: 3 }], flavorText: 'You listened to his notebooks for hours. He hadn’t had an audience in years.' },
      },
    ],
    tags: [...LEGAL, 'jail'],
    unique: true,
  },
  {
    id: 'callback-cellmate',
    category: 'career',
    title: 'Your Old Cellmate Got Out',
    description: 'A text from an unknown number: "it’s me. from the block. I got out. I still have our song." Attached: him, outside, squinting at the sun.',
    weight: 9,
    priority: true,
    triggers: [{ type: 'seed_ripe', seed: 'cellmate' }, { type: 'not_in_jail' }],
    choices: [
      {
        id: 'release',
        text: 'Put the song out together.',
        consequences: {
          fansDelta: 7_000,
          statChanges: [{ stat: 'authenticity', delta: 5 }, { stat: 'mentalHealth', delta: 5 }],
          moment: { kind: 'best', headline: '{playerName} releases a song written in a prison cell with their former cellmate', topic: 'the cellmate song', heat: 60, valence: 85 },
          flavorText: 'You put out the song from the cell. Your old cellmate cried at the listening party. So did you.',
        },
      },
      {
        id: 'help',
        text: 'Get him a job at your label.',
        consequences: {
          moneyDelta: -5_000,
          statChanges: [{ stat: 'reputation', delta: 4 }],
          flavorText: 'You got him a job. He shows up early every single day.',
        },
      },
    ],
    tags: ['callback', ...LEGAL],
    unique: true,
  },

  // ─── On the run ─────────────────────────────────────────────────────────────
  {
    id: 'fugitive-motel',
    category: 'drama',
    title: 'The Motel',
    description: 'A motel two states away. The TV in the corner is showing your face on the news. The woman at the front desk keeps looking at you a little too long.',
    weight: 20,
    priority: true,
    triggers: [{ type: 'has_tag', tag: 'fugitive' }],
    choices: [
      {
        id: 'leave',
        text: 'Leave tonight.',
        consequences: { statChanges: [{ stat: 'energy', delta: -15 }], flavorText: 'You left at 3 a.m. through the back. The road is very dark out here.' },
      },
      {
        id: 'charm',
        text: 'Sign an autograph and ask her to keep quiet.',
        requiresTrait: 'charmer',
        consequences: { statChanges: [{ stat: 'mentalHealth', delta: 2 }], flavorText: 'You signed her receipt book. She winked. You slept well, for once.' },
      },
      {
        id: 'surrender',
        text: 'Call your lawyer. Turn yourself in.',
        consequences: {
          removeTags: ['fugitive'],
          legalCharge: 'parole-violation',
          statChanges: [{ stat: 'reputation', delta: 2 }],
          flavorText: 'You called your lawyer from the motel phone. The police were polite about it. Mostly.',
        },
      },
    ],
    tags: [...LEGAL, 'fugitive'],
    cooldown: 2,
  },

  // ─── Home ───────────────────────────────────────────────────────────────────
  {
    id: 'homecoming-show',
    category: 'career',
    title: 'The Homecoming',
    description: 'You are out. Promoters are calling about a homecoming show: one night, one city, every camera in the country.',
    weight: 25,
    priority: true,
    triggers: [{ type: 'has_tag', tag: 'just-released' }, { type: 'lacks_tag', tag: 'homecoming-done' }, { type: 'fans_gte', value: 50_000 }],
    choices: [
      {
        id: 'big',
        text: 'Book the arena.',
        consequences: {
          addTags: ['homecoming-done'],
          moneyDelta: 40_000,
          fansDelta: 15_000,
          statChanges: [{ stat: 'energy', delta: -20 }, { stat: 'charisma', delta: 3 }],
          moment: { kind: 'best', headline: '{playerName}’s homecoming show was the event of the year', topic: 'the homecoming show', heat: 80, valence: 75, hashtag: 'WelcomeHome' },
          flavorText: 'The homecoming sold out in four minutes. When you walked on stage, the noise felt like weather.',
        },
      },
      {
        id: 'small',
        text: 'Play a tiny club, no announcement.',
        consequences: {
          addTags: ['homecoming-done'],
          statChanges: [{ stat: 'authenticity', delta: 5 }, { stat: 'mentalHealth', delta: 6 }],
          fansDelta: 2_000,
          flavorText: 'You played a 200-cap club unannounced. Two hundred people will tell this story forever.',
        },
      },
      {
        id: 'rest',
        text: 'Not yet. Go home and sleep.',
        consequences: {
          addTags: ['homecoming-done'],
          statChanges: [{ stat: 'mentalHealth', delta: 10 }],
          flavorText: 'You went home and slept for fourteen hours in a real bed. The show can wait.',
        },
      },
    ],
    tags: LEGAL,
  },
  {
    id: 'homecoming-interview',
    category: 'opportunity',
    title: 'The First Interview',
    description: 'The biggest interviewer in the country wants your first sit-down since you got out. Every question will be about inside.',
    weight: 12,
    triggers: [{ type: 'has_tag', tag: 'just-released' }],
    choices: [
      {
        id: 'honest',
        text: 'Tell the truth about all of it.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 6 }, { stat: 'reputation', delta: 3 }],
          fansDelta: 5_000,
          flavorText: 'You told the truth. All of it. The clip of you going quiet for nine seconds is everywhere.',
        },
      },
      {
        id: 'music',
        text: 'Only talk about the music.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: 3 }],
          flavorText: 'You steered every question back to the music. Smart, a little cold.',
        },
      },
    ],
    tags: LEGAL,
    unique: true,
  },
  {
    id: 'parole-temptation',
    category: 'drama',
    title: 'One Night Out',
    description: 'Your old crew is throwing a party in your honor. Your parole officer would have opinions about at least four of the people on the guest list.',
    weight: 7,
    triggers: [{ type: 'has_tag', tag: 'on-parole' }, { type: 'not_in_jail' }],
    choices: [
      {
        id: 'go',
        text: 'Go. It’s your party.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 3 }],
          legalCharge: 'parole-violation',
          flavorText: 'You went. Someone posted a story. Your parole officer follows that someone.',
        },
      },
      {
        id: 'stay',
        text: 'Stay in. Not worth it.',
        consequences: {
          statChanges: [{ stat: 'discipline', delta: 3 }],
          flavorText: 'You stayed home. The party got raided at 1 a.m. You watched it on your phone.',
        },
      },
    ],
    tags: LEGAL,
    cooldown: 8,
  },
  // ─── More of life inside (2026-10 content pass) ────────────────────────────
  {
    id: 'jail-cellmate-story',
    category: 'personal',
    title: 'Your Cellmate’s Story',
    description:
      'Lights out, and your cellmate starts talking. How he got here, the daughter he hasn’t seen in four years, the song he used to sing her. He asks if you’d ever put it in a record.',
    variants: [
      {
        title: 'Lights Out, Talking',
        description: 'Lights out. Your cellmate knows {hit} word for word and has never once mentioned it until tonight, when he asks whether a person can be in a song without knowing.',
      },
      {
        title: 'The Bunk Below',
        description: 'From the bunk below, the whole story: the job, the brother, the night it went wrong. He wants to know if {genre} can hold something that heavy or if it would just sound like a sad song.',
      },
    ],
    weight: 6,
    triggers: [{ type: 'in_jail' }],
    cooldown: 12,
    tags: [...LEGAL, 'jail'],
    choices: [
      {
        id: 'write',
        text: 'Write it down. Every word.',
        consequences: {
          statChanges: [{ stat: 'writing', delta: 4 }, { stat: 'authenticity', delta: 3 }],
          flavorText: 'You filled six pages in the dark. When you get out, there’s a song in there that isn’t only yours.',
        },
      },
      {
        id: 'listen',
        text: 'Just listen.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 3 }],
          flavorText: 'You listened until he fell asleep mid-sentence. In the morning neither of you mentioned it, and both of you were kinder.',
        },
      },
    ],
  },
  {
    id: 'jail-guard-autograph',
    category: 'social',
    title: 'The Guard Is a Fan',
    description:
      'The guard on nights stops at your door, looks both ways, and slides a notebook through. “For my daughter,” he says. “Don’t tell anybody. Spell her name right. It’s Brianna with two n’s.”',
    variants: [
      {
        title: 'The Night Guard Has a Request',
        description: 'The night guard waits until the corridor is empty. His niece plays {hit} at a volume he has opinions about. He would like it signed, and he would like you to know he is not a fan.',
      },
      {
        title: 'Off the Record',
        description: 'He slides a phone through for four seconds — a photo for his son, who told his whole class that his dad works where {playerName} is, and was not believed.',
      },
    ],
    weight: 6,
    triggers: [{ type: 'in_jail' }, { type: 'fans_gte', value: 5_000 }],
    cooldown: 20,
    tags: [...LEGAL, 'jail'],
    choices: [
      {
        id: 'sign',
        text: 'Sign it, and write her a whole page.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 3 }, { stat: 'fanLoyalty', delta: 2 }],
          flavorText: 'You wrote her a page about being brave. Two n’s. The guard’s nights got a little gentler on your block.',
        },
      },
      {
        id: 'trade',
        text: 'Sign it, for an extra phone call a week.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 4 }, { stat: 'reputation', delta: -1 }],
          flavorText: 'He agreed, a little disappointed. The extra calls home kept you going. The deal stayed between you two.',
        },
      },
    ],
  },
  {
    id: 'jail-library',
    category: 'personal',
    title: 'The Prison Library',
    description:
      'The library is one shelf and a cart. On the cart: a beaten paperback of poems from a hundred years ago, half the pages loose. You read one standing up and then you sit down.',
    variants: [
      {
        title: 'One Shelf',
        description: 'One shelf, a cart, and a dictionary with the swear words circled. You take the dictionary. Nobody has written {genre} like this and you have eleven months to try.',
      },
      {
        title: 'The Cart',
        description: 'A paperback with somebody else’s notes in the margins, arguing with the book. You start arguing back in the notebook, and by the third page it is a verse.',
      },
    ],
    weight: 5,
    triggers: [{ type: 'in_jail' }],
    cooldown: 16,
    tags: [...LEGAL, 'jail'],
    choices: [
      {
        id: 'read',
        text: 'Read it cover to cover. Twice.',
        consequences: {
          statChanges: [{ stat: 'writing', delta: 5 }, { stat: 'creativity', delta: 2 }],
          flavorText: 'You read it twice and copied out your favorite lines on the back of the menu. Your next verses will have a hundred-year-old rhythm in them.',
        },
      },
      {
        id: 'teach',
        text: 'Start a reading group on the block.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 3 }, { stat: 'mentalHealth', delta: 3 }],
          flavorText: 'Four guys showed up the first week. Nine the second. One of them writes better than you, and you told him so.',
        },
      },
    ],
  },
  {
    id: 'jail-talent-show',
    category: 'social',
    title: 'The Facility Talent Show',
    description:
      'There’s a talent show in the gym. Everybody knows who you are. Nobody expects you to sign up. The sign-up sheet is right there.',
    weight: 5,
    triggers: [{ type: 'in_jail' }],
    cooldown: 24,
    tags: [...LEGAL, 'jail', 'performance'],
    choices: [
      {
        id: 'perform',
        text: 'Sign up. Perform like it’s a stadium.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 3 }, { stat: 'mentalHealth', delta: 4 }],
          flavorText: 'Three hundred people in orange, stomping on bleachers. One of the best shows of your life, and nobody filmed it.',
        },
      },
      {
        id: 'judge',
        text: 'Offer to be a judge instead.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: 1 }, { stat: 'mentalHealth', delta: 2 }],
          flavorText: 'You judged. A man named Theo did a gospel run that made the warden cry. You gave him your lawyer’s card for when he gets out.',
        },
      },
    ],
  },
  {
    id: 'jail-strike',
    category: 'drama',
    title: 'The Block Is Planning a Strike',
    description:
      'The food has been worse than usual for a month. The block is planning a hunger strike, and they want you in it, because when you do something the news shows up.',
    weight: 4,
    triggers: [{ type: 'in_jail' }, { type: 'fans_gte', value: 20_000 }],
    cooldown: 40,
    tags: [...LEGAL, 'jail'],
    choices: [
      {
        id: 'join',
        text: 'Join it. Say why to anyone who calls.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 5 }, { stat: 'energy', delta: -10 }],
          socialReaction: 'viral',
          moment: { kind: 'best', headline: '{playerName} Joined a Prison Hunger Strike Over Conditions', topic: 'the hunger strike', heat: 55, valence: 45, tags: ['jail'] },
          flavorText: 'Four days in, the news came. The food changed by the second week. The men on your block will remember who stood with them.',
        },
      },
      {
        id: 'stay',
        text: 'Stay out of it. You need a clean record in here.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: -1 }],
          mentalChanges: [{ axis: 'isolation', delta: 5 }],
          flavorText: 'You stayed out. It worked anyway, mostly. Some people on your block stopped saying good morning.',
        },
      },
    ],
  },
  {
    id: 'jail-count-time',
    category: 'personal',
    title: 'Count Time, Again',
    description:
      'Count time, five times a day. Stand by the bunk, say your number, wait. Somewhere outside, your song is playing in a car and you’re a number standing next to a bed.',
    weight: 5,
    triggers: [{ type: 'in_jail' }],
    cooldown: 10,
    tags: [...LEGAL, 'jail'],
    variants: [
      { description: 'The days are all the same shape: count, chow, yard, count. You’ve started marking them with lines on the inside of the notebook cover, like in movies, which you swore you’d never do.' },
      {
        title: 'Say Your Number',
        description: 'Stand by the bunk, say your number. Out there {song} is on in somebody’s car with the windows down, and in here you are six digits said out loud five times a day.',
      },
      {
        title: 'The Shape of a Day',
        description: 'Count, chow, yard, count. {era} is happening somewhere without you, and the only thing that moves in here is the light across the far wall.',
      },
      {
        title: 'Counted Again',
        description: 'The officer says your number back to you slightly wrong, every time, and you have stopped correcting him. {hit} went gold while you were learning not to.',
      },
    ],
    choices: [
      {
        id: 'routine',
        text: 'Build a routine. Push-ups, pages, sleep.',
        consequences: {
          statChanges: [{ stat: 'discipline', delta: 4 }, { stat: 'mentalHealth', delta: 2 }],
          flavorText: 'A hundred push-ups, ten pages, lights out. You are, against every expectation, in the best shape of your life.',
        },
      },
      {
        id: 'drift',
        text: 'Let the days blur. Survive.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: -3 }],
          mentalChanges: [{ axis: 'depression', delta: 4 }],
          flavorText: 'The days blurred. Some of them you can’t remember at all, and that might be a mercy.',
        },
      },
    ],
  },
];
