import type { GameEvent } from '../../types/events';

/**
 * THE MUSIC YEAR'S TENTPOLES.
 *
 * These sit on fixed months (systems/calendar/calendar.ts), so a short
 * cooldown made every one of them an ANNUAL RITUAL: the playtest bot found
 * `cal-holiday-single` and `cal-new-year` each firing more than twenty times
 * in a twenty-five-year career, which is the same card every December and
 * every January for the length of the game.
 *
 * The cooldowns here are deliberately measured in YEARS (a year is
 * WEEKS_PER_YEAR = 12 months), so a tentpole comes round as an occasion
 * rather than a chore. The season itself still happens every year — holiday
 * songs still return, the awards still run, Wrapped still arrives; it is only
 * the decision card that waits its turn.
 */

/**
 * THE MUSIC YEAR, as story. The tentpoles themselves (lineup, festival,
 * nominations, award night, Wrapped) run in systems/calendar; these are the
 * choices around them: the holiday single, the new year, award season nerves.
 */

const YEAR = ['calendar'];

export const CALENDAR_EVENTS: GameEvent[] = [
  {
    id: 'cal-holiday-single',
    category: 'career',
    title: 'Holiday Song?',
    description:
      'It’s holiday season and every artist is releasing a holiday song. A good one plays every December for the rest of your life. A bad one also plays every December for the rest of your life.',
    variants: [
      {
        title: 'Sleigh Bells in {genre}',
        description: 'The holiday playlists are being built right now and {genre} is under-represented, which is either an opportunity or a warning depending on who you ask.',
      },
      {
        title: 'Holiday Song?',
        description: 'Everyone from {era} who put out a holiday song is still getting paid for it every December. That is the whole pitch, and it is a strong one.',
      },
      {
        title: 'The Christmas Trap',
        description: 'Your inbox: three writers, two producers, one choir, all available this week. Somebody has already mocked up artwork with {playerName} in a red coat.',
      },
    ],
    weight: 14,
    priority: true,
    triggers: [{ type: 'year_week', value: 11 }, { type: 'has_released_track' }, { type: 'not_in_jail' }],
    choices: [
      {
        id: 'record',
        text: 'Record a holiday song.',
        consequences: {
          releaseTrack: 'holiday',
          statChanges: [{ stat: 'energy', delta: -15 }],
          flavorText: 'You recorded a holiday song in a heatwave, wearing a scarf for the vibe.',
        },
      },
      {
        id: 'sad',
        text: 'Write a sad one. The lonely-at-Christmas kind.',
        requiresTrait: 'hopeless-romantic',
        consequences: {
          releaseTrack: 'holiday',
          statChanges: [{ stat: 'writing', delta: 2 }, { stat: 'energy', delta: -15 }],
          flavorText: 'You wrote a holiday song about spending the holidays without them. Grown adults are crying in malls.',
        },
      },
      {
        id: 'pass',
        text: 'Pass. You’re not a jingle bells person.',
        consequences: { flavorText: 'You passed on the holiday song. December will be quiet. That’s fine.' },
      },
    ],
    tags: YEAR,
    cooldown: 40,
  },
  {
    id: 'cal-new-year',
    category: 'personal',
    title: 'New Year',
    description: 'A new year. Last year is in the Wrapped. This one is a blank page. What’s the resolution?',
    variants: [
      {
        title: 'New Year, Same Artist',
        description: 'A new year. {song} belongs to last year now, however recent it feels. People are posting their lists and yours is somebody else’s number eleven.',
      },
      {
        title: 'Blank Page',
        description: 'January. {era} is either ending or just getting started, nobody agrees, and you have twelve months to be on the right side of it.',
      },
      {
        title: 'Resolutions',
        description: 'Everyone in {city} is pretending to start running. What you actually decide this week tends to be what the year turns out to be about.',
      },
    ],
    weight: 14,
    priority: true,
    triggers: [{ type: 'year_week', value: 1 }, { type: 'career_year_gte', value: 2 }],
    choices: [
      {
        id: 'write',
        text: 'Write every day.',
        consequences: {
          statChanges: [{ stat: 'discipline', delta: 4 }, { stat: 'writing', delta: 2 }],
          flavorText: 'You set an alarm called "write." You hit snooze on it only twice so far.',
        },
      },
      {
        id: 'health',
        text: 'Sleep, water, therapy.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 6 }],
          mentalChanges: [{ axis: 'burnout', delta: -8 }],
          flavorText: 'You bought a big water bottle with time markings on it. It is helping, annoyingly.',
        },
      },
      {
        id: 'yes',
        text: 'Say yes to everything.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 4 }],
          mentalChanges: [{ axis: 'burnout', delta: 6 }],
          flavorText: 'You decided to say yes to everything this year. Your calendar is a crime scene.',
        },
      },
      {
        id: 'people',
        text: 'Call your people more.',
        consequences: {
          mentalChanges: [{ axis: 'isolation', delta: -10 }],
          statChanges: [{ stat: 'mentalHealth', delta: 3 }],
          flavorText: 'You made a list of people to call every Sunday. Your mom is first. She’s thrilled.',
        },
      },
    ],
    tags: YEAR,
    cooldown: 40,
  },
  {
    id: 'cal-award-nerves',
    category: 'personal',
    title: 'Award Season Nerves',
    description: 'Nominations are out and your name is on the list. Everyone keeps asking what you’ll wear, what you’ll say, whether you think you’ll win.',
    weight: 10,
    triggers: [{ type: 'year_week', value: 8 }, { type: 'has_tag', tag: 'nominated-this-year' }],
    choices: [
      {
        id: 'speech',
        text: 'Write a speech, just in case.',
        consequences: { statChanges: [{ stat: 'charisma', delta: 2 }], flavorText: 'You wrote a speech on your phone. You rewrote it nine times. It’s good now.' },
      },
      {
        id: 'jinx',
        text: 'Refuse to think about it. Jinx.',
        consequences: { statChanges: [{ stat: 'mentalHealth', delta: 2 }], flavorText: 'You refuse to say the word "win" out loud this week. It’s working, probably.' },
      },
    ],
    tags: YEAR,
    cooldown: 28,
  },
  // ─── The rest of the year (2026-10 content pass) ───────────────────────────
  {
    id: 'cal-valentines',
    category: 'social',
    title: 'Valentine’s Week',
    description:
      'Every love song you’ve ever made is creeping up the playlists. Your comments are full of people tagging the person they want to send it to.',
    weight: 6,
    triggers: [{ type: 'year_week', value: 2 }, { type: 'has_released_track' }],
    cooldown: 40,
    tags: ['calendar', 'love'],
    variants: [
      { description: 'It’s the week of heart-shaped everything. A fan made a playlist called “songs to text your ex at 2 a.m.” and half of it is you.' },
      { description: 'Valentine’s week, and a couple got engaged at the exact moment your song played in a restaurant. They tagged you in the video. It’s everywhere.' },
    ],
    choices: [
      {
        id: 'fans',
        text: 'Post a love letter to the fans.',
        consequences: {
          statChanges: [{ stat: 'fanLoyalty', delta: 4 }],
          socialReaction: 'positive',
          flavorText: 'You wrote it at midnight and meant every word. The fans are framing screenshots of it.',
        },
      },
      {
        id: 'single',
        text: 'Post an anti-Valentine’s joke for the single people.',
        consequences: {
          fansDelta: 1_500,
          statChanges: [{ stat: 'charisma', delta: 2 }],
          socialReaction: 'viral',
          flavorText: 'The single people adopted you as their patron saint for the week. That’s a lot of people.',
        },
      },
    ],
  },
  {
    id: 'cal-summer-song',
    category: 'career',
    title: 'Song of the Summer Season',
    description:
      'Every year one song owns the summer: pool parties, car windows down, the same eight bars everywhere. The race for it starts now. Is it going to be yours?',
    weight: 6,
    triggers: [{ type: 'year_week', value: 6 }, { type: 'has_released_track' }, { type: 'not_in_jail' }],
    cooldown: 40,
    tags: ['calendar'],
    variants: [
      { description: 'The weather turned. The radio is picking its summer songs this week, and every artist you know is pushing something bright and loud.' },
      { title: 'Summer', description: 'Pool season. The streaming charts always reshuffle in the first warm week, and the song that wins stays in people’s heads for the rest of their lives.' },
    ],
    choices: [
      {
        id: 'push',
        text: 'Shoot a summer video for your latest song this week.',
        consequences: {
          moneyDelta: -3_000,
          fansDelta: 2_500,
          statChanges: [{ stat: 'energy', delta: -10 }],
          socialReaction: 'positive',
          flavorText: 'You shot it on a borrowed boat with your friends. It looks like the best day of everyone’s life because it was.',
        },
      },
      {
        id: 'sit',
        text: 'Sit this one out. Summer songs are disposable.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 1 }],
          flavorText: 'Someone else won the summer. By September nobody can stand it. By next June everybody misses it.',
        },
      },
    ],
  },
  {
    id: 'cal-old-school',
    category: 'personal',
    title: 'Back to School',
    description:
      'Your old high school asked if you’d speak at an assembly as the year starts. The music teacher who told you to “have a backup plan” will be in the front row.',
    weight: 5,
    triggers: [{ type: 'year_week', value: 8 }, { type: 'fans_gte', value: 20_000 }, { type: 'not_in_jail' }],
    cooldown: 24,
    tags: ['calendar', 'hometown'],
    choices: [
      {
        id: 'go',
        text: 'Go. Tell the truth about how hard it was.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 3 }, { stat: 'mentalHealth', delta: 3 }],
          fansDelta: 1_000,
          flavorText: 'You told a gym full of teenagers about the sixty rejections. One kid stayed after to show you a song on their phone. It was good.',
        },
      },
      {
        id: 'teacher',
        text: 'Go, and thank the teacher by name. Sincerely.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 2 }, { stat: 'reputation', delta: 2 }],
          flavorText: 'The teacher stood up and said “I was wrong” into the microphone. Everyone cheered. You both meant it.',
        },
      },
    ],
  },
  {
    id: 'cal-halloween',
    category: 'social',
    title: 'Halloween Costume',
    description:
      'Halloween, and the internet wants to know what you’re dressing up as. Last year a rival went as you. The bar is somewhere strange.',
    weight: 5,
    triggers: [{ type: 'year_week', value: 10 }, { type: 'fans_gte', value: 3_000 }],
    cooldown: 40,
    tags: ['calendar'],
    variants: [
      { description: 'Costume party invites are piling up and a fan poll is already running on what you should wear. The top answer is “yourself, but worse.”' },
    ],
    choices: [
      {
        id: 'iconic',
        text: 'Dress as a music legend. Commit fully.',
        consequences: {
          statChanges: [{ stat: 'charisma', delta: 2 }],
          socialReaction: 'viral',
          flavorText: 'The costume was perfect down to the shoes. The legend’s estate reposted it. Your mom asked who you were.',
        },
      },
      {
        id: 'meme',
        text: 'Dress as your own most famous meme.',
        consequences: {
          fansDelta: 2_000,
          statChanges: [{ stat: 'authenticity', delta: 2 }],
          socialReaction: 'viral',
          moment: { kind: 'meme', headline: '{playerName} Dressed as Their Own Meme for Halloween', topic: 'the Halloween costume', heat: 45, valence: 60, tags: ['meme'] },
          flavorText: 'You went as your own meme and the internet decided you were in on the joke, which is the best place to be.',
        },
      },
      {
        id: 'skip',
        text: 'Stay in with candy and a horror movie.',
        consequences: {
          statChanges: [{ stat: 'mentalHealth', delta: 3 }],
          flavorText: 'You answered the door to forty kids. Two of them were dressed as you. You gave them the full-size bars.',
        },
      },
    ],
  },
];
