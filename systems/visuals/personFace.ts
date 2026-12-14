import type { Person } from '../../types/people';
import type { StockPhoto } from '../../data/photos/photoPack';
import { FIRST_NAMES } from '../../data/life/names';
import type { Gender } from './people';
import { industryPortrait } from './illustratedIndustry';
import { planAvatar } from './scenes';
import { genderOfName, npcAccountId } from '../social/celebFeed';

const WOMAN = /\b(mom|mother|sister|wife|girlfriend|daughter|grandma|grandmother|aunt|fiancée)\b/i;
const MAN = /\b(dad|father|brother|husband|boyfriend|son|grandpa|grandfather|uncle|fiancé)\b/i;

/** Who someone in the artist's life is, by how they're called, then by name. */
export function personGender(p: Person): Gender {
  if (WOMAN.test(p.title)) return 'woman';
  if (MAN.test(p.title)) return 'man';
  // The invented family's names come in pairs: a woman's, then a man's.
  const i = FIRST_NAMES.indexOf(p.name.split(' ')[0]);
  if (i >= 0) return i % 2 === 0 ? 'woman' : 'man';
  return genderOfName(p.name, p.npcId ?? p.id);
}

/**
 * The face of someone in the artist's life: the profile picture of someone
 * met online, the same face a world artist wears in the apps, or a stable
 * synthetic face of the right gender. Parents and children get none: the
 * pack's faces are all young adults, so they keep their initial.
 */
export function personPhoto(p: Person): StockPhoto | null {
  if (p.role === 'parent' || p.role === 'child') return null;
  if (p.face) {
    const plan = planAvatar(p.face, p.name);
    if (plan.kind === 'photo') return plan.photo;
  }
  const g = personGender(p);
  if (p.npcId) {
    const gender = genderOfName(p.name, p.npcId);
    return industryPortrait(npcAccountId(p.npcId, gender), gender);
  }
  return industryPortrait(`person:${p.id}`, g);
}
