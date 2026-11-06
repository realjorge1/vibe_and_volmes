import type { QuirkRule, TraitDef } from '../../types/identity';

/**
 * FAME QUIRKS: what being known does to a person.
 *
 * Quirks are traits nobody picks. They arrive with fame (the obsessed fans,
 * the headlines, the stadiums, the empty house) and they live in the same
 * `trait:<id>` tags, so they tilt the systems, unlock choices only that
 * version of the artist would make (`requiresTrait`) and show with the rest
 * of the personality. Some fade once the artist works through them; a faded
 * quirk doesn't come back that life.
 */
export const QUIRKS: TraitDef[] = [
  {
    id: 'paranoid',
    label: 'Paranoid',
    blurb: 'Every new number is a stalker until proven otherwise.',
    icon: 'eye-off',
    color: '#8A87A8',
    starter: false,
    quirk: true,
    effects: { weeklyMental: { paranoia: 1 } },
    perks: ['Hard to set up', 'Paranoia simmers', 'Paranoid answers in events'],
  },
  {
    id: 'phone-fanatic',
    label: 'Phone Fanatic',
    blurb: 'Screen time: yes.',
    icon: 'phone-portrait',
    color: '#4DA8FF',
    starter: false,
    quirk: true,
    effects: { streamsMult: 1.02, weeklyMental: { anxiety: 0.5 } },
    perks: ['Your posts keep the buzz up', 'Can’t put it down', 'Anxiety hums'],
  },
  {
    id: 'name-dropper',
    label: 'Name-Dropper',
    blurb: 'You and a superstar? Close. Same building, different floor.',
    icon: 'people-circle',
    color: '#FFB347',
    starter: false,
    quirk: true,
    effects: { weeklyStats: { industryRespect: 0.2, reputation: -0.1 } },
    perks: ['Industry doors open', 'People roll their eyes', 'Name-drop answers in events'],
  },
  {
    id: 'emotion-bomb',
    label: 'Emotion Bomb',
    blurb: 'Every feeling, full volume, in public.',
    icon: 'thunderstorm',
    color: '#FF5470',
    starter: false,
    quirk: true,
    effects: { showBonus: 3, weeklyStats: { reputation: -0.2 }, weeklyMental: { anxiety: 0.5 } },
    perks: ['Raw, unforgettable shows', 'The clips never die', 'Emotional answers in events'],
  },
  {
    id: 'rider-demands',
    label: 'Rider Demands',
    blurb: 'Forty white candles, one ripe mango, nobody makes eye contact.',
    icon: 'diamond',
    color: '#FFCE5C',
    starter: false,
    quirk: true,
    conflicts: ['humble'],
    effects: { showBonus: 2, weeklyStats: { industryRespect: -0.2 } },
    perks: ['Stages feel like yours', 'Promoters sigh', 'Demanding answers in events'],
  },
  {
    id: 'tabloid-magnet',
    label: 'Tabloid Magnet',
    blurb: 'If it happened near you, it happened to you.',
    icon: 'newspaper',
    color: '#FF8A3D',
    starter: false,
    quirk: true,
    effects: { streamsMult: 1.03, weeklyStats: { reputation: -0.2 } },
    perks: ['Any press is press: +3% streams', 'Headlines find you', 'Reputation wears down'],
  },
  {
    id: 'recluse',
    label: 'Recluse',
    blurb: 'The world wants more of you. You want a locked gate.',
    icon: 'moon',
    color: '#6C6894',
    starter: false,
    quirk: true,
    effects: { criticsBonus: 2, weeklyMental: { isolation: 1 }, activityTilt: { nightlife: -10 } },
    perks: ['Mystique: critics lean in', 'Loneliness grows', 'Nights out go worse'],
  },
  {
    id: 'imposter-syndrome',
    label: 'Imposter Syndrome',
    blurb: 'They are going to find out. Any day now.',
    icon: 'help-circle',
    color: '#A08BFF',
    starter: false,
    quirk: true,
    effects: { criticsBonus: 1, weeklyMental: { anxiety: 1 } },
    perks: ['Overprepares: critics notice', 'Anxiety follows every win'],
  },
  {
    id: 'thin-skinned',
    label: 'Thin-Skinned',
    blurb: 'You read the comments. All of them. Twice.',
    icon: 'sad',
    color: '#E8367F',
    starter: false,
    quirk: true,
    conflicts: ['thick-skin'],
    effects: { weeklyMental: { anxiety: 1, depression: 0.5 } },
    perks: ['Every take lands', 'The hurt shows up in the work'],
  },
  {
    id: 'larger-than-life',
    label: 'Larger Than Life',
    blurb: 'Twenty thousand people, and every one thinks you looked at them.',
    icon: 'sparkles',
    color: '#FF4FA3',
    starter: false,
    quirk: true,
    effects: { showBonus: 4, awardsBonus: 1 },
    perks: ['+4 on every stage', 'Voters remember a moment'],
  },
  {
    id: 'hometown-hero',
    label: 'Hometown Hero',
    blurb: 'There is a mural. Your old teacher cries at it.',
    icon: 'home',
    color: '#3BE8A6',
    starter: false,
    quirk: true,
    effects: { warBonus: 1, weeklyStats: { fanLoyalty: 0.2 } },
    perks: ['Fans stay loyal', 'The city has your back in a war'],
  },
  {
    id: 'living-meme',
    label: 'Living Meme',
    blurb: 'Your face is a reaction image in eleven languages.',
    icon: 'happy',
    color: '#7CF5C8',
    starter: false,
    quirk: true,
    effects: { streamsMult: 1.02, weeklyStats: { industryRespect: -0.1 } },
    perks: ['+2% streams: everyone knows your face', 'The industry rolls its eyes'],
  },
  {
    id: 'shades-indoors',
    label: 'Shades Indoors',
    blurb: 'Recognized at the gas station, the dentist and your own front door.',
    icon: 'glasses',
    color: '#AAB4BD',
    starter: false,
    quirk: true,
    effects: { awardsBonus: 1, weeklyMental: { isolation: 0.5 } },
    perks: ['Recognized everywhere', 'A little lonelier'],
  },
];

