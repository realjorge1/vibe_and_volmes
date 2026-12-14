import type { StockPhoto } from '../../data/photos/photoPack';
import type { Gender } from './people';
import { hashOf } from './photoIndex';

const sources = [
  require('../../assets/studio-portraits/industry-01.jpg'),
  require('../../assets/studio-portraits/industry-02.jpg'),
  require('../../assets/studio-portraits/industry-03.jpg'),
  require('../../assets/studio-portraits/industry-04.jpg'),
  require('../../assets/studio-portraits/industry-05.jpg'),
  require('../../assets/studio-portraits/industry-06.jpg'),
  require('../../assets/studio-portraits/industry-07.jpg'),
  require('../../assets/studio-portraits/industry-08.jpg'),
  require('../../assets/studio-portraits/industry-09.jpg'),
  require('../../assets/studio-portraits/industry-10.jpg'),
  require('../../assets/studio-portraits/industry-11.jpg'),
  require('../../assets/studio-portraits/industry-12.jpg'),
  require('../../assets/studio-portraits/industry-13.jpg'),
  require('../../assets/studio-portraits/industry-14.jpg'),
  require('../../assets/studio-portraits/industry-15.jpg'),
  require('../../assets/studio-portraits/industry-16.jpg'),
];

const portraits: StockPhoto[] = sources.map((src, i) => ({
  key: 'illustrated-industry-' + (i + 1),
  src, w: 309, h: 309, tags: ['press', 'player'], focus: [0.5, 0.42], tint: '#282340', dark: true,
}));

/** Use the same identity seed on the phone, in scenes and in relationships. */
export function industryPortrait(id: string, gender?: Gender): StockPhoto {
  const hash = hashOf(id);
  if (gender === 'woman') return portraits[hash % 8];
  if (gender === 'man') return portraits[8 + hash % 7];
  return portraits[hash % portraits.length];
}
