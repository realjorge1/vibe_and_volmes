import type { FlashEvent } from '../../../types/flash';

/**
 * Money and the people who hand it to you or take it away. Most of these
 * scale: a secret admirer leaves $100 in a jacket when nobody knows your
 * name, and something considerably sillier when everybody does.
 */
export const MONEY_FLASH: FlashEvent[] = [
  // ─── Money ─────────────────────────────────────────────────────────────────
  { id: 'fl-secret-admirer', kind: 'money', tone: 'good', text: 'A secret admirer left money in your jacket pocket with no note and no name.', money: 100, scale: true, stats: [{ stat: 'mentalHealth', delta: 5 }], thread: 'secret-admirer' },
  { id: 'fl-tax-letter', kind: 'money', tone: 'bad', text: 'A letter arrived about a year you had stopped thinking about.', money: -1400, scale: true, stats: [{ stat: 'mentalHealth', delta: -7 }] },
  { id: 'fl-old-royalty', kind: 'money', tone: 'good', text: 'A royalty cheque turned up from something you had completely forgotten recording.', money: 380, scale: true, stats: [{ stat: 'mentalHealth', delta: 6 }], needs: 'released' },
  { id: 'fl-card-skimmed', kind: 'money', tone: 'bad', text: 'Your card was cloned and spent in a city you have never been to.', money: -700, scale: true, stats: [{ stat: 'mentalHealth', delta: -5 }] },
  { id: 'fl-subscription-audit', kind: 'money', tone: 'good', text: 'You finally went through your subscriptions. You had been paying for eleven things.', money: 180, scale: true, stats: [{ stat: 'discipline', delta: 4 }] },
  { id: 'fl-lottery-small', kind: 'money', tone: 'good', text: 'A scratch card you bought as a joke paid out.', money: 240, scale: true, stats: [{ stat: 'mentalHealth', delta: 5 }] },
  { id: 'fl-phone-bill', kind: 'money', tone: 'bad', text: 'You used data abroad without checking. The bill is a work of fiction.', money: -520, scale: true },
  { id: 'fl-lent-never-back', kind: 'money', tone: 'bad', text: 'You lent money to someone who has now stopped replying to anything.', money: -600, scale: true, stats: [{ stat: 'mentalHealth', delta: -6 }], thread: 'borrowed-and-gone' },
  { id: 'fl-paid-back', kind: 'money', tone: 'good', text: 'Someone paid you back money you had written off years ago.', money: 450, scale: true, stats: [{ stat: 'mentalHealth', delta: 7 }] },
  { id: 'fl-parking-ticket', kind: 'money', tone: 'bad', text: 'A parking ticket, for a space that was free yesterday.', money: -70, needs: 'car' },
  { id: 'fl-bank-error-good', kind: 'money', tone: 'odd', text: 'The bank made an error in your favour and then, four days later, noticed.', money: 0, stats: [{ stat: 'mentalHealth', delta: -2 }] },
  { id: 'fl-deposit-back', kind: 'money', tone: 'good', text: 'An old deposit came back in full, which nobody expected, least of all you.', money: 500, scale: true, stats: [{ stat: 'mentalHealth', delta: 4 }] },
  { id: 'fl-broken-screen-repair', kind: 'money', tone: 'bad', text: 'Three separate things broke in the same week and all of them were necessary.', money: -480, scale: true, stats: [{ stat: 'mentalHealth', delta: -5 }] },
  { id: 'fl-gift-expensive', kind: 'money', tone: 'good', text: 'Someone you barely know gave you something far too expensive and would not explain why.', money: 900, scale: true, stats: [{ stat: 'mentalHealth', delta: 3 }], minStars: 2, thread: 'too-generous-stranger' },
  { id: 'fl-fine-late', kind: 'money', tone: 'bad', text: 'A library book from nine years ago caught up with you.', money: -40, stats: [{ stat: 'mentalHealth', delta: -1 }] },
  { id: 'fl-insurance-paid', kind: 'money', tone: 'good', text: 'An insurance claim you expected to lose quietly paid out.', money: 1200, scale: true, stats: [{ stat: 'mentalHealth', delta: 8 }] },
  { id: 'fl-wallet-lost', kind: 'money', tone: 'bad', text: 'You lost your wallet. Cards, cash, and a photo you cannot replace.', money: -200, scale: true, stats: [{ stat: 'mentalHealth', delta: -8 }] },
  { id: 'fl-wallet-returned', kind: 'money', tone: 'good', text: 'Someone handed in your lost wallet with everything still in it.', stats: [{ stat: 'mentalHealth', delta: 10 }, { stat: 'authenticity', delta: 2 }] },
  { id: 'fl-dodgy-investment', kind: 'money', tone: 'bad', text: 'A friend-of-a-friend investment did exactly what everyone warned you it would.', money: -2200, scale: true, stats: [{ stat: 'mentalHealth', delta: -8 }], minStars: 2 },
  { id: 'fl-rare-vinyl-worth', kind: 'money', tone: 'good', text: 'A record you bought for pocket change turned out to be worth real money.', money: 700, scale: true, stats: [{ stat: 'mentalHealth', delta: 4 }] },
  { id: 'fl-split-bill', kind: 'money', tone: 'bad', text: 'You got talked into covering a table of fourteen people, six of whom you had never met.', money: -800, scale: true, stats: [{ stat: 'charisma', delta: 2 }, { stat: 'mentalHealth', delta: -4 }], minStars: 2 },
  { id: 'fl-found-note-street', kind: 'money', tone: 'good', text: 'You found a folded note on the pavement and nobody was looking for it.', money: 50, stats: [{ stat: 'mentalHealth', delta: 3 }] },
  { id: 'fl-utility-refund', kind: 'money', tone: 'good', text: 'You had been overpaying a bill for two years and they finally admitted it.', money: 340, scale: true, stats: [{ stat: 'mentalHealth', delta: 4 }] },
  { id: 'fl-scam-call', kind: 'money', tone: 'odd', text: 'You kept a scam caller on the line for forty minutes out of pure spite.', stats: [{ stat: 'mentalHealth', delta: 3 }, { stat: 'energy', delta: -2 }] },

  // ─── Strangers ─────────────────────────────────────────────────────────────
  { id: 'fl-stranger-paid-coffee', kind: 'strangers', tone: 'good', text: 'The person ahead of you in the queue paid for your coffee and left before you could say anything.', stats: [{ stat: 'mentalHealth', delta: 5 }] },
  { id: 'fl-stranger-insult', kind: 'strangers', tone: 'bad', text: 'A stranger told you exactly what they thought of your music, unprompted, in a supermarket.', stats: [{ stat: 'mentalHealth', delta: -6 }, { stat: 'authenticity', delta: 1 }], minStars: 1 },
  { id: 'fl-helped-stranger', kind: 'strangers', tone: 'good', text: 'You helped someone carry a wardrobe up four flights and they nearly cried.', stats: [{ stat: 'mentalHealth', delta: 6 }, { stat: 'energy', delta: -5 }, { stat: 'reputation', delta: 1 }] },
  { id: 'fl-mistaken-identity', kind: 'strangers', tone: 'odd', text: 'Someone was absolutely certain you were a different artist and would not be told otherwise.', stats: [{ stat: 'mentalHealth', delta: -3 }, { stat: 'charisma', delta: -1 }], minStars: 1 },
  { id: 'fl-old-man-advice', kind: 'strangers', tone: 'good', text: 'An old man on a bench told you something about patience that you are still thinking about.', stats: [{ stat: 'discipline', delta: 4 }, { stat: 'writing', delta: 3 }], thread: 'the-man-on-the-bench' },
  { id: 'fl-queue-fight', kind: 'strangers', tone: 'bad', text: 'A row broke out in front of you and someone decided you were involved.', stats: [{ stat: 'mentalHealth', delta: -5 }, { stat: 'energy', delta: -3 }] },
  { id: 'fl-kid-wave', kind: 'strangers', tone: 'good', text: 'A kid waved at you from a car window for no reason at all and it fixed your whole day.', stats: [{ stat: 'mentalHealth', delta: 6 }] },
  { id: 'fl-stranger-cried', kind: 'strangers', tone: 'good', text: 'Someone stopped you to say your song got them through something. They could not finish the sentence.', stats: [{ stat: 'mentalHealth', delta: 11 }, { stat: 'authenticity', delta: 4 }, { stat: 'fanLoyalty', delta: 3 }], minStars: 1, needs: 'released' },
  { id: 'fl-taxi-philosopher', kind: 'strangers', tone: 'odd', text: 'A driver explained the entire music industry to you for thirty minutes. Two things he said were right.', stats: [{ stat: 'industryRespect', delta: 1 }, { stat: 'mentalHealth', delta: 2 }] },
  { id: 'fl-wrong-number-friend', kind: 'strangers', tone: 'odd', text: 'A wrong number turned into a twenty-minute conversation with someone having a worse month than you.', stats: [{ stat: 'mentalHealth', delta: 4 }, { stat: 'writing', delta: 2 }] },
  { id: 'fl-shoved-crowd', kind: 'strangers', tone: 'bad', text: 'Someone shoved you in a crowd and you spent the night deciding what you should have said.', stats: [{ stat: 'mentalHealth', delta: -4 }] },
  { id: 'fl-bus-singing', kind: 'strangers', tone: 'good', text: 'You heard someone humming your melody on a bus. They had no idea you were there.', stats: [{ stat: 'mentalHealth', delta: 12 }, { stat: 'fanLoyalty', delta: 2 }], minStars: 2, needs: 'released' },
  { id: 'fl-stranger-busker', kind: 'strangers', tone: 'good', text: 'You put real money in a busker’s case and they played the rest of the song to you.', money: -60, scale: true, stats: [{ stat: 'mentalHealth', delta: 5 }, { stat: 'authenticity', delta: 2 }] },
  { id: 'fl-doorman-grudge', kind: 'strangers', tone: 'bad', text: 'A doorman decided he did not like your face, in front of everybody.', stats: [{ stat: 'mentalHealth', delta: -6 }, { stat: 'charisma', delta: -1 }] },
  { id: 'fl-stranger-tipped-off', kind: 'strangers', tone: 'good', text: 'A stranger warned you about something before it happened. You never found out how they knew.', stats: [{ stat: 'mentalHealth', delta: 3 }, { stat: 'industryRespect', delta: 2 }], thread: 'the-warning' },
];