/** Weekly chance a quirk takes hold once its conditions are met. */
export const QUIRK_ODDS = 0.25;

/** Most quirks an artist carries at once: past that, fame stops adding new ones. */
export const MAX_QUIRKS = 4;

/** When each quirk arrives (and, for some, when it goes). Checked weekly. */
export const QUIRK_RULES: QuirkRule[] = [
  {
    quirk: 'paranoid',
    gain: (s) => s.fameLevel >= 5 && (s.obsessedFans >= 2 || s.mental.paranoia >= 70),
    line: 'Two strangers knew your address this year. You check the locks twice now, and the window once more. You’re Paranoid.',
    fade: (s) => s.mental.paranoia < 25,
    fadeLine: 'A quiet stretch, a good door, people you trust. You stopped checking the locks twice. The paranoia is gone.',
  },
  {
    quirk: 'phone-fanatic',
    gain: (s) => s.fameLevel >= 3 && s.postsMade >= 40,
    line: 'Thirty posts and counting. Today you reached for your phone in the middle of your own sentence. Phone Fanatic.',
  },
  {
    quirk: 'name-dropper',
    gain: (s) => s.fameLevel >= 4 && s.collabs >= 3,
    line: 'You’ve worked with enough big names that you started saying them out loud. Often. You’re a Name-Dropper.',
  },
  {
    quirk: 'emotion-bomb',
    gain: (s) => s.fameLevel >= 4 && s.uglyMoments >= 2,
    line: 'The internet has watched you cry, shout and storm off. You feel everything in public now. Emotion Bomb.',
    fade: (s) => s.stats.mentalHealth >= 80,
    fadeLine: 'Somewhere in a calm year you learned to feel things off camera. The Emotion Bomb defused.',
  },
  {
    quirk: 'rider-demands',
    gain: (s) => s.fameLevel >= 8 && !s.traits.includes('humble') && s.stats.industryRespect >= 60,
    odds: 0.1,
    line: 'Your rider is four pages long. Someone at the venue laminated it. Rider Demands.',
  },
  {
    quirk: 'tabloid-magnet',
    gain: (s) => s.fameLevel >= 6 && s.scandals >= 3,
    line: 'Two scandals in, the photographers stopped waiting for a reason. You’re a Tabloid Magnet.',
  },
  {
    quirk: 'recluse',
    gain: (s) => s.fameLevel >= 6 && s.mental.isolation >= 75,
    line: 'You haven’t left the house in a month and nobody can reach you. People call you a Recluse, and they’re not wrong.',
    fade: (s) => s.mental.isolation < 30,
    fadeLine: 'You opened the gate again. The recluse years are over.',
  },
  {
    quirk: 'imposter-syndrome',
    gain: (s) => (s.number1s >= 1 || s.bigAwardsWon >= 1 || s.awardsWon >= 3) && s.mental.anxiety >= 65,
    line: 'You won, and the first thing you felt was that you’d been found out. Imposter Syndrome.',
    fade: (s) => s.mental.anxiety < 25,
    fadeLine: 'One morning you read the good reviews and believed them. The imposter feeling let go.',
  },
  {
    quirk: 'thin-skinned',
    gain: (s) => s.hateMoments >= 3 && s.stats.mentalHealth < 45 && !s.traits.includes('thick-skin'),
    line: 'Too many headlines, too many replies. You can’t scroll past them anymore. Thin-Skinned.',
    fade: (s) => s.stats.mentalHealth >= 75,
    fadeLine: 'Time, therapy and a few good weeks. The comments stopped getting through.',
  },
  {
    quirk: 'larger-than-life',
    gain: (s) => s.fameLevel >= 6 && (s.headlinedFestival || s.toursDone >= 3) && s.bestShow >= 80,
    line: 'You stood in front of a sea of phone lights and it felt normal. You’re Larger Than Life now.',
  },
  {
    quirk: 'hometown-hero',
    gain: (s) => s.fameLevel >= 5 && s.stats.fanLoyalty >= 70 && s.charityActs >= 2,
    line: 'Your city painted your face on the side of the corner store. Hometown Hero.',
  },
  {
    quirk: 'living-meme',
    gain: (s) => s.memeMoments >= 3,
    line: 'You’ve become a format. Your face means “me when” now. Living Meme.',
  },
  {
    quirk: 'shades-indoors',
    gain: (s) => s.fameLevel >= 7,
    odds: 0.08,
    line: 'You wore sunglasses to the grocery store and still got stopped four times. Shades Indoors: that’s life now.',
  },
];

/** The tag left behind when a quirk fades, so it doesn't come back. */
export function quirkFadedTag(id: string): string {
  return `quirk-faded:${id}`;
}
