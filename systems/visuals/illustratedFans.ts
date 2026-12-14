import type { StockPhoto } from '../../data/photos/photoPack';
import type { Gender } from './people';

const sources = [
  require('../../assets/illustrated/fan-01.jpg'),
  require('../../assets/illustrated/fan-02.jpg'),
  require('../../assets/illustrated/fan-03.jpg'),
  require('../../assets/illustrated/fan-04.jpg'),
  require('../../assets/illustrated/fan-05.jpg'),
  require('../../assets/illustrated/fan-06.jpg'),
  require('../../assets/illustrated/fan-07.jpg'),
  require('../../assets/illustrated/fan-08.jpg'),
  require('../../assets/illustrated/fan-09.jpg'),
  require('../../assets/illustrated/fan-10.jpg'),
  require('../../assets/illustrated/fan-11.jpg'),
  require('../../assets/illustrated/fan-12.jpg'),
  require('../../assets/illustrated/fan-13.jpg'),
  require('../../assets/illustrated/fan-14.jpg'),
  require('../../assets/illustrated/fan-15.jpg'),
  require('../../assets/illustrated/fan-16.jpg'),
];

const faces: StockPhoto[] = sources.map((src, i) => ({
  key: 'illustrated-fan-' + (i + 1),
  src,
  w: 309,
  h: 309,
  tags: ['fans'],
  focus: [0.5, 0.44],
  tint: '#492E47',
  dark: true,
}));

export function illustratedFan(hash: number, gender?: Gender): StockPhoto {
  if (gender === 'woman') return faces[hash % 8];
  if (gender === 'man') return faces[8 + hash % 8];
  return faces[hash % faces.length];
}
