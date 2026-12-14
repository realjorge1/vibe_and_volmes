import type { FlashEvent } from '../../../types/flash';

/**
 * The street, the city and the animals in it. The cat is in here.
 */
export const OUTSIDE_FLASH: FlashEvent[] = [
  // ─── Street & travel ───────────────────────────────────────────────────────
  { id: 'fl-hit-cat', kind: 'street', tone: 'bad', text: 'You clipped a woman’s cat reversing out of a drive. The cat is fine. The woman is not.', money: -340, scale: true, stats: [{ stat: 'mentalHealth', delta: -7 }, { stat: 'reputation', delta: -2 }], needs: 'car', thread: 'the-cat-lady' },
  { id: 'fl-flat-tyre', kind: 'street', tone: 'bad', text: 'A flat tyre, in the rain, on the way to somewhere that mattered.', money: -180, scale: true, stats: [{ stat: 'energy', delta: -6 }, { stat: 'mentalHealth', delta: -4 }], needs: 'car' },
  { id: 'fl-car-keyed', kind: 'street', tone: 'bad', text: 'Someone keyed your car along the whole side. No note, no reason.', money: -900, scale: true, stats: [{ stat: 'mentalHealth', delta: -6 }], needs: 'car' },
  { id: 'fl-missed-train', kind: 'street', tone: 'bad', text: 'You missed the last train by eleven seconds and watched it leave.', money: -120, stats: [{ stat: 'energy', delta: -5 }, { stat: 'mentalHealth', delta: -3 }] },
  { id: 'fl-upgraded-seat', kind: 'street', tone: 'good', text: 'They upgraded you at the gate without explaining why and you did not ask.', stats: [{ stat: 'energy', delta: 6 }, { stat: 'mentalHealth', delta: 5 }] },
  { id: 'fl-lost-luggage', kind: 'street', tone: 'bad', text: 'Your bag went to a different country and came back a week later, damp.', money: -300, scale: true, stats: [{ stat: 'mentalHealth', delta: -5 }] },
  { id: 'fl-walked-home', kind: 'street', tone: 'good', text: 'You walked two hours home at night instead of getting a cab and wrote a whole verse doing it.', stats: [{ stat: 'writing', delta: 5 }, { stat: 'energy', delta: -4 }, { stat: 'mentalHealth', delta: 4 }] },
  { id: 'fl-fender-bender', kind: 'street', tone: 'bad', text: 'A small collision in a car park turned into a very long afternoon.', money: -1100, scale: true, stats: [{ stat: 'mentalHealth', delta: -7 }], needs: 'car' },
  { id: 'fl-wrong-stop', kind: 'street', tone: 'odd', text: 'You fell asleep on the bus and woke up somewhere you had never heard of.', money: -45, stats: [{ stat: 'energy', delta: -4 }, { stat: 'creativity', delta: 3 }] },
  { id: 'fl-rain-caught', kind: 'street', tone: 'odd', text: 'You got caught in rain so sudden it was almost funny, and it was, eventually.', stats: [{ stat: 'energy', delta: -3 }, { stat: 'mentalHealth', delta: 2 }] },
  { id: 'fl-bike-stolen', kind: 'street', tone: 'bad', text: 'Your bike was stolen from outside a place you were in for four minutes.', money: -400, stats: [{ stat: 'mentalHealth', delta: -5 }] },
  { id: 'fl-green-lights', kind: 'street', tone: 'good', text: 'Every single light was green the whole way across town. You will never prove it happened.', stats: [{ stat: 'mentalHealth', delta: 4 }], needs: 'car' },
  { id: 'fl-towed', kind: 'street', tone: 'bad', text: 'Your car was towed from a space with a sign you genuinely did not see.', money: -450, scale: true, stats: [{ stat: 'mentalHealth', delta: -6 }], needs: 'car' },
  { id: 'fl-breakdown-helped', kind: 'street', tone: 'good', text: 'You broke down and a complete stranger spent an hour of their evening fixing it.', stats: [{ stat: 'mentalHealth', delta: 8 }, { stat: 'authenticity', delta: 2 }], needs: 'car' },
  { id: 'fl-roadworks', kind: 'street', tone: 'bad', text: 'Roadworks appeared on your only route and stayed for the entire month.', stats: [{ stat: 'energy', delta: -5 }, { stat: 'mentalHealth', delta: -3 }] },
  { id: 'fl-petrol-wrong', kind: 'street', tone: 'bad', text: 'You put the wrong fuel in. The engine had opinions about it.', money: -1300, scale: true, stats: [{ stat: 'mentalHealth', delta: -6 }], needs: 'car' },

  // ─── The city ──────────────────────────────────────────────────────────────
  { id: 'fl-blackout-city', kind: 'city', tone: 'odd', text: 'The whole block lost power and the street came outside and talked to each other for once.', stats: [{ stat: 'mentalHealth', delta: 5 }, { stat: 'writing', delta: 3 }] },
  { id: 'fl-heatwave', kind: 'city', tone: 'bad', text: 'A heatwave sat on the city for three weeks and nobody slept.', stats: [{ stat: 'energy', delta: -9 }, { stat: 'mentalHealth', delta: -4 }] },
  { id: 'fl-first-snow', kind: 'city', tone: 'good', text: 'The first snow came early and the whole city went quiet for an afternoon.', stats: [{ stat: 'mentalHealth', delta: 7 }, { stat: 'creativity', delta: 3 }] },
  { id: 'fl-street-festival', kind: 'city', tone: 'good', text: 'A street festival started outside your door and you ended up in it until four in the morning.', money: -120, stats: [{ stat: 'charisma', delta: 4 }, { stat: 'energy', delta: -7 }, { stat: 'mentalHealth', delta: 7 }] },
  { id: 'fl-old-venue-closed', kind: 'city', tone: 'bad', text: 'The venue where you played your first show closed down. Flats, apparently.', stats: [{ stat: 'mentalHealth', delta: -8 }, { stat: 'authenticity', delta: 3 }, { stat: 'writing', delta: 3 }], thread: 'the-first-venue' },
  { id: 'fl-mural', kind: 'city', tone: 'good', text: 'Someone painted a mural at the end of your road and you are fairly sure one of the faces is yours.', stats: [{ stat: 'reputation', delta: 3 }, { stat: 'mentalHealth', delta: 6 }], minStars: 3 },
  { id: 'fl-noise-complaint', kind: 'city', tone: 'bad', text: 'A noise complaint about your writing hours. From a building you do not live in.', money: -150, stats: [{ stat: 'mentalHealth', delta: -4 }] },
  { id: 'fl-market-day', kind: 'city', tone: 'good', text: 'You spent a whole Saturday wandering a market with no plan and no phone.', stats: [{ stat: 'mentalHealth', delta: 8 }, { stat: 'creativity', delta: 4 }, { stat: 'energy', delta: -3 }] },
  { id: 'fl-protest-blocked', kind: 'city', tone: 'odd', text: 'A protest closed the centre and you were four hours late to everything.', stats: [{ stat: 'energy', delta: -5 }, { stat: 'authenticity', delta: 2 }] },
  { id: 'fl-neighbourhood-changed', kind: 'city', tone: 'bad', text: 'Your corner shop became something with one word on the sign and a queue outside.', stats: [{ stat: 'mentalHealth', delta: -4 }, { stat: 'writing', delta: 3 }] },
  { id: 'fl-rooftop', kind: 'city', tone: 'good', text: 'You found a way onto a roof and watched the city for an hour.', stats: [{ stat: 'creativity', delta: 6 }, { stat: 'mentalHealth', delta: 6 }] },
  { id: 'fl-flooded-street', kind: 'city', tone: 'bad', text: 'The street flooded and took your shoes, your plans and your patience.', money: -200, stats: [{ stat: 'energy', delta: -6 }, { stat: 'mentalHealth', delta: -4 }] },

  // ─── Animals ───────────────────────────────────────────────────────────────
  { id: 'fl-dog-followed', kind: 'animals', tone: 'odd', text: 'A dog followed you for nine blocks. You checked for a collar. There was no collar.', stats: [{ stat: 'mentalHealth', delta: 4 }], thread: 'the-dog-that-followed' },
  { id: 'fl-pigeon-incident', kind: 'animals', tone: 'bad', text: 'A pigeon got you, on the shoulder, on the way to something you had dressed up for.', stats: [{ stat: 'charisma', delta: -2 }, { stat: 'mentalHealth', delta: -2 }] },
  { id: 'fl-cat-adopted-you', kind: 'animals', tone: 'good', text: 'A cat decided you lived together now. You were not consulted.', money: -90, stats: [{ stat: 'mentalHealth', delta: 9 }], thread: 'the-cat-that-stayed' },
  { id: 'fl-vet-bill', kind: 'animals', tone: 'bad', text: 'An emergency vet visit at midnight. Everyone survived except your account.', money: -800, scale: true, stats: [{ stat: 'mentalHealth', delta: -5 }], needs: 'pet' },
  { id: 'fl-dog-ate-lyrics', kind: 'animals', tone: 'odd', text: 'Something with teeth ate the only copy of a verse you were pleased with.', stats: [{ stat: 'writing', delta: -3 }, { stat: 'mentalHealth', delta: -4 }], needs: 'pet' },
  { id: 'fl-fox-bins', kind: 'animals', tone: 'odd', text: 'A fox has been taking your bins apart nightly and leaving the evidence in a pattern.', stats: [{ stat: 'mentalHealth', delta: -2 }, { stat: 'creativity', delta: 2 }] },
  { id: 'fl-bird-window', kind: 'animals', tone: 'bad', text: 'A bird hit your window while you were writing and you did not write again that day.', stats: [{ stat: 'mentalHealth', delta: -5 }] },
  { id: 'fl-horse-field', kind: 'animals', tone: 'good', text: 'You stopped at a field and fed a horse half a sandwich. Nothing else happened. It was the best part of the month.', stats: [{ stat: 'mentalHealth', delta: 7 }] },
  { id: 'fl-wasp-nest', kind: 'animals', tone: 'bad', text: 'There was a wasp nest in the wall. There is now a hole in the wall and a bill.', money: -280, scale: true, stats: [{ stat: 'energy', delta: -4 }], needs: 'own-place' },
  { id: 'fl-studio-mouse', kind: 'animals', tone: 'odd', text: 'A mouse has been living in the studio. It is not afraid of you. It has heard everything.', stats: [{ stat: 'mentalHealth', delta: 2 }, { stat: 'creativity', delta: 2 }] },
  { id: 'fl-pet-fame', kind: 'animals', tone: 'good', text: 'A photo of your pet did better online than anything you have ever released.', fans: 20, scale: true, stats: [{ stat: 'mentalHealth', delta: 3 }, { stat: 'charisma', delta: -1 }], needs: 'pet', minStars: 1 },
];
