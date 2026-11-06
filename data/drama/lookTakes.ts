import type { Take } from '../../types/drama';

/**
 * WHAT THE INTERNET SAYS ABOUT THE LOOK.
 *
 * Takes on the artist's era look (a new era = a new look: same face, new
 * hair, clothes and setting) and on what they wear. Mixed with the general
 * thirst lines in data/drama/takes.ts by the discourse engine.
 *
 * Tokens: everything in takes.ts, plus {look} (the era look, lowercase:
 * "western"), {era} (the era's name) and {fit} (what they wore: "a velvet
 * couture gown"). Lines with {fit} are only drawn when the artist owns
 * something worth naming.
 */

/** A new era look just dropped. */
export const NEW_LOOK_TAKES: Partial<Record<Take, readonly string[]>> = {
  love: [
    'the {look} era look on {playerName}?? we are so back',
    '{playerName} said new era, new face card, and meant it',
    'whoever styled {playerName} for the {era} era deserves a raise',
    '{playerName} in the {look} look is my new lock screen. no questions',
    'not {playerName} changing the whole aesthetic overnight and making it look easy',
    'the {era} era photos just dropped and I need a minute',
    "{playerName}'s {look} era is the best rollout this year and it's not close",
    'every era {playerName} gets better looking and I want answers',
  ],
  hate: [
    'the {look} look is not it for {playerName}. bring back the last era',
    '{playerName} paid someone for this {look} look? ask for a refund',
    'who approved the {era} era styling. genuinely asking',
    '{playerName} trying way too hard with this {look} rebrand',
    'the {era} era looks like a mood board nobody finished',
  ],
  banter: [
    '{playerName} really woke up and chose {look}',
    'the {look} era is giving costume party but I respect the commitment',
    '{playerName} going {look} was not on my bingo card',
    'me pretending I was not googling "{look} outfits" after seeing {playerName}',
    '{playerName} switching aesthetics faster than I switch phone wallpapers',
  ],
  wholesome: [
    '{playerName} looks so happy in the {era} era photos and that is all I need',
    'love that {playerName} keeps reinventing. the {era} era feels like a fresh start',
  ],
  news: ['{playerName} debuts a new {look} look for the {era} era', 'First look: {playerName} unveils the {era} era'],
};

/** Thirst for a brand-new look (synthetic faces only). */
export const NEW_LOOK_THIRST: readonly string[] = [
  'the {look} era {playerName} should come with a warning label',
  '{playerName} in the new {era} era photos... I need to sit down',
  "new era {playerName} is unfair and I'm filing a complaint",
];

/** "Serve or miss?" polls about the new look. */
export const NEW_LOOK_POLLS: readonly { q: string; a: string; b: string }[] = [
  { q: "{playerName}'s {look} era look:", a: 'serve 🔥', b: 'miss 😬' },
  { q: 'Best {playerName} era look so far?', a: 'the {era} era', b: 'the last one' },
];

/** What they wore (only drawn when the artist owns something worth naming). */
export const FIT_TAKES: Partial<Record<Take, readonly string[]>> = {
  love: [
    '{playerName} in {fit} is a moment',
    'the way {playerName} wore {fit} like it was nothing',
    '{fit} on {playerName} should be in a museum',
  ],
  banter: ['{playerName} probably wears {fit} to the grocery store', 'saw {playerName} in {fit} and immediately checked my bank account'],
  hate: ['{fit}? on {playerName}? not convinced', '{playerName} in {fit} is a lot of look for one person'],
};

/**
 * When the portrait is a real photo of the player: kind words about the new
 * chapter, never about how they look (no faces, no bodies, no flirting).
 * Filled lines still pass the protection engine's negative-word check
 * (systems/look/realFace), since an era name is typed by the player.
 */
export const KIND_ERA_LINES: readonly string[] = [
  'the {era} era is off to a great start',
  'love the new era energy from {playerName}',
  'new era, same {playerName} we love',
  'the {look} era styling is so good',
  'this new chapter suits {playerName}',
  'so happy for {playerName} and this new era',
  'the {era} era rollout is so well done',
  '{playerName} starting a new era is my favorite news this week',
];
