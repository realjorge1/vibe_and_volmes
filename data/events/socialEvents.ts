import type { GameEvent } from '../../types/events';

export const SOCIAL_EVENTS: GameEvent[] = [
  {
    id: 'fan-edit-viral',
    category: 'social',
    title: 'A Fan Edit of You Is Going Viral',
    description:
      'Someone made a highly produced fan edit — cinematic, emotional, perfectly soundtracked to your music. It has 2 million views and counting. The comments are people discovering you for the first time.',
    variants: [
      {
        title: '{song} Is a Sound Now',
        description: 'Someone cut eleven seconds of {song} over slow-motion footage of a city at night, and forty thousand people have used it since Tuesday.',
      },
      {
        title: 'An Edit of You, Everywhere',
        description: 'A fan edit — cinematic, slightly too emotional, perfectly timed — is at two million views. The top comment is someone asking who you are, with nine thousand likes.',
      },
      {
        title: 'The Clip That Got Away',
        description: 'The edit uses {hit}, not the new one, and the comments are full of people in {city} saying they were there at the start, which mostly is not true.',
      },
    ],
    weight: 10,
    triggers: [
      { type: 'has_released_track' },
      { type: 'fans_gte', value: 2000 },
    ],
    choices: [
      {
        id: 'repost-edit',
        text: 'Share it on all your platforms. Show the love.',
        consequences: {
          statChanges: [
            { stat: 'fanLoyalty', delta: 12 },
            { stat: 'charisma', delta: 5 },
          ],
          fansDelta: 15000, songLift: { mult: 1.8 },
          socialReaction: 'positive',
          flavorText:
            'The creator loses their mind when you repost. New fans flood in through the share.',
        },
      },
      {
        id: 'ignore-edit',
        text: 'Don\'t engage. Let it live on its own.',
        consequences: {
          fansDelta: 8000, songLift: { mult: 1.8 },
          flavorText:
            'The edit keeps circulating. Not sharing it feels slightly wrong to the creator but the growth is still real.',
        },
      },
    ],
    tags: ['social', 'fans', 'viral'],
    cooldown: 8,
  },
  {
    id: 'meme-origin',
    category: 'social',
    title: 'You Became a Meme',
    description:
      'A clip — a face you made, a lyric twist, a candid moment — has been turned into a template. It\'s everywhere. Millions of people are using it. Most of them have no idea who you are.',
    weight: 8,
    triggers: [
      { type: 'fans_gte', value: 5000 },
      { type: 'random', value: 0.4 },
    ],
    choices: [
      {
        id: 'embrace-meme',
        text: 'Lean in. Post memes of yourself.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 15 },
            { stat: 'authenticity', delta: -5 },
          ],
          fansDelta: 40000,
          socialReaction: 'viral',
          flavorText:
            'You become the main character. The fan conversion rate from meme to listener is surprisingly good.',
        },
      },
      {
        id: 'ignore-meme',
        text: 'Don\'t acknowledge it. Keep the mystique.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 5 }],
          fansDelta: 15000,
          flavorText:
            'The meme circulates without your participation. Some people respect the silence.',
        },
      },
      {
        id: 'hate-meme',
        text: 'Post that you hate being a meme.',
        consequences: {
          statChanges: [
            { stat: 'authenticity', delta: 8 },
            { stat: 'charisma', delta: -5 },
          ],
          fansDelta: 5000,
          socialReaction: 'mixed',
          flavorText:
            'The complaint creates its own content cycle. People meme your complaint.',
        },
      },
    ],
    tags: ['social', 'viral', 'meme'],
    cooldown: 15,
  },
  {
    id: 'fan-army-named',
    category: 'social',
    title: 'Your Fans Gave Themselves a Name',
    description:
      'Your fanbase — without you doing anything — organized and started calling themselves a name. They\'ve started fan accounts, Discord servers, and mass-streamed your catalog. The community is forming.',
    weight: 7,
    triggers: [
      { type: 'fans_gte', value: 10000 },
      { type: 'stat_gte', stat: 'fanLoyalty', value: 55 },
      { type: 'lacks_tag', tag: 'named-fanbase' },
    ],
    choices: [
      {
        id: 'endorse-fanbase',
        text: 'Officially endorse the name. Welcome the community.',
        consequences: {
          statChanges: [
            { stat: 'fanLoyalty', delta: 20 },
            { stat: 'charisma', delta: 8 },
          ],
          fansDelta: 12000,
          addTags: ['named-fanbase'],
          socialReaction: 'positive',
          flavorText:
            'The community explodes with excitement. They become an army overnight.',
        },
      },
      {
        id: 'suggest-new-name',
        text: 'Suggest a different name — one you actually like.',
        consequences: {
          statChanges: [
            { stat: 'fanLoyalty', delta: 10 },
            { stat: 'charisma', delta: 5 },
          ],
          fansDelta: 8000,
          addTags: ['named-fanbase'],
          flavorText:
            'They debate, vote, and ultimately love that you cared enough to engage.',
        },
      },
    ],
    tags: ['social', 'fans', 'community'],
    cooldown: 40,
    unique: true,
  },
  {
    id: 'hashtag-trends',
    category: 'social',
    title: 'A Hashtag About You Is Trending',
    description:
      'Whether it\'s praise, shade, or controversy — a hashtag with your name is number 3 trending right now. People are posting at a rate of 10,000 tweets per hour.',
    weight: 10,
    triggers: [
      { type: 'fans_gte', value: 5000 },
      { type: 'random', value: 0.5 },
    ],
    choices: [
      {
        id: 'engage-trending',
        text: 'Post into the trend. Ride the attention.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 8 },
            { stat: 'authenticity', delta: -3 },
          ],
          fansDelta: 20000,
          socialReaction: 'positive',
          flavorText:
            'Your post gets 50,000 likes. The hashtag lives another day.',
        },
      },
      {
        id: 'ignore-trending',
        text: 'Don\'t engage. Let the internet talk.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 5 }],
          fansDelta: 8000,
          flavorText:
            'The mystique of silence becomes its own topic in the trend.',
        },
      },
    ],
    tags: ['social', 'trending', 'viral'],
    cooldown: 6,
  },
  {
    id: 'stan-war',
    category: 'social',
    title: 'Your Fans and Another Fanbase Are at War',
    description:
      'It started with one comparison post. Now your fans and the fanbase of another major artist are in full combat mode online. Both sides are spamming each other\'s mentions.',
    weight: 7,
    triggers: [
      { type: 'fans_gte', value: 30000 },
      { type: 'stat_gte', stat: 'fanLoyalty', value: 50 },
    ],
    choices: [
      {
        id: 'call-truce',
        text: 'Post asking your fans to calm down.',
        consequences: {
          statChanges: [
            { stat: 'reputation', delta: 10 },
            { stat: 'fanLoyalty', delta: -8 },
            { stat: 'industryRespect', delta: 8 },
          ],
          socialReaction: 'positive',
          flavorText:
            'The call-out calms things down. The other artist reposted your statement. Briefly, you\'re allies.',
        },
      },
      {
        id: 'fuel-war',
        text: 'Post something that subtly fuels your fans\' side.',
        consequences: {
          statChanges: [
            { stat: 'fanLoyalty', delta: 15 },
            { stat: 'reputation', delta: -18 },
          ],
          fansDelta: 20000,
          addTags: ['enabled-fanbase'],
          socialReaction: 'negative',
          flavorText:
            'The war goes thermonuclear. New fans join just for the chaos.',
        },
      },
      {
        id: 'joke-war',
        text: 'Post a meme making fun of both fanbases equally.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 12 },
            { stat: 'fanLoyalty', delta: -5 },
          ],
          socialReaction: 'mixed',
          flavorText:
            'Both fanbases briefly unite to be upset at you. Then they laugh.',
        },
      },
    ],
    tags: ['social', 'fans', 'war', 'drama'],
    cooldown: 10,
  },
  {
    id: 'cancel-attempt',
    category: 'social',
    title: 'Someone Tried to Cancel You Today',
    description:
      'An account with 200K followers posted a thread attempting to expose or discredit you. It\'s based on a thin premise but it\'s gaining traction.',
    weight: 6,
    triggers: [
      { type: 'fans_gte', value: 15000 },
      { type: 'random', value: 0.35 },
    ],
    choices: [
      {
        id: 'clap-back',
        text: 'Clap back hard. Make it clear they\'re lying.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 10 },
            { stat: 'reputation', delta: -8 },
          ],
          socialReaction: 'mixed',
          flavorText:
            'The clap-back is fire. Your fans screenshot and share it. The thread poster disappears.',
        },
      },
      {
        id: 'let-fans-handle',
        text: 'Say nothing. Let your fans handle it.',
        consequences: {
          statChanges: [
            { stat: 'fanLoyalty', delta: 10 },
            { stat: 'reputation', delta: -5 },
          ],
          addTags: ['enabled-fanbase'],
          socialReaction: 'mixed',
          flavorText:
            'The fans go to war. The cancel attempt fails. The pile-on becomes concerning.',
        },
      },
      {
        id: 'rise-above',
        text: 'Post something completely unbothered and positive.',
        consequences: {
          statChanges: [
            { stat: 'authenticity', delta: 10 },
            { stat: 'reputation', delta: 5 },
            { stat: 'charisma', delta: 8 },
          ],
          socialReaction: 'positive',
          flavorText:
            'The contrast makes the cancel attempt look small. The internet rewards the composure.',
        },
      },
    ],
    tags: ['social', 'cancel', 'drama'],
    cooldown: 10,
  },
  {
    id: 'viral-dance-challenge',
    category: 'social',
    title: 'Your Song Has a Dance Challenge',
    description:
      'Someone created a dance challenge to your track and it took off on TuneTok. 80,000 people have made videos. The song is everywhere.',
    weight: 6,
    triggers: [
      { type: 'has_released_track' },
      { type: 'fans_gte', value: 5000 },
      { type: 'random', value: 0.3 },
    ],
    choices: [
      {
        id: 'join-challenge',
        text: 'Film yourself doing the challenge.',
        consequences: {
          statChanges: [
            { stat: 'charisma', delta: 12 },
            { stat: 'authenticity', delta: -5 },
          ],
          fansDelta: 60000, songLift: { mult: 3 },
          socialReaction: 'viral',
          flavorText:
            'The original creator duets your video and it takes off. The song starts climbing.',
        },
      },
      {
        id: 'skip-challenge',
        text: 'Let the challenge exist without joining it.',
        consequences: {
          fansDelta: 25000, songLift: { mult: 3 },
          socialReaction: 'positive',
          flavorText:
            'The challenge stays organic. The mystery of your absence is its own talking point.',
        },
      },
    ],
    tags: ['social', 'viral', 'dance', 'tunetok'],
    cooldown: 20,
  },
  {
    id: 'charity-moment-viral',
    category: 'social',
    title: 'A Good Deed Just Went Viral',
    description:
      'Someone filmed you doing something genuinely kind — helping a fan, surprising a shelter, paying for someone\'s meal. You didn\'t know they were recording.',
    weight: 5,
    triggers: [
      { type: 'stat_gte', stat: 'authenticity', value: 55 },
      { type: 'fans_gte', value: 3000 },
    ],
    choices: [
      {
        id: 'acknowledge-moment',
        text: 'Acknowledge it briefly. Express that kindness isn\'t a performance.',
        consequences: {
          statChanges: [
            { stat: 'reputation', delta: 15 },
            { stat: 'authenticity', delta: 10 },
            { stat: 'fanLoyalty', delta: 12 },
          ],
          fansDelta: 20000,
          socialReaction: 'positive',
          flavorText:
            'The sincerity is palpable. People share the original video for weeks.',
        },
      },
      {
        id: 'do-more',
        text: 'Use the moment to announce a charity initiative.',
        consequences: {
          statChanges: [
            { stat: 'reputation', delta: 20 },
            { stat: 'industryRespect', delta: 8 },
          ],
          fansDelta: 30000,
          moneyDelta: -2000,
          socialReaction: 'positive',
          flavorText:
            'You convert one viral moment into an ongoing cause. The press covers it.',
        },
      },
    ],
    tags: ['social', 'positive', 'reputation'],
    cooldown: 20,
  },
  // ─── More of the internet (2026-10 content pass) ───────────────────────────
  {
    id: 'social-old-video',
    category: 'social',
    title: 'The Video From When You Were Sixteen',
    description:
      'Someone found a video of you at sixteen, rapping in a school talent show in a borrowed blazer. It is bad. It is very, very bad. It has three million views.',
    weight: 5,
    unique: true,
    triggers: [{ type: 'fans_gte', value: 20_000 }],
    tags: ['social', 'meme'],
    choices: [
      {
        id: 'own',
        text: 'Duet it. Do the whole thing again, same blazer energy.',
        consequences: {
          fansDelta: 5_000,
          statChanges: [{ stat: 'charisma', delta: 4 }, { stat: 'authenticity', delta: 2 }],
          socialReaction: 'viral',
          moment: { kind: 'meme', headline: '{playerName} Recreated Their Cringe High School Talent Show Video, Perfectly', topic: 'the talent show video', heat: 55, valence: 65, tags: ['meme'] },
          flavorText: 'The duet got more views than the original. People who hated your music now like you, which is not the same thing but it’s close.',
        },
      },
      {
        id: 'removed',
        text: 'Get it taken down.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: -2 }],
          flavorText: 'It came down and came back up nine times. Now there’s a second video about you trying to take it down.',
        },
      },
    ],
  },
  {
    id: 'social-snippet-leak',
    category: 'social',
    title: 'A Fan Account Posted Your Snippet',
    description:
      'Fifteen seconds of a song you haven’t finished is all over the internet. You only played it at one listening party. Someone filmed the speaker.',
    weight: 5,
    triggers: [{ type: 'has_released_track' }, { type: 'fans_gte', value: 10_000 }],
    cooldown: 24,
    tags: ['social', 'leak'],
    choices: [
      {
        id: 'finish',
        text: 'Finish the song this week. They clearly want it.',
        consequences: {
          statChanges: [{ stat: 'energy', delta: -10 }, { stat: 'fanLoyalty', delta: 3 }],
          flavorText: 'You finished it in four nights. When it dropped, people said the leak sounded better. People always say that.',
        },
      },
      {
        id: 'scrap',
        text: 'Scrap it. The surprise is gone.',
        consequences: {
          statChanges: [{ stat: 'creativity', delta: 2 }],
          flavorText: 'You scrapped it. The fifteen seconds live on forever as the best song you never released.',
        },
      },
    ],
  },
  {
    id: 'social-parent-comments',
    category: 'social',
    title: '{ParentTitle} Has Discovered Your Comments',
    description:
      '{parent} made an account. {parent} comments on every post. Mostly “so proud 😊” and once, under a thirst trap, “please put a shirt on.” Fans love {parent} now.',
    weight: 5,
    unique: true,
    triggers: [{ type: 'has_person', role: 'parent' }, { type: 'fans_gte', value: 2_000 }],
    tags: ['social', 'family'],
    choices: [
      {
        id: 'embrace',
        text: 'Reply to every one. Publicly.',
        consequences: {
          statChanges: [{ stat: 'fanLoyalty', delta: 4 }],
          personChanges: [{ role: 'parent', delta: 10 }],
          socialReaction: 'positive',
          flavorText: 'Your replies with {parent} are a whole genre now. Fan accounts screenshot them like a sitcom.',
        },
      },
      {
        id: 'text',
        text: 'Text {parent}: “maybe just like the posts?”',
        consequences: {
          personChanges: [{ role: 'parent', delta: -4 }],
          flavorText: '{parent} stopped commenting and started liking everything from 2014. It’s worse.',
        },
      },
    ],
  },
  {
    id: 'social-ai-cover',
    category: 'social',
    title: 'An AI Cover of Your Song Is Viral',
    description:
      'Someone made an AI version of your song in a dead legend’s voice. It has more plays this week than your original. The comments say “better.”',
    weight: 5,
    triggers: [{ type: 'has_released_track' }, { type: 'fans_gte', value: 50_000 }],
    cooldown: 40,
    tags: ['social', 'ai'],
    choices: [
      {
        id: 'takedown',
        text: 'Have it taken down. It’s your voice’s job.',
        consequences: {
          statChanges: [{ stat: 'industryRespect', delta: 3 }],
          socialReaction: 'mixed',
          flavorText: 'It came down. Re-uploads went up. The debate about it lasted longer than the song did.',
        },
      },
      {
        id: 'laugh',
        text: 'Repost it with “ok but mine’s better.”',
        consequences: {
          fansDelta: 3_000, songLift: { mult: 1.5 },
          statChanges: [{ stat: 'charisma', delta: 2 }],
          socialReaction: 'viral',
          flavorText: 'The internet held a vote. You lost by a little. Your streams went up by a lot.',
        },
      },
    ],
  },
  {
    id: 'social-misheard-lyric',
    category: 'social',
    title: 'Everyone Is Singing the Wrong Words',
    description:
      'A misheard line from your song has become a meme. The wrong words are funnier than the real ones. Crowds at your shows now sing the wrong version, loudly, on purpose.',
    weight: 5,
    triggers: [{ type: 'has_released_track' }, { type: 'fans_gte', value: 15_000 }],
    cooldown: 50,
    tags: ['social', 'meme'],
    choices: [
      {
        id: 'adopt',
        text: 'Sing the wrong words at your next show.',
        consequences: {
          fansDelta: 2_500, songLift: { mult: 1.4 },
          statChanges: [{ stat: 'charisma', delta: 3 }],
          socialReaction: 'viral',
          moment: { kind: 'meme', headline: '{playerName} Sang Their Own Misheard Lyric, and the Crowd Lost It', topic: 'the misheard lyric', heat: 45, valence: 60, tags: ['meme'] },
          flavorText: 'You sang the wrong words and the room exploded. It’s the official version now, as far as anyone cares.',
        },
      },
      {
        id: 'correct',
        text: 'Post the real lyrics.',
        consequences: {
          statChanges: [{ stat: 'writing', delta: 1 }],
          flavorText: 'You posted the real lyrics. Nobody read them. The wrong version won.',
        },
      },
    ],
  },
  {
    id: 'social-doppelganger',
    category: 'social',
    title: 'People Keep Mistaking You for Someone',
    description:
      'Three times this week, strangers called you by the name of a reality TV star. There are side-by-side photos. You have to admit the resemblance is real.',
    weight: 4,
    unique: true,
    triggers: [{ type: 'fans_gte', value: 5_000 }],
    tags: ['social', 'meme'],
    choices: [
      {
        id: 'collab',
        text: 'Message the reality star. Do a bit together.',
        consequences: {
          fansDelta: 4_000,
          socialReaction: 'viral',
          flavorText: 'The two of you swapped phones for a day and posted as each other. Both fanbases are confused and delighted.',
        },
      },
      {
        id: 'ignore',
        text: 'Ignore it. You have your own name.',
        consequences: {
          statChanges: [{ stat: 'authenticity', delta: 1 }],
          flavorText: 'It kept happening for a while. Then your name started being the one people said. That’s how you know.',
        },
      },
    ],
  },
  {
    id: 'social-stream-troll',
    category: 'social',
    title: 'Something Ugly in the Livestream Chat',
    description:
      'You’re live, three thousand people watching, and someone in the chat writes something genuinely cruel about your family. It sits there, scrolling up slowly.',
    weight: 4,
    triggers: [{ type: 'fans_gte', value: 3_000 }],
    cooldown: 30,
    tags: ['social', 'hate'],
    choices: [
      {
        id: 'address',
        text: 'Stop the stream and say why.',
        consequences: {
          statChanges: [{ stat: 'reputation', delta: 3 }, { stat: 'mentalHealth', delta: -3 }],
          socialReaction: 'positive',
          flavorText: 'You ended the stream with thirty calm seconds about why. The clip of those thirty seconds did more good than the whole stream would have.',
        },
      },
      {
        id: 'ban',
        text: 'Ban them and keep going like nothing happened.',
        consequences: {
          statChanges: [{ stat: 'discipline', delta: 2 }],
          mentalChanges: [{ axis: 'anxiety', delta: 3 }],
          flavorText: 'Banned, and the stream went on. You were fine until it ended, and then you weren’t, for a while.',
        },
      },
    ],
  },
];
