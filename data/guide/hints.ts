import type { HintDef } from '../../systems/guide/hints';

/**
 * Light, contextual hints: one sentence where it matters, one at a time,
 * gone for good once closed (the meta profile remembers, across lives).
 * Each belongs to one screen and only shows while it's true; the first
 * eligible one in this list wins, so order is priority.
 */
export const HINTS: HintDef[] = [
  // The Deck
  {
    id: 'deck-decide',
    screen: 'deck',
    icon: 'hand-left',
    text: 'Every card is a decision. Pick an option and the result lands right here.',
    when: (f) => f.week <= 2 && f.pendingCount > 0,
  },
  {
    id: 'deck-advance',
    screen: 'deck',
    icon: 'play-forward',
    text: 'Week handled. Tap Advance to move to the next week.',
    when: (f) => f.week <= 3 && f.pendingCount === 0,
  },
  {
    id: 'deck-first-song',
    screen: 'deck',
    icon: 'mic',
    text: 'Your first song is waiting in the Studio tab.',
    when: (f) => f.week >= 2 && f.week <= 8 && f.releases === 0,
  },
  {
    id: 'deck-you',
    screen: 'deck',
    icon: 'person',
    text: 'Tap your picture for who you are: traits, the dream, and this week’s challenge.',
    when: (f) => f.week >= 3 && f.week <= 12,
  },
  {
    id: 'deck-story',
    screen: 'deck',
    icon: 'book',
    text: 'The book up top is your story: this week, this year, the whole career.',
    when: (f) => f.week >= 5,
  },

  // Studio
  {
    id: 'studio-first',
    screen: 'studio',
    icon: 'disc',
    text: 'Start a song makes a real track, step by step. Short on time? Quick drop one.',
    when: (f) => f.releases === 0,
  },
  {
    id: 'studio-live',
    screen: 'studio',
    icon: 'mic',
    text: 'Songs out? Book a gig to play them live, or see where they chart.',
    when: (f) => f.releases >= 1 && f.week <= 40,
  },

  // Life
  {
    id: 'life-first',
    screen: 'life',
    icon: 'heart',
    text: 'Activities spend energy and fill your week. Three a week, so choose.',
    when: (f) => f.week <= 12,
  },
  {
    id: 'life-plan',
    screen: 'life',
    icon: 'calendar',
    text: 'Daily Plan sets what you do while the game is closed.',
    when: (f) => f.week >= 3,
  },

  // Empire
  {
    id: 'empire-business',
    screen: 'empire',
    icon: 'briefcase',
    text: 'New: Business. Label deals, tours, press and PR live here now.',
    when: (f) => f.newReveals.includes('business'),
  },
  {
    id: 'empire-mogul',
    screen: 'empire',
    icon: 'business',
    text: 'New: Mogul. A label or a business of your own is within reach.',
    when: (f) => f.newReveals.includes('mogul'),
  },
  {
    id: 'empire-first',
    screen: 'empire',
    icon: 'trophy',
    text: 'Your career at a glance. More opens up here as you grow.',
    when: (f) => f.week <= 12,
  },

  // Story
  {
    id: 'story-zoom',
    screen: 'story',
    icon: 'book',
    text: 'Zoom out: this week, this year, your career, and every life before it.',
    when: () => true,
  },

  // You
  {
    id: 'you-weekly',
    screen: 'you',
    icon: 'flag',
    text: 'A new challenge every Monday, the same for every player. Finish them back to back for a streak.',
    when: () => true,
  },
  {
    id: 'you-gear',
    screen: 'you',
    icon: 'settings',
    text: 'Settings live behind the gear up top.',
    when: () => true,
  },
];
