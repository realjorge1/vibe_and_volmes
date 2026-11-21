import type { PhotoTag, StockPhoto } from '../../data/photos/photoPack';
import { LIFE_ACTIVITIES } from '../../data/life/lifeActions';
import type { ActivityCategory } from '../../types/life';
import type { LuxuryCategory } from '../../types/status';
import { photoByKey, pickPhoto } from './photoIndex';

/**
 * WHAT EACH LIFE ACTIVITY LOOKS LIKE.
 *
 * Every activity card on the Life screen shows a photo from the pack. These
 * are the scenes they draw from, in priority order; an activity not listed
 * falls back to its category's. Pure and stable: the same activity always
 * gets the same picture, and no two in the same row share one.
 */
const ACTIVITY_TAGS: Record<string, readonly PhotoTag[]> = {
  'open-mic': ['mic', 'venue', 'stage'],
  practice: ['headphones', 'music', 'studio'],
  'producer-session': ['studio', 'dj', 'mic'],
  busking: ['music', 'street', 'city'],
  'songwriting-camp': ['lyrics', 'paper', 'studio'],
  gym: ['sneakers', 'dance', 'lifestyle'],
  therapy: ['sky', 'coffee', 'lifestyle'],
  doctor: ['sky', 'lifestyle', 'city'],
  rehab: ['rain', 'sky', 'moody'],
  'club-night': ['nightlife', 'party', 'dj'],
  afterparty: ['party', 'nightlife', 'hotel'],
  karaoke: ['mic', 'party', 'nightlife'],
  date: ['love', 'food', 'coffee'],
  'dating-app': ['phone', 'love', 'coffee'],
  'celebrity-date': ['paparazzi', 'fashion', 'flex'],
  invest: ['money', 'contract', 'paper'],
  'lend-friend': ['friends', 'money', 'coffee'],
  'merch-drop': ['fashion', 'sneakers', 'fans'],
  'start-fight': ['street', 'night', 'moody'],
  'public-diss': ['phone', 'press', 'moody'],
  'crash-party': ['party', 'flex', 'rooftop'],
  casino: ['money', 'nightlife', 'jewelry'],
  'beef-diss-track': ['studio', 'mic', 'moody'],
  'beef-subtweet': ['phone', 'moody', 'night'],
  'beef-go-live': ['phone', 'screen', 'nightlife'],
  'beef-receipts': ['paper', 'contract', 'phone'],
  'beef-pull-up': ['car', 'drive', 'street'],
  'beef-squash': ['friends', 'coffee', 'food'],
  'give-donate': ['friends', 'love', 'lifestyle'],
  'give-hospital': ['love', 'friends', 'lifestyle'],
  'give-hometown-show': ['crowd', 'stage', 'fans'],
  'give-feed-the-block': ['food', 'friends'],
  'give-scholarship': ['lyrics', 'paper', 'vinyl'],
  'jail-write': ['paper', 'lyrics', 'bw'],
  'jail-workout': ['moody', 'rain'],
  'jail-tape': ['phone', 'moody'],
  'jail-allies': ['moody', 'street'],
  'jail-call-home': ['rain', 'moody'],
  'jail-chaplain': ['rain', 'moody'],
  'jail-escape': ['night', 'rain', 'street'],
};

const CATEGORY_TAGS: Record<ActivityCategory, readonly PhotoTag[]> = {
  music: ['studio', 'mic', 'stage'],
  'mind-body': ['fit', 'sky', 'lifestyle'],
  nightlife: ['nightlife', 'party'],
  love: ['love', 'food', 'coffee'],
  money: ['money', 'contract'],
  risky: ['night', 'moody', 'street'],
  beef: ['moody', 'phone', 'press'],
  charity: ['friends', 'crowd', 'city'],
  jail: ['bw', 'rain', 'moody'],
};

let cache: Map<string, StockPhoto> | null = null;

function buildCache(): Map<string, StockPhoto> {
  const out = new Map<string, StockPhoto>();
  // Unique within a row only: asking for 40 different photos would run the good pools dry.
  const usedIn = new Map<ActivityCategory, Set<string>>();
  for (const a of LIFE_ACTIVITIES) {
    const used = usedIn.get(a.category) ?? new Set<string>();
    usedIn.set(a.category, used);
    const tags = ACTIVITY_TAGS[a.id] ?? CATEGORY_TAGS[a.category];
    const photo = pickPhoto(tags, `activity:${a.id}`, { avoid: used });
    out.set(a.id, photo);
    used.add(photo.key);
  }
  return out;
}

/** The photo for an activity card. */
export function activityPhoto(id: string): StockPhoto | null {
  if (!cache) cache = buildCache();
  return cache.get(id) ?? null;
}

/**
 * The Studio's key art: one hand-picked mic. A pick by the 'mic' tag could land on
 * a real brand's logo (the pack has a Blue and a Samson) or a stranger mid-song.
 */
const STUDIO_MIC = 'yk7e1j6040';

export function studioMicPhoto(): StockPhoto {
  return photoByKey(STUDIO_MIC) ?? pickPhoto(['mic', 'studio'], 'studio-hero', { orientation: 'landscape' });
}

// --- Homes and the luxury catalog -----------------------------------------------------

const HOME_TAGS: Record<string, readonly PhotoTag[]> = {
  'childhood-bedroom': ['home', 'lifestyle'],
  'shared-apartment': ['city', 'home'],
  'own-place': ['home', 'aesthetic'],
  penthouse: ['rooftop', 'city', 'flex'],
  mansion: ['pool', 'flex', 'home'],
};

/** The picture of a place to live. */
export function homePhoto(id: string): StockPhoto {
  return pickPhoto(HOME_TAGS[id] ?? ['home'], `home:${id}`, { orientation: 'landscape' });
}

const LUXURY_TAGS: Record<LuxuryCategory, readonly PhotoTag[]> = {
  fashion: ['fashion', 'sneakers'],
  jewelry: ['jewelry', 'flex'],
  watch: ['watch', 'jewelry'],
  car: ['car', 'drive'],
  property: ['home', 'pool', 'rooftop'],
  jet: ['jet', 'yacht', 'travel'],
  party: ['party', 'yacht', 'nightlife'],
  cosmetic: ['aesthetic', 'fashion'],
  security: ['city', 'night'],
  art: ['aesthetic', 'texture'],
};

/** The picture of something for sale. */
export function luxuryPhoto(id: string, category: LuxuryCategory, avoid?: ReadonlySet<string>): StockPhoto {
  return pickPhoto(LUXURY_TAGS[category], `luxury:${id}`, avoid ? { avoid } : {});
}
