import type { ArtistAppearance, ArtistEyewear, ArtistPreset } from '../../types/appearance';
import type { StockPhoto } from '../../data/photos/photoPack';
import type { FaceBox } from '../../data/photos/artistPack';
import { STUDIO_PORTRAIT_LAYER, studioPortrait } from './studioPortrait';

export const ARTIST_PRESETS = [
  { id: 'black-woman', label: 'Black · Braided', complexion: 'Deep warm', swatch: '#70483A' },
  { id: 'middle-eastern', label: 'Middle Eastern', complexion: 'Warm olive', swatch: '#A37352' },
  { id: 'white', label: 'White', complexion: 'Light peach', swatch: '#E2A483' },
  { id: 'latino-man', label: 'Latino · Curly', complexion: 'Medium brown', swatch: '#A56848' },
  { id: 'black', label: 'Black', complexion: 'Deep brown', swatch: '#654032' },
  { id: 'east-asian', label: 'East Asian', complexion: 'Light warm', swatch: '#E5B28A' },
  { id: 'south-asian', label: 'South Asian', complexion: 'Golden brown', swatch: '#A66A46' },
  { id: 'latino', label: 'Latino', complexion: 'Tan olive', swatch: '#BB8861' },
] as const;

export const DEFAULT_APPEARANCE: ArtistAppearance = { preset: 'black', tone: 'original', hair: 'locs', outfit: 'plum' };
export const ILLUSTRATED_FACE: FaceBox = [0.5, 0.16, 0.15];
export const SILVER_FRAMES_LEVEL = 3;

const EYEWEAR: Record<ArtistEyewear, number> = {
  shades: require('../../assets/illustrated/shades.png'),
  silver: require('../../assets/illustrated/silver.png'),
};

export function illustratedEyewear(key: string): number | null {
  if (!key.startsWith('illustrated-')) return null;
  const id = key.split('~').find((part) => part === 'shades' || part === 'silver');
  return id === 'shades' || id === 'silver' ? EYEWEAR[id] : null;
}

