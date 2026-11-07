import Constants from 'expo-constants';

/**
 * WHERE THE POLICIES AND THE FEEDBACK CHANNEL LIVE.
 *
 * Three strings the owner supplies per build, the same way the backend URL
 * arrives (constants/aiConfig.ts): app config `extra.legal.*`, or env. They
 * are not in the repo because they are account-level facts, not code, and
 * they change without a release.
 *
 * Nothing here is a placeholder with a fake value: a row whose URL is missing
 * is HIDDEN rather than shown broken, so a beta build can never open a dead
 * privacy link in front of a store reviewer. `LEGAL_READY` is false until all
 * three are set, and that is what the first-run notice checks before it
 * offers the links.
 */

const extra = (Constants.expoConfig?.extra as Record<string, unknown> | undefined) ?? {};
const legal = (extra.legal as Record<string, unknown> | undefined) ?? {};

function str(configured: unknown, fromEnv: string | undefined): string {
  const value = typeof configured === 'string' && configured ? configured : (fromEnv ?? '');
  return value.trim();
}

/** True for an https URL we are willing to open. */
function isUrl(value: string): boolean {
  return /^https:\/\/[^\s]+\.[^\s]+/i.test(value);
}

/** True for a plain email address. */
function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export const PRIVACY_URL: string = str(legal.privacyUrl, process.env.EXPO_PUBLIC_PRIVACY_URL);
export const TERMS_URL: string = str(legal.termsUrl, process.env.EXPO_PUBLIC_TERMS_URL);

/**
 * Where feedback goes: an email address or an https form. Either is fine;
 * `feedbackHref()` turns it into something the OS can open.
 */
export const FEEDBACK_CONTACT: string = str(legal.feedback, process.env.EXPO_PUBLIC_FEEDBACK);

export const hasPrivacy = isUrl(PRIVACY_URL);
export const hasTerms = isUrl(TERMS_URL);
export const hasFeedback = isEmail(FEEDBACK_CONTACT) || isUrl(FEEDBACK_CONTACT);

/** Every compliance link is configured: the first-run notice can cite them. */
export const LEGAL_READY = hasPrivacy && hasTerms && hasFeedback;

/**
 * The feedback channel as a link, or null when none is configured. A subject
 * line only rides along on mail; a form gets a `?about=` instead, which a
 * form can read or ignore.
 */
export function feedbackHref(subject?: string): string | null {
  if (!hasFeedback) return null;
  if (isEmail(FEEDBACK_CONTACT)) {
    const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
    return `mailto:${FEEDBACK_CONTACT}${query}`;
  }
  if (!subject) return FEEDBACK_CONTACT;
  const join = FEEDBACK_CONTACT.includes('?') ? '&' : '?';
  return `${FEEDBACK_CONTACT}${join}about=${encodeURIComponent(subject)}`;
}

/**
 * What the first-run notice says. Blunt on purpose: the game is a drama about
 * a music career, and a player (or a parent, or a reviewer) should learn that
 * from the game rather than from a one-star review.
 */
export const MATURE_THEMES_NOTICE =
  'This is a story about a music career, and it does not look away: arrests ' +
  'and jail, relationships and break-ups, addiction and burnout, scandals, ' +
  'feuds and online pile-ons. The internet in the game can be cruel — except ' +
  'about photos of your own, which nothing in the game is ever unkind about.';
