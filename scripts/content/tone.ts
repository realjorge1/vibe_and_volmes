import { hasNegative } from '../../systems/social/protect';
import { eventText, loadBatch, printFindings, type ContentBatch, type Finding } from './lib/batch';

/**
 * TONE LINT: the four things content must never do.
 *
 *   node --import tsx scripts/content/tone.ts <batch>
 *
 * 1. NAME A REAL PERSON. The game's internet is entirely invented. A real
 *    artist's name in an event is a legal problem and a credibility problem
 *    at the same time. (Same list the AI moderation filter uses, plus the
 *    obvious extras.)
 * 2. DISPARAGE A REAL BRAND. Mentioning a car or a label is fine; saying a
 *    real company's product is garbage is not ours to say in a game.
 * 3. SAY ANYTHING NEGATIVE ABOUT THE PLAYER'S OWN PHOTOS. The hard rule of
 *    this codebase (systems/social/protect.ts). Content that talks about
 *    "your picture" / "that selfie" alongside a negative word is refused
 *    here, because the protection engine only guards the social layer — an
 *    EVENT could say it on the Deck where nothing filters it.
 * 4. RUN TOO LONG. The Deck is a phone card, not a page.
 *
 * Checked on the raw text, before any slot is filled.
 */

/** Real people the game must never name. */
const REAL_PEOPLE = [
  'taylor swift', 'drake', 'kanye', 'ye ', 'beyonce', 'beyoncé', 'rihanna', 'eminem',
  'kendrick', 'travis scott', 'nicki minaj', 'cardi b', 'billie eilish', 'the weeknd',
  'ariana grande', 'justin bieber', 'bad bunny', 'sza', 'adele', 'bruno mars',
  'post malone', 'lil wayne', 'jay-z', 'jay z', 'diddy', 'rick ross', 'future hendrix',
  'megan thee stallion', 'doja cat', 'dua lipa', 'harry styles', 'ed sheeran',
  'olivia rodrigo', 'burna boy', 'wizkid', 'davido', 'asake', 'tems', 'rema',
  'elon musk', 'joe rogan', 'oprah', 'kim kardashian', 'kylie jenner',
];

/** Real companies. Naming one is fine; the lint looks at what is said about it. */
const REAL_BRANDS = [
  'spotify', 'apple music', 'youtube', 'tiktok', 'instagram', 'twitter', ' x ', 'threads',
  'facebook', 'snapchat', 'netflix', 'amazon', 'google', 'universal music', 'sony music',
  'warner music', 'interscope', 'def jam', 'atlantic records', 'columbia records',
  'live nation', 'ticketmaster', 'coachella', 'grammys', 'grammy', 'billboard',
  'rolling stone', 'pitchfork', 'genius', 'soundcloud', 'bandcamp',
];

/** Words that turn a brand mention into a swipe at the brand. */
const DISPARAGING = [
  'scam', 'scammed', 'robbing', 'robs', 'steal', 'steals', 'stealing', 'thieves', 'thieving',
  'garbage', 'trash', 'worthless', 'useless', 'corrupt', 'rigged', 'fraud', 'crooks',
  'evil', 'exploits', 'exploiting', 'parasite', 'bloodsucking', 'rip-off', 'ripoff',
];

/** Phrases that mean "a photo the player chose themselves". */
const PLAYER_PHOTO = [
  'your photo', 'your photos', 'your picture', 'your pictures', 'your selfie', 'your selfies',
  'that selfie', 'your own photo', 'your camera roll', 'your gallery', 'the photo you posted',
  'the picture you posted', 'your face in', 'photo of you', 'picture of you',
];

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 420;
const MAX_CHOICE = 120;

/** Normalised with spaces at both ends, so " x " style patterns can match. */
function norm(text: string): string {
  return ` ${text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ')} `;
}

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+/);
}

export function toneFindings(pathOrName: string): Finding[] {
  return toneFindingsFor(loadBatch(pathOrName));
}

/** The same check on an already-loaded batch (used by the tests). */
export function toneFindingsFor(batch: ContentBatch): Finding[] {
  const findings: Finding[] = [];

  for (const event of batch.events) {
    for (const { where, text } of eventText(event)) {
      const at = (level: Finding['level'], message: string) =>
        findings.push({ where: `${event.id} ${where}`, level, message });
      const haystack = norm(text);

      // 1. Real people.
      for (const name of REAL_PEOPLE) {
        if (haystack.includes(name)) at('error', `names a real person ("${name.trim()}")`);
      }

      // 2. Real brands, said badly. Sentence by sentence, so a brand in one
      //    sentence and a hard word three sentences later is not a finding.
      for (const sentence of sentences(text)) {
        const s = norm(sentence);
        const brand = REAL_BRANDS.find((b) => s.includes(b));
        if (!brand) continue;
        const word = DISPARAGING.find((d) => s.includes(` ${d}`));
        if (word) at('error', `disparages a real brand: "${brand.trim()}" + "${word}"`);
      }

      // 3. The player's own photos. Never, in any tone, with any negative word.
      //    `hasNegative` is the game's own check (word- and stem-aware, so
      //    "photo" does not trip on "hot"), which keeps this lint and the
      //    runtime protection engine agreeing on what "negative" means.
      for (const sentence of sentences(text)) {
        const s = norm(sentence);
        if (!PLAYER_PHOTO.some((p) => s.includes(p))) continue;
        if (hasNegative(sentence)) {
          at(
            'error',
            `says something negative about a photo of the player's: "${sentence.trim()}" — see systems/social/protect.ts`
          );
        } else {
          at('warn', 'talks about the player\'s own photos: read it twice, and keep it kind');
        }
      }

      // 4. Length.
      const max = where.includes('title') ? MAX_TITLE : where.endsWith('.text') ? MAX_CHOICE : MAX_DESCRIPTION;
      if (text.length > max) at('warn', `${text.length} characters, over ${max}`);

      // Housekeeping that reads as tone: straight quotes and double spaces
      // look wrong next to the rest of the game's text.
      if (/[a-z]'[a-z]/i.test(text) && !text.includes('’')) {
        at('warn', 'uses a straight apostrophe; the rest of the game uses ’');
      }
      if (text.includes('  ')) at('warn', 'double space');
    }
  }
  return findings;
}

if (process.argv[1]?.includes('tone')) {
  const target = process.argv[2];
  if (!target) {
    console.error('usage: node --import tsx scripts/content/tone.ts <batch-name|path>');
    process.exit(2);
  }
  const findings = toneFindings(target);
  printFindings(`Tone: ${target}`, findings);
  if (findings.some((f) => f.level === 'error')) process.exitCode = 1;
}