const sources = {
  'black-woman-fade-plum': require('../../assets/illustrated/black-woman-fade-plum.jpg'),
  'black-woman-locs-plum': require('../../assets/illustrated/black-woman-locs-plum.jpg'),
  'black-woman-fade-ivory': require('../../assets/illustrated/black-woman-fade-ivory.jpg'),
  'black-woman-locs-ivory': require('../../assets/illustrated/black-woman-locs-ivory.jpg'),
  'middle-eastern-fade-plum': require('../../assets/illustrated/middle-eastern-fade-plum.jpg'),
  'middle-eastern-locs-plum': require('../../assets/illustrated/middle-eastern-locs-plum.jpg'),
  'middle-eastern-fade-ivory': require('../../assets/illustrated/middle-eastern-fade-ivory.jpg'),
  'middle-eastern-locs-ivory': require('../../assets/illustrated/middle-eastern-locs-ivory.jpg'),
  'white-fade-plum': require('../../assets/illustrated/white-fade-plum.jpg'),
  'white-locs-plum': require('../../assets/illustrated/white-locs-plum.jpg'),
  'white-fade-ivory': require('../../assets/illustrated/white-fade-ivory.jpg'),
  'white-locs-ivory': require('../../assets/illustrated/white-locs-ivory.jpg'),
  'latino-man-fade-plum': require('../../assets/illustrated/latino-man-fade-plum.jpg'),
  'latino-man-locs-plum': require('../../assets/illustrated/latino-man-locs-plum.jpg'),
  'latino-man-fade-ivory': require('../../assets/illustrated/latino-man-fade-ivory.jpg'),
  'latino-man-locs-ivory': require('../../assets/illustrated/latino-man-locs-ivory.jpg'),
  'black-fade-plum-alternate': require('../../assets/illustrated/black-fade-plum-alternate.jpg'),
  'black-locs-plum-alternate': require('../../assets/illustrated/black-locs-plum-alternate.jpg'),
  'black-fade-ivory-alternate': require('../../assets/illustrated/black-fade-ivory-alternate.jpg'),
  'black-locs-ivory-alternate': require('../../assets/illustrated/black-locs-ivory-alternate.jpg'),
  'east-asian-fade-plum-alternate': require('../../assets/illustrated/east-asian-fade-plum-alternate.jpg'),
  'east-asian-locs-plum-alternate': require('../../assets/illustrated/east-asian-locs-plum-alternate.jpg'),
  'east-asian-fade-ivory-alternate': require('../../assets/illustrated/east-asian-fade-ivory-alternate.jpg'),
  'east-asian-locs-ivory-alternate': require('../../assets/illustrated/east-asian-locs-ivory-alternate.jpg'),
  'south-asian-fade-plum-alternate': require('../../assets/illustrated/south-asian-fade-plum-alternate.jpg'),
  'south-asian-locs-plum-alternate': require('../../assets/illustrated/south-asian-locs-plum-alternate.jpg'),
  'south-asian-fade-ivory-alternate': require('../../assets/illustrated/south-asian-fade-ivory-alternate.jpg'),
  'south-asian-locs-ivory-alternate': require('../../assets/illustrated/south-asian-locs-ivory-alternate.jpg'),
  'latino-fade-plum-alternate': require('../../assets/illustrated/latino-fade-plum-alternate.jpg'),
  'latino-locs-plum-alternate': require('../../assets/illustrated/latino-locs-plum-alternate.jpg'),
  'latino-fade-ivory-alternate': require('../../assets/illustrated/latino-fade-ivory-alternate.jpg'),
  'latino-locs-ivory-alternate': require('../../assets/illustrated/latino-locs-ivory-alternate.jpg'),
  'black-fade-plum': require('../../assets/illustrated/black-fade-plum.jpg'),
  'black-locs-plum': require('../../assets/illustrated/black-locs-plum.jpg'),
  'black-fade-ivory': require('../../assets/illustrated/black-fade-ivory.jpg'),
  'black-locs-ivory': require('../../assets/illustrated/black-locs-ivory.jpg'),
  'east-asian-fade-plum': require('../../assets/illustrated/east-asian-fade-plum.jpg'),
  'east-asian-locs-plum': require('../../assets/illustrated/east-asian-locs-plum.jpg'),
  'east-asian-fade-ivory': require('../../assets/illustrated/east-asian-fade-ivory.jpg'),
  'east-asian-locs-ivory': require('../../assets/illustrated/east-asian-locs-ivory.jpg'),
  'south-asian-fade-plum': require('../../assets/illustrated/south-asian-fade-plum.jpg'),
  'south-asian-locs-plum': require('../../assets/illustrated/south-asian-locs-plum.jpg'),
  'south-asian-fade-ivory': require('../../assets/illustrated/south-asian-fade-ivory.jpg'),
  'south-asian-locs-ivory': require('../../assets/illustrated/south-asian-locs-ivory.jpg'),
  'latino-fade-plum': require('../../assets/illustrated/latino-fade-plum.jpg'),
  'latino-locs-plum': require('../../assets/illustrated/latino-locs-plum.jpg'),
  'latino-fade-ivory': require('../../assets/illustrated/latino-fade-ivory.jpg'),
  'latino-locs-ivory': require('../../assets/illustrated/latino-locs-ivory.jpg'),
};

const portraits = new Map<string, StockPhoto>(Object.entries(sources).map(([name, src]) => {
  const key = 'illustrated-' + name;
  return [key, { key, src, w: 309, h: 309, tags: ['player', 'fashion'], focus: [0.5, 0.22], tint: '#1D1D31', dark: true }];
}));

export function illustratedPhotoByKey(key: string): StockPhoto | null {
  const [base, ...layers] = key.split('~');
  const photo = portraits.get(base)
    ?? portraits.get(base.replace(/^illustrated-/, 'illustrated-black-'))
    ?? portraits.get(base.replace(/-alternate$/, ''));
  if (!photo) return null;
  const wardrobe = layers.filter((layer) => layer !== STUDIO_PORTRAIT_LAYER);
  const shown = wardrobe.length === 0 ? photo : { ...photo, key: [photo.key, ...wardrobe].join('~') };
  return layers.includes(STUDIO_PORTRAIT_LAYER) ? studioPortrait(shown) : shown;
}

export function illustratedPhoto(appearance?: ArtistAppearance | null): StockPhoto | null {
  if (!appearance) return null;
  const preset: ArtistPreset = appearance.preset ?? 'black';
  const top = appearance.outfit === 'ivory' ? 'ivory' : 'plum';
  const name = 'illustrated-' + preset + '-' + appearance.hair + '-' + top;
  const tone = appearance.tone === 'alternate' ? '-alternate' : '';
  const layers = [name + tone];
  if (appearance.outfit !== 'plum' && appearance.outfit !== 'ivory') layers.push('top:' + appearance.outfit);
  if (appearance.pants && appearance.pants !== 'original') layers.push('pants:' + appearance.pants);
  if (appearance.shoes && appearance.shoes !== 'original') layers.push('shoes:' + appearance.shoes);
  if (appearance.eyewear) layers.push(appearance.eyewear);
  return illustratedPhotoByKey(layers.join('~'));
}
