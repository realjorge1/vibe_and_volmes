import type { FlashEvent } from '../../../types/flash';

/**
 * Home, body and food: the things that happen to a person in the eight hours
 * a day they are not being an artist. Nothing here is about the career, which
 * is the point — a life is mostly this.
 */
export const EVERYDAY_FLASH: FlashEvent[] = [
  // ─── Home ──────────────────────────────────────────────────────────────────
  { id: 'fl-shower-fall', kind: 'home', tone: 'bad', text: 'You slipped in the shower and landed on your back. Nothing broken, everything sore.', stats: [{ stat: 'energy', delta: -12 }, { stat: 'vocalSkill', delta: -2 }] },
  { id: 'fl-stubbed-toe', kind: 'home', tone: 'bad', text: 'You broke a toe on the bed frame at 3am. Who put it there. It has always been there.', stats: [{ stat: 'energy', delta: -7 }] },
  { id: 'fl-ceiling-leak', kind: 'home', tone: 'bad', text: 'A slow leak took out the ceiling over your bed while you were out.', money: -600, scale: true, stats: [{ stat: 'mentalHealth', delta: -4 }], needs: 'own-place' },
  { id: 'fl-locked-out', kind: 'home', tone: 'bad', text: 'You locked yourself out in a towel. The locksmith recognised you.', money: -180, stats: [{ stat: 'reputation', delta: -1 }] },
  { id: 'fl-power-cut', kind: 'home', tone: 'bad', text: 'The power went out for two days and everything in the freezer went with it.', money: -140, stats: [{ stat: 'energy', delta: -4 }] },
  { id: 'fl-found-cash-coat', kind: 'home', tone: 'good', text: 'You found $60 in a winter coat you had not worn since last year.', money: 60, stats: [{ stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-neighbour-noise', kind: 'home', tone: 'bad', text: 'Your neighbour started drilling at 7am, every morning, for three weeks.', stats: [{ stat: 'energy', delta: -8 }, { stat: 'mentalHealth', delta: -5 }] },
  { id: 'fl-good-sleep', kind: 'home', tone: 'good', text: 'You slept eleven hours straight for the first time in months and woke up a different person.', stats: [{ stat: 'energy', delta: 14 }, { stat: 'mentalHealth', delta: 7 }] },
  { id: 'fl-washing-machine', kind: 'home', tone: 'bad', text: 'The washing machine died mid-cycle with everything you own inside it.', money: -420, scale: true },
  { id: 'fl-plant-lived', kind: 'home', tone: 'good', text: 'The plant everyone said you would kill put out a new leaf. You took it personally, in a good way.', stats: [{ stat: 'mentalHealth', delta: 4 }] },
  { id: 'fl-wrong-furniture', kind: 'home', tone: 'odd', text: 'You assembled a chair wrong, sat in it anyway, and it has become your writing chair.', stats: [{ stat: 'writing', delta: 2 }, { stat: 'energy', delta: -2 }] },
  { id: 'fl-fire-alarm', kind: 'home', tone: 'odd', text: 'The smoke alarm chirped for six nights before you found which one it was.', stats: [{ stat: 'mentalHealth', delta: -4 }, { stat: 'energy', delta: -4 }] },
  { id: 'fl-flood-bath', kind: 'home', tone: 'bad', text: 'You left the bath running and paid for the flat below.', money: -900, scale: true, stats: [{ stat: 'mentalHealth', delta: -5 }], needs: 'own-place' },
  { id: 'fl-found-old-notebook', kind: 'home', tone: 'good', text: 'Clearing a cupboard, you found a notebook of lyrics from before anybody was listening.', stats: [{ stat: 'writing', delta: 4 }, { stat: 'authenticity', delta: 3 }] },
  { id: 'fl-spider', kind: 'home', tone: 'odd', text: 'A spider the size of a decision appeared in the bathroom. You conceded the bathroom.', stats: [{ stat: 'mentalHealth', delta: -2 }] },
  { id: 'fl-rent-rise', kind: 'home', tone: 'bad', text: 'Your landlord raised the rent by a number that felt personal.', money: -700, scale: true, stats: [{ stat: 'mentalHealth', delta: -4 }], maxStars: 3 },
  { id: 'fl-heating-broke', kind: 'home', tone: 'bad', text: 'The heating broke in the coldest week of the year. You wrote in a coat.', money: -320, stats: [{ stat: 'energy', delta: -6 }, { stat: 'writing', delta: 2 }] },
  { id: 'fl-silence', kind: 'home', tone: 'good', text: 'For one whole evening nobody called, nobody needed anything, and you just sat there.', stats: [{ stat: 'mentalHealth', delta: 9 }, { stat: 'energy', delta: 5 }] },
  { id: 'fl-cleaned-everything', kind: 'home', tone: 'good', text: 'You deep-cleaned the whole place instead of writing. It worked, somehow.', stats: [{ stat: 'mentalHealth', delta: 6 }, { stat: 'discipline', delta: 2 }, { stat: 'energy', delta: -6 }] },
  { id: 'fl-shelf-collapse', kind: 'home', tone: 'bad', text: 'A shelf gave out and took your records down with it.', money: -260, stats: [{ stat: 'mentalHealth', delta: -3 }] },
  { id: 'fl-mystery-smell', kind: 'home', tone: 'odd', text: 'There is a smell. You have not found the smell. The smell has not found you.', stats: [{ stat: 'mentalHealth', delta: -3 }] },
  { id: 'fl-neighbour-cookies', kind: 'home', tone: 'good', text: 'The neighbour you have avoided for a year left cookies at your door with a note saying they like your music.', stats: [{ stat: 'mentalHealth', delta: 6 }, { stat: 'reputation', delta: 1 }], minStars: 1 },

  // ─── Body ──────────────────────────────────────────────────────────────────
  { id: 'fl-lost-voice', kind: 'body', tone: 'bad', text: 'You lost your voice completely for nine days. Not a whisper.', stats: [{ stat: 'vocalSkill', delta: -5 }, { stat: 'energy', delta: -10 }] },
  { id: 'fl-dentist', kind: 'body', tone: 'bad', text: 'A tooth went wrong at the worst possible time and cost what teeth cost.', money: -1100, scale: true, stats: [{ stat: 'energy', delta: -6 }] },
  { id: 'fl-gym-streak', kind: 'body', tone: 'good', text: 'You went running every morning this month and your lungs noticed.', stats: [{ stat: 'energy', delta: 12 }, { stat: 'discipline', delta: 5 }, { stat: 'vocalSkill', delta: 2 }] },
  { id: 'fl-food-poisoning', kind: 'body', tone: 'bad', text: 'Something you ate took three days of your life and gave nothing back.', stats: [{ stat: 'energy', delta: -14 }] },
  { id: 'fl-sprained-ankle', kind: 'body', tone: 'bad', text: 'You went over on your ankle coming off a kerb and spent the month in one shoe.', stats: [{ stat: 'energy', delta: -9 }, { stat: 'charisma', delta: -1 }] },
  { id: 'fl-eyes-tested', kind: 'body', tone: 'odd', text: 'You finally got your eyes tested. You have needed glasses for about six years.', money: -240, stats: [{ stat: 'mentalHealth', delta: 2 }] },
  { id: 'fl-haircut-wrong', kind: 'body', tone: 'bad', text: 'The barber heard something very different from what you said.', stats: [{ stat: 'charisma', delta: -4 }, { stat: 'mentalHealth', delta: -3 }] },
  { id: 'fl-haircut-right', kind: 'body', tone: 'good', text: 'You got a haircut that changed how rooms treat you.', money: -90, stats: [{ stat: 'charisma', delta: 5 }, { stat: 'mentalHealth', delta: 4 }] },
  { id: 'fl-back-went', kind: 'body', tone: 'bad', text: 'Your back went while picking up a bag. Not a heavy bag. A bag.', stats: [{ stat: 'energy', delta: -11 }] },
  { id: 'fl-doctor-fine', kind: 'body', tone: 'good', text: 'The thing you had been quietly worrying about turned out to be nothing.', stats: [{ stat: 'mentalHealth', delta: 11 }, { stat: 'energy', delta: 4 }] },
  { id: 'fl-allergy', kind: 'body', tone: 'bad', text: 'You developed an allergy to something you have eaten your whole life.', stats: [{ stat: 'energy', delta: -5 }, { stat: 'mentalHealth', delta: -2 }] },
  { id: 'fl-quit-caffeine', kind: 'body', tone: 'odd', text: 'You quit coffee for two weeks. Everyone around you suffered more than you did.', stats: [{ stat: 'energy', delta: -4 }, { stat: 'discipline', delta: 6 }, { stat: 'mentalHealth', delta: -2 }] },
  { id: 'fl-slept-wrong', kind: 'body', tone: 'bad', text: 'You slept on your neck wrong and could only look one direction for a week.', stats: [{ stat: 'energy', delta: -6 }] },
  { id: 'fl-vocal-coach-tip', kind: 'body', tone: 'good', text: 'A stranger at a bus stop told you to breathe lower. It was the best vocal advice you have had.', stats: [{ stat: 'vocalSkill', delta: 5 }], thread: 'bus-stop-teacher' },
  { id: 'fl-hand-cut', kind: 'body', tone: 'bad', text: 'You cut your hand opening a tin and could not play anything for two weeks.', stats: [{ stat: 'energy', delta: -5 }, { stat: 'creativity', delta: -2 }] },
  { id: 'fl-growth-spurt-fitness', kind: 'body', tone: 'good', text: 'You started swimming. Your breath control is suddenly embarrassing to your old self.', stats: [{ stat: 'vocalSkill', delta: 4 }, { stat: 'energy', delta: 7 }] },
  { id: 'fl-sunburn', kind: 'body', tone: 'odd', text: 'You fell asleep outside and came back a colour not found in nature.', stats: [{ stat: 'charisma', delta: -3 }, { stat: 'energy', delta: -3 }] },
  { id: 'fl-migraine', kind: 'body', tone: 'bad', text: 'A migraine took the only free week you had.', stats: [{ stat: 'energy', delta: -10 }, { stat: 'mentalHealth', delta: -4 }] },
  { id: 'fl-therapy-start', kind: 'body', tone: 'good', text: 'You went to a first appointment you had cancelled four times.', money: -160, scale: true, stats: [{ stat: 'mentalHealth', delta: 12 }] },
  { id: 'fl-tattoo', kind: 'body', tone: 'odd', text: 'You got a tattoo at two in the morning. You stand by it. Mostly.', money: -300, scale: true, stats: [{ stat: 'authenticity', delta: 3 }, { stat: 'charisma', delta: 2 }] },

  // ─── Food ──────────────────────────────────────────────────────────────────
  { id: 'fl-free-dessert', kind: 'food', tone: 'good', text: 'The waiter brought a dessert nobody ordered and refused to take it back.', stats: [{ stat: 'mentalHealth', delta: 4 }] },
  { id: 'fl-burnt-everything', kind: 'food', tone: 'odd', text: 'You tried to cook for someone and set off every alarm in the building.', stats: [{ stat: 'mentalHealth', delta: -2 }, { stat: 'charisma', delta: -1 }] },
  { id: 'fl-good-coffee', kind: 'food', tone: 'good', text: 'You found a coffee place that knows your order. Small thing. Not a small thing.', stats: [{ stat: 'mentalHealth', delta: 5 }, { stat: 'energy', delta: 3 }] },
  { id: 'fl-delivery-wrong', kind: 'food', tone: 'odd', text: 'Your delivery arrived at the wrong address and you ate whatever did arrive.', money: -45 },
  { id: 'fl-restaurant-comped', kind: 'food', tone: 'good', text: 'The owner recognised you and would not let you pay for anything.', money: 220, scale: true, stats: [{ stat: 'reputation', delta: 2 }], minStars: 2 },
  { id: 'fl-cooking-worked', kind: 'food', tone: 'good', text: 'You cooked one proper meal from nothing and felt briefly like an adult.', stats: [{ stat: 'mentalHealth', delta: 5 }, { stat: 'discipline', delta: 2 }] },
  { id: 'fl-choked', kind: 'food', tone: 'bad', text: 'You choked on a grape at a dinner and someone had to intervene. Everyone is fine. Nobody will forget.', stats: [{ stat: 'mentalHealth', delta: -5 }, { stat: 'charisma', delta: -2 }] },
  { id: 'fl-month-of-noodles', kind: 'food', tone: 'bad', text: 'You ate the same cheap noodles every night this month because that was the budget.', stats: [{ stat: 'energy', delta: -7 }, { stat: 'authenticity', delta: 2 }], maxStars: 2 },
  { id: 'fl-chef-fan', kind: 'food', tone: 'good', text: 'A chef sent out a dish named after one of your songs.', stats: [{ stat: 'reputation', delta: 3 }, { stat: 'mentalHealth', delta: 5 }], minStars: 3, needs: 'released' },
  { id: 'fl-spilled-on-white', kind: 'food', tone: 'odd', text: 'You wore white and ate something red. The two facts met.', stats: [{ stat: 'charisma', delta: -2 }] },
  { id: 'fl-market-haul', kind: 'food', tone: 'good', text: 'You went to a market at closing time and came back with a week of food for almost nothing.', money: -25, stats: [{ stat: 'discipline', delta: 3 }, { stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-bad-oyster', kind: 'food', tone: 'bad', text: 'One oyster. One. It cost you a weekend.', stats: [{ stat: 'energy', delta: -12 }] },
];
