import type { FlashEvent } from '../../../types/flash';

/**
 * The studio, the family and the strange weather of being known. These are
 * still not decisions — the career events do that. These are the things that
 * happen around the work while the work is happening.
 */
export const WORK_FLASH: FlashEvent[] = [
  // ─── Studio ────────────────────────────────────────────────────────────────
  { id: 'fl-session-crash', kind: 'studio', tone: 'bad', text: 'The session crashed and took the take with it. The one take.', stats: [{ stat: 'mentalHealth', delta: -8 }, { stat: 'energy', delta: -5 }] },
  { id: 'fl-mic-died', kind: 'studio', tone: 'bad', text: 'Your microphone died mid-verse and the replacement cost what replacements cost.', money: -550, scale: true, stats: [{ stat: 'energy', delta: -3 }] },
  { id: 'fl-accident-sound', kind: 'studio', tone: 'good', text: 'You hit the wrong key, kept it, and it became the best part of the track.', stats: [{ stat: 'creativity', delta: 6 }, { stat: 'talent', delta: 2 }] },
  { id: 'fl-neighbour-vocals', kind: 'studio', tone: 'odd', text: 'A neighbour’s argument bled onto a take and you have decided it stays in.', stats: [{ stat: 'authenticity', delta: 4 }, { stat: 'creativity', delta: 3 }] },
  { id: 'fl-wrote-in-one-go', kind: 'studio', tone: 'good', text: 'A whole song arrived in forty minutes and you still do not know where from.', stats: [{ stat: 'writing', delta: 8 }, { stat: 'creativity', delta: 5 }, { stat: 'energy', delta: -5 }] },
  { id: 'fl-blank-month', kind: 'studio', tone: 'bad', text: 'You sat down to write every day this month and nothing came. Not one line.', stats: [{ stat: 'writing', delta: -3 }, { stat: 'mentalHealth', delta: -9 }, { stat: 'discipline', delta: 3 }] },
  { id: 'fl-old-gear-found', kind: 'studio', tone: 'good', text: 'You found a broken pedal in a charity shop that makes a sound you cannot get any other way.', money: -60, stats: [{ stat: 'creativity', delta: 6 }] },
  { id: 'fl-engineer-moved', kind: 'studio', tone: 'bad', text: 'The engineer who knows how you work moved to another city.', stats: [{ stat: 'mentalHealth', delta: -6 }, { stat: 'industryRespect', delta: -2 }], thread: 'the-engineer-who-left' },
  { id: 'fl-hard-drive', kind: 'studio', tone: 'bad', text: 'A drive failed. The backup was on the same desk, which is not how backups work.', money: -400, scale: true, stats: [{ stat: 'mentalHealth', delta: -10 }, { stat: 'creativity', delta: -2 }] },
  { id: 'fl-studio-flood', kind: 'studio', tone: 'bad', text: 'Water came through the studio ceiling onto things that do not like water.', money: -1800, scale: true, stats: [{ stat: 'mentalHealth', delta: -8 }], minStars: 2 },
  { id: 'fl-sample-cleared', kind: 'studio', tone: 'good', text: 'A sample you assumed was impossible cleared first time, for almost nothing.', money: -200, scale: true, stats: [{ stat: 'creativity', delta: 5 }, { stat: 'industryRespect', delta: 3 }] },
  { id: 'fl-jam-stranger', kind: 'studio', tone: 'good', text: 'Someone wandered into the session, played eight bars, and left before anyone got their name.', stats: [{ stat: 'creativity', delta: 5 }, { stat: 'talent', delta: 2 }], thread: 'the-eight-bars' },
  { id: 'fl-voice-better', kind: 'studio', tone: 'good', text: 'Something unlocked in your voice this month and you can hear it on every take.', stats: [{ stat: 'vocalSkill', delta: 7 }, { stat: 'mentalHealth', delta: 5 }] },
  { id: 'fl-heard-own-song-worse', kind: 'studio', tone: 'bad', text: 'You listened back to something you were proud of and heard everything wrong with it.', stats: [{ stat: 'mentalHealth', delta: -6 }, { stat: 'talent', delta: 2 }] },

  // ─── Family & the people who knew you first ────────────────────────────────
  { id: 'fl-parent-proud', kind: 'family', tone: 'good', text: 'A parent told someone else, not you, that they were proud. It got back to you.', stats: [{ stat: 'mentalHealth', delta: 12 }, { stat: 'authenticity', delta: 2 }] },
  { id: 'fl-family-money-ask', kind: 'family', tone: 'bad', text: 'A relative who has never called before called about money.', money: -900, scale: true, stats: [{ stat: 'mentalHealth', delta: -7 }], minStars: 2, thread: 'the-relative-who-called' },
  { id: 'fl-sibling-show', kind: 'family', tone: 'good', text: 'Someone from your family came to a show for the first time and stood at the back, crying.', stats: [{ stat: 'mentalHealth', delta: 11 }, { stat: 'fanLoyalty', delta: 2 }], minStars: 1 },
  { id: 'fl-missed-birthday', kind: 'family', tone: 'bad', text: 'You missed a birthday that mattered and the apology did not fix it.', stats: [{ stat: 'mentalHealth', delta: -8 }, { stat: 'reputation', delta: -1 }] },
  { id: 'fl-old-friend-called', kind: 'family', tone: 'good', text: 'A friend you lost touch with called out of nowhere and it was like no time had passed.', stats: [{ stat: 'mentalHealth', delta: 9 }] },
  { id: 'fl-partner-sacrifice', kind: 'family', tone: 'good', text: 'Your partner rearranged their whole month around your schedule without mentioning it.', stats: [{ stat: 'mentalHealth', delta: 10 }, { stat: 'energy', delta: 4 }], needs: 'partner' },
  { id: 'fl-partner-argument', kind: 'family', tone: 'bad', text: 'An argument about nothing at all went on for three days and was never really about nothing.', stats: [{ stat: 'mentalHealth', delta: -9 }, { stat: 'writing', delta: 3 }], needs: 'partner' },
  { id: 'fl-kid-sang-it', kind: 'family', tone: 'good', text: 'Your kid sang one of your songs back to you, word perfect, with all the wrong words.', stats: [{ stat: 'mentalHealth', delta: 13 }], needs: 'kid' },
  { id: 'fl-kid-sick', kind: 'family', tone: 'bad', text: 'Your kid was ill for a week and the work simply did not happen.', money: -300, scale: true, stats: [{ stat: 'energy', delta: -10 }, { stat: 'mentalHealth', delta: -4 }], needs: 'kid' },
  { id: 'fl-family-photo', kind: 'family', tone: 'good', text: 'Someone sent you a photo from before any of this started. You have looked at it eleven times.', stats: [{ stat: 'mentalHealth', delta: 7 }, { stat: 'writing', delta: 4 }, { stat: 'authenticity', delta: 2 }] },
  { id: 'fl-hometown-forgot', kind: 'family', tone: 'bad', text: 'You went home and nobody made a thing of it, which was both a relief and not.', stats: [{ stat: 'mentalHealth', delta: -4 }, { stat: 'authenticity', delta: 4 }], minStars: 3 },
  { id: 'fl-taught-someone', kind: 'family', tone: 'good', text: 'You showed someone younger how to record on nothing, the way you had to.', stats: [{ stat: 'mentalHealth', delta: 7 }, { stat: 'reputation', delta: 2 }, { stat: 'industryRespect', delta: 1 }] },

  // ─── Being known ───────────────────────────────────────────────────────────
  { id: 'fl-recognised-first', kind: 'fame', tone: 'good', text: 'Someone recognised you in public for the very first time and you did not know what to do with your face.', stats: [{ stat: 'mentalHealth', delta: 9 }, { stat: 'charisma', delta: 2 }], minStars: 1, maxStars: 2 },
  { id: 'fl-photo-ambush', kind: 'fame', tone: 'bad', text: 'Someone filmed you eating and put it online with a caption you did not deserve.', fans: -3, scale: true, stats: [{ stat: 'mentalHealth', delta: -7 }], minStars: 3 },
  { id: 'fl-free-everything', kind: 'fame', tone: 'odd', text: 'Four separate companies sent you expensive things you can easily afford to buy.', money: 600, scale: true, stats: [{ stat: 'mentalHealth', delta: 2 }, { stat: 'authenticity', delta: -2 }], minStars: 3 },
  { id: 'fl-old-boss', kind: 'fame', tone: 'good', text: 'A manager who once told you to be realistic asked you for a photo.', stats: [{ stat: 'mentalHealth', delta: 10 }, { stat: 'charisma', delta: 2 }], minStars: 2 },
  { id: 'fl-fan-tattoo', kind: 'fame', tone: 'good', text: 'Somebody got one of your lyrics tattooed on them. Permanently. In your handwriting.', stats: [{ stat: 'fanLoyalty', delta: 6 }, { stat: 'mentalHealth', delta: 8 }], minStars: 2, needs: 'released' },
  { id: 'fl-doorstep', kind: 'fame', tone: 'bad', text: 'Someone found out where you live and waited outside. They were friendly. That was not the point.', stats: [{ stat: 'mentalHealth', delta: -11 }], minStars: 3, thread: 'the-one-who-waited' },
  { id: 'fl-misquoted', kind: 'fame', tone: 'bad', text: 'A quote of yours is going round with three of the words changed.', fans: -2, scale: true, stats: [{ stat: 'reputation', delta: -3 }, { stat: 'mentalHealth', delta: -5 }], minStars: 2 },
  { id: 'fl-named-in-song', kind: 'fame', tone: 'odd', text: 'Another artist mentioned you in a verse and nobody can agree whether it was a compliment.', fans: 10, scale: true, stats: [{ stat: 'industryRespect', delta: 2 }, { stat: 'mentalHealth', delta: -2 }], minStars: 3 },
  { id: 'fl-charity-anon', kind: 'fame', tone: 'good', text: 'You gave money to something quietly and it never came out, which was the idea.', money: -1500, scale: true, stats: [{ stat: 'mentalHealth', delta: 9 }, { stat: 'authenticity', delta: 4 }], minStars: 3 },
  { id: 'fl-played-in-shop', kind: 'fame', tone: 'good', text: 'You heard your own song in a shop and stood in the aisle until it finished.', stats: [{ stat: 'mentalHealth', delta: 10 }], minStars: 2, needs: 'released' },
  { id: 'fl-impersonator', kind: 'fame', tone: 'odd', text: 'Someone has been going around claiming to be you. They are reportedly very convincing.', stats: [{ stat: 'reputation', delta: -2 }, { stat: 'mentalHealth', delta: -3 }], minStars: 4, thread: 'the-impersonator' },
  { id: 'fl-fan-queue-cold', kind: 'fame', tone: 'good', text: 'People queued in the cold for hours for something of yours and you brought them all drinks.', money: -400, scale: true, stats: [{ stat: 'fanLoyalty', delta: 7 }, { stat: 'reputation', delta: 3 }], minStars: 3 },
];
