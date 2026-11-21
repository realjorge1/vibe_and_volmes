import type { EventVariant } from '../../types/events';

/**
 * Other ways to tell the moments that come round most often (the playtest
 * bot's most repeated events: scripts/playtest). Same choices, same outcomes;
 * one telling is picked when the event is slated, so a moment that comes back
 * years later doesn't read word for word the same.
 *
 * Two homes, both merged by data/events/index.ts:
 *
 *   - PREFER inline `variants` on the event itself, next to the choices and
 *     outcomes a telling has to stay consistent with. That is where the
 *     ship-readiness pass put its tellings.
 *   - This file is the earlier bulk pass, keyed by event id. Keep adding here
 *     only when you are doing the same thing: many events at once.
 *
 * Rules: a variant keeps any name or number the choices and outcomes mention,
 * and may use the gating tokens its base text already uses (`{partner}`,
 * `{seed}`…) plus the colour tokens, which gate nothing and always have a
 * fallback phrase: `{song}`, `{hit}`, `{city}`, `{era}`, `{genre}`,
 * `{label}`, `{playerName}` (see systems/events/personalize.ts).
 */
export const EVENT_VARIANTS: Record<string, EventVariant[]> = {
  // ─── Every year ─────────────────────────────────────────────────────────────
  'cal-new-year': [
    { description: 'Midnight, confetti in your hair, someone’s phone playing the countdown a second late. Last year is in the Wrapped now. What do you want this one to be?' },
    { description: 'The first morning of the year is quiet in a way no other morning is. You make coffee and look at an empty calendar. One resolution. Make it count.' },
    { description: 'Your group chat is full of resolutions nobody will keep. You only get to pick one. Which one actually matters this year?' },
    { title: 'Twelve New Months', description: 'A whole new year of music, and the industry hasn’t woken up from the holidays yet. This is the week you decide what kind of year it’s going to be.' },
    { description: 'You spent New Year’s Eve somewhere loud and woke up somewhere quiet. Good. Before the year gets its hands on you: what’s the plan?' },
  ],
  'cal-holiday-single': [
    { description: 'Your label sent over a spreadsheet of holiday songs that still earn every December, decades later. One of them was made in an afternoon. They want to know if you have an afternoon free.' },
    { description: 'Every December the same songs come back like relatives. One good holiday record and you come back with them, every year, forever. One bad one and so does the joke.' },
    { description: 'There’s fake snow on the studio door and a sleigh bell sample sitting in your project folder like a dare. Holiday season. Do you make the song?' },
    { title: 'A Song for December', description: 'Your producer played you sixteen bars that sound like a fireplace. “This could play in malls for thirty years,” they said. “Or it could be the most embarrassing thing you ever make.”' },
    { description: 'It’s the season, and half your peers have a holiday single out already. The good ones become traditions. The bad ones become memes. Every December. Forever.' },
  ],

  // ─── Inside ─────────────────────────────────────────────────────────────────
  'jail-fan-mail': [
    { description: 'Mail call takes twenty minutes because most of it is yours. Postcards, drawings, a photo of a tattoo of your face. Somebody sent a whole lyric sheet with their notes in the margins.' },
    { title: 'Letters From Outside', description: 'The guard calls your name and keeps calling it. Letters from kids, from grandmothers, from someone who says your song got them through the worst year of their life.' },
    { description: 'There’s more mail than the cart can hold. The guys on your block have started reading your letters out loud to each other at night, doing voices.' },
  ],
  'jail-yard-tension': [
    { description: 'The yard goes quiet in a way you’ve learned to notice. A group by the fence has been watching you all week. Now they’re walking over, slowly, together.' },
    { title: 'The Yard', description: 'Someone heard you got a better job in the kitchen because of who you are. Word spread. Four guys are crossing the yard toward you and nobody else is looking.' },
    { description: 'You laughed at the wrong moment and somebody decided it was about them. Now there’s a circle forming, and you’re in the middle of it.' },
  ],
  'jail-visiting-day': [
    { description: '{ParentTitle} wore their good coat to sit on a plastic chair behind glass. They brought nothing, because you can’t bring anything. They just look at you like they’re memorizing you.' },
    { title: 'Behind the Glass', description: '{ParentTitle} took two buses to get here. They pick up the phone on their side of the glass and, for a long moment, neither of you says anything.' },
  ],

  // ─── The business ───────────────────────────────────────────────────────────
  'collab-request': [
    { description: 'A local artist you’ve seen at every open mic sent a voice memo: sixteen bars over a beat with a gap in the middle exactly your size. “Only if you’re feeling it,” they wrote.' },
    { title: 'A Feature Request', description: 'Someone respected in your scene, not famous yet, wants you on their next single. A good collab grows both of you. A bad one follows you both around.' },
    { description: 'You keep getting tagged in the same artist’s stories. Now they’ve asked straight out: a song together? People in the city have been saying you two would sound right.' },
  ],
  'p3-podcast-invite': [
    { description: 'The most-clipped podcast in music wants you for two hours, uncut. Millions listen. Every guest becomes a thirty-second clip, and nobody chooses which thirty seconds.' },
    { title: 'Two Microphones, No Edits', description: 'A podcast famous for long conversations and viral gotchas invited you on. It could introduce you to a huge new audience, or to their favorite kind of clip.' },
    { description: 'Your team forwarded the invite with three exclamation points and one question mark. Huge audience. Hosts who love to push. Do you go on?' },
  ],
  'fan-edit-viral': [
    { description: 'A teenager stitched a hundred clips of you to your own song, color graded like a movie trailer. It has two million views. Half the comments say “who is this?” and the other half answer.' },
    { title: 'Someone Made You a Trailer', description: 'A fan edit set to your music is going around everywhere: slow motion, rain, perfectly timed cuts. It makes your life look like a film. The comments are full of new people.' },
    { description: 'The edit is better than your last music video, honestly. Two million views and climbing, and the creator tagged you with a single heart.' },
  ],
  'producer-collab-offer': [
    { description: 'Dex Phantom, the producer behind three number ones this year, sent a message at 2 a.m.: “Heard your new one. Let’s build.” His beats usually start at $15K. He’s talking about a trade.' },
    { title: 'Dex Phantom Is Calling', description: 'Everyone wants a Dex Phantom beat. He doesn’t usually reach out first. He just did, and he wants to make something with you instead of selling you something.' },
  ],
  'p3-rival-provocation': [
    { description: 'In a viral interview, a rival was asked about you and just laughed. Then said your name like it was a punchline. The clip is everywhere and the internet wants your answer.' },
    { title: 'Shots Fired', description: 'A rival went on a big show and called you “cute, for a newcomer.” Everyone is waiting to see what you do with that.' },
    { description: 'A rival’s new interview has one line about you, and it’s the only line anybody is quoting. Your mentions want a response by tonight.' },
  ],
  'chart-competition': [
    { description: 'Your rival just announced their release for the same Friday as yours. The fans have already made graphics. The label wants you to blink first.' },
    { title: 'Same Friday', description: 'Two releases, one week, one chart. Your rival moved their date onto yours on purpose, and everyone knows it. The label is nervous.' },
  ],
  'brand-deal': [
    { description: 'An energy drink brand wants one post a month for a year. The money is real. So is the way your fans talk about artists who sell energy drinks.' },
    { title: 'Sponsored', description: 'A tech brand offered you a check for a single post and a monthly mention. Easy money. Your comments section has opinions about easy money.' },
    { description: 'A sneaker company sent a contract, a box of shoes and a very enthusiastic email. One post, one mention a month. Your fans have never forgiven an artist for a cringe ad.' },
  ],
  'playlist-placement': [
    { description: 'Your song just landed on one of Vibestream’s biggest editorial playlists. Four million followers. By Monday, your numbers will look like someone else’s.' },
    { title: 'Playlisted', description: 'The playlist editors picked you. Not a small one: four million followers, the kind that turns songs into careers. The streams are already moving.' },
  ],
  'trait-overrated-comment': [
    { description: 'The top comment on your latest post is one word: “overrated.” Forty thousand likes. No profile picture, no posts, just that word, sitting on top of everything nice people said.' },
    { title: 'The Top Comment', description: 'Someone with zero followers wrote “overrated” under your post, and forty thousand people agreed with a tap. It’s the first thing anyone sees.' },
  ],
  'hashtag-trends': [
    { description: 'Your name is the third thing trending right now. Some of it is love, some of it is jokes, and some of it you can’t tell. Ten thousand posts an hour.' },
    { title: 'You’re Trending', description: 'A hashtag with your name is climbing fast and you’re not entirely sure why. Every app has it. Every group chat has it. Do you jump in?' },
  ],
  'people-partner-never-home': [
    { description: '{partner} didn’t wait up this time. There’s a plate in the fridge with your name on a sticky note, and a second note: “I miss you. I know where to find you though. On my phone.”' },
    { title: '"Where Were You?"', description: 'You get in at 3 a.m. again. {partner} is on the couch with the TV off. “I watched your interview tonight,” they say. “That’s the most I’ve seen you all week.”' },
  ],
  'label-scout-dm': [
    { description: 'An A&R from Meridian Records, one of the bigger indie labels, left a message: they’ve been listening for a while and want a call. No promises. It’s still the first real door.' },
    { title: 'Meridian Records Called', description: 'There’s a DM from someone at Meridian Records. They want to talk. You read it four times to make sure it’s real.' },
  ],
  'p3-major-circling': [
    { description: 'A major label A&R flew in to watch you from the back of the room. Afterwards they said one number out loud. Then they said “we’ll send the paperwork,” which is where the catch lives.' },
    { title: 'Major Interest', description: 'Two different majors have called your team this week. One sent someone to your show. The offers would change your life. The fine print would too.' },
  ],
  'radio-airplay': [
    { description: 'Your cousin sent a video from the barbershop: your song coming out of the old radio on the shelf, and the whole shop nodding along. A local station put you in rotation.' },
    { title: 'On the Radio', description: 'A DJ at the city’s favorite station played your song twice yesterday and said your name like he’d been saying it for years. Radio still matters in cars and kitchens.' },
  ],
  'streaming-milestone': [
    { description: 'A notification at 7 a.m.: one of your songs just passed a million plays. A million times somebody chose your song. You sit on the edge of the bed and read it again.' },
    { title: 'A Million', description: 'The counter rolled over while you were asleep. A million streams on one song. You check it three times to make sure it isn’t a glitch.' },
  ],
  'trait-is-it-done': [
    { description: 'The song is mastered. Everyone who has heard it says it’s the one. You keep replaying the second chorus. Something in there is a few degrees off, and you can’t say what.' },
    { title: 'Almost', description: 'It’s finished, technically. The label has a date. But at 1 a.m. you’re still in headphones, stuck on eight bars in the middle that don’t feel true yet.' },
  ],
  'sneak-diss': [
    { description: 'A big artist’s new song has a line about “someone who blew up off one hook.” They didn’t say your name. They didn’t have to. Your mentions have done the math.' },
    { title: 'Subliminal', description: 'There’s a bar on a major artist’s new track that the whole internet has decided is about you. No name, just details only you’d recognize.' },
  ],
  'war-diss-dropped': [
    { description: 'Midnight drop from {rival}: a whole song with your name in the hook and your life in the verses, some of it true. Every platform, all at once. Your phone won’t stop moving on the table.' },
    { title: '{rival} Went There', description: '{rival} put out a diss track tonight and it’s good, which is the worst part. People are already quoting lines at you.' },
  ],
  'callback-diss-exec': [
    { description: '{seed}, the one you went at on a record {ago}, is running A&R at a major now. Your name came up in their very first meeting, and someone texted you a screenshot of the notes.' },
  ],

  // ─── The people ─────────────────────────────────────────────────────────────
  'people-sibling-rent': [
    { description: '{sibling} sent a screenshot of their banking app. Then a gif. Then: “ok so this is awkward but rent.” Then: “you’re literally famous now.”' },
    { title: '{sibling} Needs Help. Again.', description: 'It’s the end of the month, which means a long message from {sibling} with the word “rent” in it and an apology that sounds practiced.' },
  ],
  'people-disapproving-parent-show': [
    { description: '{ParentTitle} has never said one good thing about your music. Tonight there’s a ticket in their name at the door. They didn’t tell you. Your manager did.' },
  ],
  'people-parent-saw-messages': [
    { description: 'The leaked screenshots have reached {parentTitle}, all of them, in a group chat with your aunts. {parent} has called four times. Your phone is face down on the table.' },
  ],
  'trait-friend-crisis': [
    { description: 'Your phone lights up at 6 a.m.: {friend}, crying so hard you can barely understand them. Today is also the session with the producer you waited half a year for.' },
  ],
  'people-child-school-play': [
    { description: '{child} practiced their one line at breakfast nine times. The play is the same night as a sold-out show. They haven’t asked if you’re coming. They’re waiting to see.' },
  ],
};
