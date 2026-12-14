import type { FlashEvent } from '../../../types/flash';

/**
 * A second pass over the corners of a life that were thin: food, animals, the
 * city, family and being known. Skewed a little kinder than the first batch,
 * because a life that is only setbacks stops being a life and becomes a
 * punishment.
 */
export const MORE_FLASH: FlashEvent[] = [
  // ─── Food ──────────────────────────────────────────────────────────────────
  { id: 'fl-mum-food', kind: 'food', tone: 'good', text: 'Someone sent you home with containers of food and refused to discuss it.', stats: [{ stat: 'mentalHealth', delta: 8 }, { stat: 'energy', delta: 5 }] },
  { id: 'fl-late-kitchen', kind: 'food', tone: 'good', text: 'A kitchen stayed open for you after a session because the chef used to play too.', money: -70, stats: [{ stat: 'mentalHealth', delta: 6 }], thread: 'the-chef-who-played' },
  { id: 'fl-expired', kind: 'food', tone: 'bad', text: 'You ate something four days past its date on purpose and thought about it all night.', stats: [{ stat: 'energy', delta: -5 }] },
  { id: 'fl-hot-sauce', kind: 'food', tone: 'odd', text: 'You badly misjudged a hot sauce in front of people whose opinion you cared about.', stats: [{ stat: 'charisma', delta: -2 }, { stat: 'mentalHealth', delta: 2 }] },
  { id: 'fl-birthday-cake', kind: 'food', tone: 'good', text: 'Somebody remembered a thing you mentioned once and baked it.', stats: [{ stat: 'mentalHealth', delta: 9 }] },
  { id: 'fl-dropped-takeaway', kind: 'food', tone: 'bad', text: 'You dropped the whole takeaway on the step. All of it. On the step.', money: -40, stats: [{ stat: 'mentalHealth', delta: -4 }] },
  { id: 'fl-meal-with-stranger', kind: 'food', tone: 'good', text: 'A shared table at a busy place turned into a two-hour dinner with someone you will never see again.', stats: [{ stat: 'mentalHealth', delta: 6 }, { stat: 'writing', delta: 3 }] },
  { id: 'fl-coffee-closed', kind: 'food', tone: 'bad', text: 'Your coffee place closed down. You have tried three others. None of them are it.', stats: [{ stat: 'mentalHealth', delta: -5 }, { stat: 'energy', delta: -2 }] },

  // ─── Animals ───────────────────────────────────────────────────────────────
  { id: 'fl-cat-on-keys', kind: 'animals', tone: 'odd', text: 'A cat walked across the keyboard and played something better than your intro.', stats: [{ stat: 'creativity', delta: 4 }, { stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-dog-park-friend', kind: 'animals', tone: 'good', text: 'A dog you have never met chose you out of a whole park.', stats: [{ stat: 'mentalHealth', delta: 7 }] },
  { id: 'fl-seagull-chips', kind: 'animals', tone: 'bad', text: 'A seagull took your lunch out of your hand with real confidence.', money: -18, stats: [{ stat: 'mentalHealth', delta: -2 }] },
  { id: 'fl-rescued-bird', kind: 'animals', tone: 'good', text: 'You spent an hour getting a stunned bird into a box and it flew off fine.', stats: [{ stat: 'mentalHealth', delta: 7 }, { stat: 'energy', delta: -3 }] },
  { id: 'fl-neighbour-dog-barks', kind: 'animals', tone: 'bad', text: 'The dog next door has decided the night is for barking.', stats: [{ stat: 'energy', delta: -5 }, { stat: 'mentalHealth', delta: -4 }] },
  { id: 'fl-pet-vet-clear', kind: 'animals', tone: 'good', text: 'The vet said the thing you were scared of was nothing at all.', money: -120, stats: [{ stat: 'mentalHealth', delta: 10 }], needs: 'pet' },
  { id: 'fl-swans', kind: 'animals', tone: 'odd', text: 'You were chased by a swan in front of several witnesses.', stats: [{ stat: 'charisma', delta: -2 }, { stat: 'energy', delta: -3 }, { stat: 'mentalHealth', delta: 2 }] },

  // ─── The city ──────────────────────────────────────────────────────────────
  { id: 'fl-old-record-shop', kind: 'city', tone: 'good', text: 'You spent three hours in a record shop and the owner put things aside for you.', money: -140, scale: true, stats: [{ stat: 'creativity', delta: 5 }, { stat: 'mentalHealth', delta: 6 }] },
  { id: 'fl-night-bus', kind: 'city', tone: 'odd', text: 'You rode the night bus to the end of the line and back, just to think.', money: -12, stats: [{ stat: 'writing', delta: 5 }, { stat: 'energy', delta: -4 }] },
  { id: 'fl-library-day', kind: 'city', tone: 'good', text: 'You worked in a library all day like a student and got more done than in a month.', stats: [{ stat: 'writing', delta: 6 }, { stat: 'discipline', delta: 4 }] },
  { id: 'fl-city-strike', kind: 'city', tone: 'bad', text: 'Transport stopped for a week and everything you had planned moved or died.', money: -220, scale: true, stats: [{ stat: 'energy', delta: -6 }, { stat: 'mentalHealth', delta: -4 }] },
  { id: 'fl-free-gig-stumbled', kind: 'city', tone: 'good', text: 'You wandered into a tiny gig by accident and it was the best thing you heard all year.', money: -20, stats: [{ stat: 'creativity', delta: 7 }, { stat: 'mentalHealth', delta: 6 }] },
  { id: 'fl-scaffolding', kind: 'city', tone: 'bad', text: 'Scaffolding went up outside your window and the light has gone with it.', stats: [{ stat: 'mentalHealth', delta: -5 }, { stat: 'creativity', delta: -2 }], needs: 'own-place' },
  { id: 'fl-fireworks', kind: 'city', tone: 'good', text: 'Fireworks went off over the city for something you had nothing to do with, and you watched all of it.', stats: [{ stat: 'mentalHealth', delta: 6 }] },
  { id: 'fl-bad-landlord-city', kind: 'city', tone: 'bad', text: 'Half the street got letters about the building being sold.', stats: [{ stat: 'mentalHealth', delta: -6 }, { stat: 'writing', delta: 2 }], maxStars: 3 },

  // ─── Family & the people who knew you first ────────────────────────────────
  { id: 'fl-grandparent-story', kind: 'family', tone: 'good', text: 'An older relative told you a story about your family you had never heard, and it explains a lot.', stats: [{ stat: 'writing', delta: 6 }, { stat: 'authenticity', delta: 4 }, { stat: 'mentalHealth', delta: 5 }], thread: 'the-family-story' },
  { id: 'fl-sibling-rivalry', kind: 'family', tone: 'bad', text: 'A comparison was made at a family thing and it sat badly with everyone.', stats: [{ stat: 'mentalHealth', delta: -7 }] },
  { id: 'fl-childhood-home-sold', kind: 'family', tone: 'bad', text: 'The house you grew up in sold to somebody else. You drove past once.', stats: [{ stat: 'mentalHealth', delta: -9 }, { stat: 'writing', delta: 5 }], thread: 'the-house-that-sold' },
  { id: 'fl-cooked-for-family', kind: 'family', tone: 'good', text: 'You cooked for everyone for the first time and nobody could believe it was you.', money: -90, stats: [{ stat: 'mentalHealth', delta: 8 }, { stat: 'charisma', delta: 2 }] },
  { id: 'fl-parent-ill', kind: 'family', tone: 'bad', text: 'A parent was in hospital for a few days and nothing else in your life existed.', money: -400, scale: true, stats: [{ stat: 'mentalHealth', delta: -12 }, { stat: 'energy', delta: -6 }] },
  { id: 'fl-old-friend-success', kind: 'family', tone: 'odd', text: 'Someone you grew up with is doing very well at something completely different, and you are mostly happy about it.', stats: [{ stat: 'mentalHealth', delta: -2 }, { stat: 'discipline', delta: 3 }] },
  { id: 'fl-partner-first-listen', kind: 'family', tone: 'good', text: 'Your partner heard the new one before anybody and said the one thing you needed to hear.', stats: [{ stat: 'mentalHealth', delta: 9 }, { stat: 'creativity', delta: 3 }], needs: 'partner' },
  { id: 'fl-kid-drawing', kind: 'family', tone: 'good', text: 'Your kid drew you on a stage. The stage is purple. You are enormous.', stats: [{ stat: 'mentalHealth', delta: 12 }], needs: 'kid' },

  // ─── Being known ───────────────────────────────────────────────────────────
  { id: 'fl-radio-first', kind: 'fame', tone: 'good', text: 'You heard yourself on the radio by accident, driving, and nearly went off the road.', stats: [{ stat: 'mentalHealth', delta: 11 }], minStars: 2, needs: 'released' },
  { id: 'fl-wrong-lyric-viral', kind: 'fame', tone: 'odd', text: 'Everybody is singing a line of yours wrong and the wrong version is better.', fans: 12, scale: true, stats: [{ stat: 'mentalHealth', delta: 2 }, { stat: 'writing', delta: -1 }], minStars: 2, needs: 'released' },
  { id: 'fl-blocked-in', kind: 'fame', tone: 'bad', text: 'A crowd formed faster than you expected and getting out of it took security.', money: -300, scale: true, stats: [{ stat: 'mentalHealth', delta: -8 }], minStars: 4 },
  { id: 'fl-letter-from-fan', kind: 'fame', tone: 'good', text: 'A handwritten letter arrived. Actual paper. You have read it four times.', stats: [{ stat: 'fanLoyalty', delta: 5 }, { stat: 'mentalHealth', delta: 9 }], minStars: 1, needs: 'released' },
  { id: 'fl-parody', kind: 'fame', tone: 'odd', text: 'Somebody made a parody of you that is genuinely funny and now you cannot unhear it.', fans: 7, scale: true, stats: [{ stat: 'mentalHealth', delta: -3 }, { stat: 'charisma', delta: 2 }], minStars: 3 },
  { id: 'fl-asked-for-advice', kind: 'fame', tone: 'good', text: 'A younger artist asked you how to do this, and you realised you knew the answer.', stats: [{ stat: 'industryRespect', delta: 3 }, { stat: 'mentalHealth', delta: 7 }], minStars: 2 },
  { id: 'fl-nobody-came', kind: 'fame', tone: 'bad', text: 'You turned up to a thing in your honour and the room was a third full.', stats: [{ stat: 'mentalHealth', delta: -9 }, { stat: 'reputation', delta: -1 }], minStars: 2 },
  { id: 'fl-old-interview', kind: 'fame', tone: 'odd', text: 'An interview you gave years ago resurfaced and past-you had a lot to say.', fans: 4, scale: true, stats: [{ stat: 'authenticity', delta: 2 }, { stat: 'mentalHealth', delta: -3 }], minStars: 2 },

  // ─── Home, body, money, phone: a few more ──────────────────────────────────
  { id: 'fl-rearranged', kind: 'home', tone: 'good', text: 'You moved every piece of furniture at two in the morning and the room is better for it.', stats: [{ stat: 'mentalHealth', delta: 6 }, { stat: 'creativity', delta: 3 }, { stat: 'energy', delta: -5 }] },
  { id: 'fl-key-snapped', kind: 'home', tone: 'bad', text: 'Your key snapped in the lock with you on the wrong side of the door.', money: -220, stats: [{ stat: 'mentalHealth', delta: -4 }] },
  { id: 'fl-damp-patch', kind: 'home', tone: 'bad', text: 'A damp patch appeared and has been growing in a way you are choosing to ignore.', money: -350, scale: true, needs: 'own-place' },
  { id: 'fl-slept-on-sofa', kind: 'home', tone: 'odd', text: 'You fell asleep on the sofa with the lights on four nights running.', stats: [{ stat: 'energy', delta: -4 }, { stat: 'discipline', delta: -2 }] },
  { id: 'fl-voice-lesson-click', kind: 'body', tone: 'good', text: 'Something a teacher told you two years ago suddenly made sense in your throat.', stats: [{ stat: 'vocalSkill', delta: 6 }, { stat: 'mentalHealth', delta: 5 }] },
  { id: 'fl-hand-cramp', kind: 'body', tone: 'bad', text: 'Your writing hand cramped so badly you had to dictate for a week.', stats: [{ stat: 'writing', delta: -2 }, { stat: 'energy', delta: -4 }] },
  { id: 'fl-stopped-drinking', kind: 'body', tone: 'good', text: 'You did a month without a drink and everything got slightly sharper.', stats: [{ stat: 'energy', delta: 9 }, { stat: 'discipline', delta: 6 }, { stat: 'mentalHealth', delta: 5 }] },
  { id: 'fl-glasses-broke', kind: 'body', tone: 'bad', text: 'You sat on your glasses and spent nine days squinting at everything.', money: -200, stats: [{ stat: 'energy', delta: -3 }] },
  { id: 'fl-found-old-savings', kind: 'money', tone: 'good', text: 'An account you opened as a teenager has been quietly sitting there.', money: 320, scale: true, stats: [{ stat: 'mentalHealth', delta: 6 }] },
  { id: 'fl-double-charged', kind: 'money', tone: 'bad', text: 'You were charged twice for something and spent four hours proving it.', money: -150, scale: true, stats: [{ stat: 'mentalHealth', delta: -5 }, { stat: 'energy', delta: -3 }] },
  { id: 'fl-tipped-big', kind: 'money', tone: 'good', text: 'You tipped someone far too much for no reason and their face made your week.', money: -120, scale: true, stats: [{ stat: 'mentalHealth', delta: 7 }, { stat: 'reputation', delta: 1 }] },
  { id: 'fl-bill-shock-studio', kind: 'money', tone: 'bad', text: 'A studio invoice arrived with hours on it you do not remember booking.', money: -950, scale: true, stats: [{ stat: 'mentalHealth', delta: -6 }], minStars: 1 },
  { id: 'fl-phone-found', kind: 'phone', tone: 'good', text: 'You lost your phone in a cab and it came back the next morning, charged.', stats: [{ stat: 'mentalHealth', delta: 9 }] },
  { id: 'fl-group-chat-dead', kind: 'phone', tone: 'bad', text: 'A group chat that ran for nine years just stopped, and nobody said why.', stats: [{ stat: 'mentalHealth', delta: -6 }, { stat: 'writing', delta: 3 }] },
  { id: 'fl-voice-note-20min', kind: 'phone', tone: 'odd', text: 'Someone sent you a twenty-minute voice note. You listened to all of it.', stats: [{ stat: 'energy', delta: -2 }, { stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-studio-late-light', kind: 'studio', tone: 'good', text: 'You stayed until the light came up and left with something finished.', stats: [{ stat: 'writing', delta: 5 }, { stat: 'creativity', delta: 4 }, { stat: 'energy', delta: -6 }, { stat: 'mentalHealth', delta: 4 }] },
  { id: 'fl-wrong-key-whole-time', kind: 'studio', tone: 'bad', text: 'You had been singing it in the wrong key for three weeks. It is better in the right one, which is worse.', stats: [{ stat: 'mentalHealth', delta: -5 }, { stat: 'talent', delta: 3 }] },
  { id: 'fl-producer-free-hour', kind: 'studio', tone: 'good', text: 'A producer gave you a free hour because they liked something you did, and it turned into four.', stats: [{ stat: 'industryRespect', delta: 3 }, { stat: 'creativity', delta: 5 }], thread: 'the-free-hour' },
  { id: 'fl-stranger-hummed-back', kind: 'strangers', tone: 'good', text: 'You hummed something on a train and the person opposite finished it.', stats: [{ stat: 'mentalHealth', delta: 6 }, { stat: 'creativity', delta: 3 }] },
  { id: 'fl-argument-overheard', kind: 'strangers', tone: 'odd', text: 'You overheard an argument so specific you had to write it down.', stats: [{ stat: 'writing', delta: 5 }] },
  { id: 'fl-helped-with-pram', kind: 'strangers', tone: 'good', text: 'You carried a pram up a full flight of stairs and got nothing out of it except everything.', stats: [{ stat: 'mentalHealth', delta: 5 }, { stat: 'energy', delta: -2 }] },
  { id: 'fl-pavement-fall', kind: 'street', tone: 'bad', text: 'You went down hard on a wet pavement in front of a bus queue.', stats: [{ stat: 'energy', delta: -6 }, { stat: 'charisma', delta: -2 }, { stat: 'mentalHealth', delta: -3 }] },
  { id: 'fl-lift-offered', kind: 'street', tone: 'good', text: 'Someone pulled over in the rain and drove you the whole way, refusing petrol money.', stats: [{ stat: 'mentalHealth', delta: 8 }] },
  { id: 'fl-sat-nav-field', kind: 'street', tone: 'odd', text: 'The sat nav took you confidently into a field.', money: -30, stats: [{ stat: 'energy', delta: -3 }, { stat: 'mentalHealth', delta: 2 }], needs: 'car' },
  { id: 'fl-wrong-sized-delivery', kind: 'absurd', tone: 'odd', text: 'Something you ordered arrived at roughly ten times the size you expected.', money: -60, stats: [{ stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-name-mix-up', kind: 'absurd', tone: 'odd', text: 'A delivery driver has been calling you by someone else’s name for a year and it is far too late to correct it.', stats: [{ stat: 'mentalHealth', delta: 2 }] },
  { id: 'fl-chair-collapse-public', kind: 'absurd', tone: 'bad', text: 'A chair gave way under you in a quiet restaurant.', stats: [{ stat: 'charisma', delta: -3 }, { stat: 'mentalHealth', delta: -4 }] },
];
