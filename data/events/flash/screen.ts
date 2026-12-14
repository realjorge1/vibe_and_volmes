import type { FlashEvent } from '../../../types/flash';

/**
 * Phones, the internet, and the genuinely strange. The toilet phone is in here.
 */
export const SCREEN_FLASH: FlashEvent[] = [
  // ─── Phone & internet ──────────────────────────────────────────────────────
  { id: 'fl-phone-toilet', kind: 'phone', tone: 'bad', text: 'Your phone fell in the toilet. You went in after it. Both of you lost.', money: -900, scale: true, stats: [{ stat: 'mentalHealth', delta: -5 }] },
  { id: 'fl-phone-cracked', kind: 'phone', tone: 'bad', text: 'You dropped your phone face down on concrete from exactly the wrong height.', money: -280, scale: true },
  { id: 'fl-backup-failed', kind: 'phone', tone: 'bad', text: 'Four months of voice memos went with the phone. Some of them were good.', stats: [{ stat: 'writing', delta: -5 }, { stat: 'creativity', delta: -3 }, { stat: 'mentalHealth', delta: -9 }] },
  { id: 'fl-old-demo-found', kind: 'phone', tone: 'good', text: 'You found a voice memo from years ago with an idea you are now good enough to finish.', stats: [{ stat: 'writing', delta: 5 }, { stat: 'creativity', delta: 4 }, { stat: 'mentalHealth', delta: 5 }] },
  { id: 'fl-sent-to-wrong-chat', kind: 'phone', tone: 'bad', text: 'You sent a message about someone to that someone.', stats: [{ stat: 'mentalHealth', delta: -8 }, { stat: 'charisma', delta: -2 }], thread: 'the-wrong-chat' },
  { id: 'fl-autocorrect-public', kind: 'phone', tone: 'odd', text: 'Autocorrect rewrote a public post into something far funnier than you intended. People preferred it.', fans: 8, scale: true, stats: [{ stat: 'charisma', delta: 2 }, { stat: 'reputation', delta: -1 }], minStars: 1 },
  { id: 'fl-left-on-read', kind: 'phone', tone: 'bad', text: 'Someone important opened your message, started typing, and then stopped. Days ago.', stats: [{ stat: 'mentalHealth', delta: -5 }] },
  { id: 'fl-old-photo-surfaced', kind: 'phone', tone: 'odd', text: 'A photo of you from six years ago is going around and you look like a completely different person.', fans: 5, scale: true, stats: [{ stat: 'mentalHealth', delta: -3 }, { stat: 'authenticity', delta: 2 }], minStars: 2 },
  { id: 'fl-charger-dead', kind: 'phone', tone: 'bad', text: 'Your charger died on the one night you needed the alarm.', stats: [{ stat: 'energy', delta: -6 }, { stat: 'discipline', delta: -2 }] },
  { id: 'fl-screen-time', kind: 'phone', tone: 'odd', text: 'Your phone told you your weekly screen time. You put the phone down. You picked it back up.', stats: [{ stat: 'mentalHealth', delta: -3 }, { stat: 'discipline', delta: 2 }] },
  { id: 'fl-deleted-apps', kind: 'phone', tone: 'good', text: 'You deleted everything off your phone for a week and wrote more than you had in a month.', stats: [{ stat: 'writing', delta: 6 }, { stat: 'mentalHealth', delta: 8 }, { stat: 'discipline', delta: 4 }] },
  { id: 'fl-hacked-account', kind: 'phone', tone: 'bad', text: 'Someone got into one of your accounts and posted nonsense for six hours before you noticed.', fans: -6, scale: true, stats: [{ stat: 'reputation', delta: -3 }, { stat: 'mentalHealth', delta: -6 }], minStars: 1 },
  { id: 'fl-dm-from-childhood', kind: 'phone', tone: 'good', text: 'Someone you sat next to when you were nine messaged to say they always knew.', stats: [{ stat: 'mentalHealth', delta: 7 }], minStars: 2, thread: 'the-old-classmate' },
  { id: 'fl-comment-stuck', kind: 'phone', tone: 'bad', text: 'One comment, out of thousands, has been living in your head rent free for three weeks.', stats: [{ stat: 'mentalHealth', delta: -7 }], minStars: 1 },
  { id: 'fl-algorithm-buried', kind: 'phone', tone: 'bad', text: 'Something changed somewhere and your posts stopped reaching anyone. Nobody will explain it.', fans: -4, scale: true, stats: [{ stat: 'mentalHealth', delta: -5 }], minStars: 1 },
  { id: 'fl-random-viral-clip', kind: 'phone', tone: 'good', text: 'A nine-second clip of you doing nothing in particular took off for no reason anyone can identify.', fans: 25, scale: true, stats: [{ stat: 'charisma', delta: 2 }], minStars: 1 },
  { id: 'fl-wifi-out', kind: 'phone', tone: 'bad', text: 'The internet was out for five days and the provider kept saying it was fine.', money: -60, stats: [{ stat: 'mentalHealth', delta: -4 }, { stat: 'energy', delta: -2 }] },
  { id: 'fl-stan-account', kind: 'phone', tone: 'odd', text: 'You found a fan account that knows more about your career than you do.', stats: [{ stat: 'fanLoyalty', delta: 3 }, { stat: 'mentalHealth', delta: 2 }], minStars: 2, thread: 'the-archivist' },
  { id: 'fl-ai-cover', kind: 'phone', tone: 'odd', text: 'Someone made a convincing fake of your voice singing a song you would never record.', fans: 6, scale: true, stats: [{ stat: 'authenticity', delta: -3 }, { stat: 'mentalHealth', delta: -4 }], minStars: 3, thread: 'the-fake-voice' },

  // ─── Absurd ────────────────────────────────────────────────────────────────
  { id: 'fl-wrong-funeral', kind: 'absurd', tone: 'odd', text: 'You went to the wrong funeral and did not realise until the third speaker.', stats: [{ stat: 'mentalHealth', delta: -4 }, { stat: 'writing', delta: 4 }] },
  { id: 'fl-trolley-free', kind: 'absurd', tone: 'odd', text: 'A supermarket trolley rolled across a car park and stopped precisely at your feet, like it had been sent.', stats: [{ stat: 'mentalHealth', delta: 2 }] },
  { id: 'fl-statue-still', kind: 'absurd', tone: 'odd', text: 'You stood very still to avoid someone and a tourist photographed you as a statue.', stats: [{ stat: 'charisma', delta: -1 }, { stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-lookalike-contest', kind: 'absurd', tone: 'odd', text: 'You came third in a lookalike contest for yourself.', money: 120, stats: [{ stat: 'mentalHealth', delta: -2 }, { stat: 'charisma', delta: 2 }], minStars: 3 },
  { id: 'fl-stuck-lift', kind: 'absurd', tone: 'bad', text: 'You were stuck in a lift for two hours with someone who wanted to pitch you something.', stats: [{ stat: 'energy', delta: -6 }, { stat: 'mentalHealth', delta: -5 }, { stat: 'industryRespect', delta: 1 }] },
  { id: 'fl-balloon', kind: 'absurd', tone: 'odd', text: 'A single balloon has been in the stairwell for eleven days. Nobody is claiming it.', stats: [{ stat: 'creativity', delta: 2 }] },
  { id: 'fl-same-dream', kind: 'absurd', tone: 'odd', text: 'You had the same dream four nights running and wrote half a song out of it.', stats: [{ stat: 'writing', delta: 5 }, { stat: 'creativity', delta: 4 }, { stat: 'energy', delta: -3 }] },
  { id: 'fl-wrong-stage', kind: 'absurd', tone: 'odd', text: 'You walked onto the wrong stage at the wrong event and got halfway through a greeting.', stats: [{ stat: 'charisma', delta: -3 }, { stat: 'mentalHealth', delta: -4 }], minStars: 2 },
  { id: 'fl-identical-stranger', kind: 'absurd', tone: 'odd', text: 'You met someone who looks exactly like you and neither of you handled it well.', stats: [{ stat: 'mentalHealth', delta: -3 }, { stat: 'creativity', delta: 3 }], thread: 'the-double' },
  { id: 'fl-letter-wrong-house', kind: 'absurd', tone: 'odd', text: 'A letter arrived addressed to someone who has not lived here for forty years. You read it. You should not have.', stats: [{ stat: 'writing', delta: 4 }, { stat: 'mentalHealth', delta: -2 }], thread: 'the-old-letter' },
  { id: 'fl-shoe-river', kind: 'absurd', tone: 'odd', text: 'You lost a shoe in circumstances you have decided not to discuss.', money: -110, stats: [{ stat: 'mentalHealth', delta: -2 }] },
  { id: 'fl-bird-in-house', kind: 'absurd', tone: 'odd', text: 'A bird got in and the two of you spent forty minutes negotiating.', stats: [{ stat: 'energy', delta: -4 }, { stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-prize-unwanted', kind: 'absurd', tone: 'odd', text: 'You won a raffle you never entered and now own something enormous.', money: -80, stats: [{ stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-clock-wrong', kind: 'absurd', tone: 'odd', text: 'A clock in your place has been an hour wrong for a month and you have been using it.', stats: [{ stat: 'discipline', delta: -3 }, { stat: 'mentalHealth', delta: -2 }] },
];
