import type { FaceBox } from '../../data/photos/artistPack';
import type { StockPhoto } from '../../data/photos/photoPack';

export const STUDIO_FACE: FaceBox = [0.5, 0.48, 0.57];
export const STUDIO_PORTRAIT_LAYER = 'studio';

const sources: Record<string, number> = {
  'black-fade': require('../../assets/studio-portraits/black-fade.jpg'),
  'black-fade-alternate': require('../../assets/studio-portraits/black-fade-alternate.jpg'),
  'black-locs': require('../../assets/studio-portraits/black-locs.jpg'),
  'black-locs-alternate': require('../../assets/studio-portraits/black-locs-alternate.jpg'),
  'east-asian-fade': require('../../assets/studio-portraits/east-asian-fade.jpg'),
  'east-asian-fade-alternate': require('../../assets/studio-portraits/east-asian-fade-alternate.jpg'),
  'east-asian-locs': require('../../assets/studio-portraits/east-asian-locs.jpg'),
  'east-asian-locs-alternate': require('../../assets/studio-portraits/east-asian-locs-alternate.jpg'),
  'south-asian-fade': require('../../assets/studio-portraits/south-asian-fade.jpg'),
  'south-asian-fade-alternate': require('../../assets/studio-portraits/south-asian-fade-alternate.jpg'),
  'south-asian-locs': require('../../assets/studio-portraits/south-asian-locs.jpg'),
  'south-asian-locs-alternate': require('../../assets/studio-portraits/south-asian-locs-alternate.jpg'),
  'latino-fade': require('../../assets/studio-portraits/latino-fade.jpg'),
  'latino-fade-alternate': require('../../assets/studio-portraits/latino-fade-alternate.jpg'),
  'latino-locs': require('../../assets/studio-portraits/latino-locs.jpg'),
  'latino-locs-alternate': require('../../assets/studio-portraits/latino-locs-alternate.jpg'),
  'black-woman-fade': require('../../assets/studio-portraits/black-woman-fade.jpg'),
  'black-woman-locs': require('../../assets/studio-portraits/black-woman-locs.jpg'),
  'middle-eastern-fade': require('../../assets/studio-portraits/middle-eastern-fade.jpg'),
  'middle-eastern-locs': require('../../assets/studio-portraits/middle-eastern-locs.jpg'),
  'white-fade': require('../../assets/studio-portraits/white-fade.jpg'),
  'white-locs': require('../../assets/studio-portraits/white-locs.jpg'),
  'latino-man-fade': require('../../assets/studio-portraits/latino-man-fade.jpg'),
  'latino-man-locs': require('../../assets/studio-portraits/latino-man-locs.jpg'),
};

export function isStudioPortrait(key: string): boolean {
  return key.endsWith('~' + STUDIO_PORTRAIT_LAYER);
}

/** Turn a fitted wardrobe sprite into its corresponding head-and-shoulders press portrait. */
export function studioPortrait(photo: StockPhoto): StockPhoto {
  if (isStudioPortrait(photo.key)) return photo;
  const [base] = photo.key.split('~');
  const match = /^illustrated-(.+)-(fade|locs)-(?:plum|ivory)(-alternate)?$/.exec(base);
  if (!match) return photo;
  const sourceKey = match[1] + '-' + match[2];
  const src = sources[sourceKey + (match[3] ?? '')] ?? sources[sourceKey];
  if (src === undefined) return photo;
  const eyewear = photo.key.split('~').find((layer) => layer === 'shades' || layer === 'silver');
  const key = [base, eyewear, STUDIO_PORTRAIT_LAYER].filter(Boolean).join('~');
  return { ...photo, src, key, focus: [0.5, 0.48], tags: ['player', 'press'] };
}
