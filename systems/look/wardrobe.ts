import type { ArtistOutfit, ArtistPants, ArtistShoes } from '../../types/appearance';

type ClothingOption<T> = { id: T; label: string };

export const TOPS: readonly ClothingOption<ArtistOutfit>[] = [
  { id: 'plum', label: 'Plum studio jacket' },
  { id: 'ivory', label: 'Ivory bomber' },
  { id: 'crystal', label: 'Crystal stage jacket' },
  { id: 'long-coat', label: 'Burgundy red-carpet coat' },
  { id: 'sleeveless', label: 'Sleeveless stage top' },
  { id: 'hoodie', label: 'Oversized hoodie' },
  { id: 'varsity', label: 'College varsity jacket' },
  { id: 'tux', label: 'Satin tuxedo' },
  { id: 'moto', label: 'Studded moto jacket' },
  { id: 'puffer', label: 'Quilted puffer' },
  { id: 'poncho', label: 'Festival poncho' },
  { id: 'trench', label: 'Belted trench coat' },
  { id: 'jersey', label: 'Arena jersey' },
];

export const BOTTOMS: readonly ClothingOption<ArtistPants>[] = [
  { id: 'original', label: 'Black trousers' },
  { id: 'tailored', label: 'Bronze tailored trousers' },
  { id: 'track', label: 'Striped track pants' },
  { id: 'cargo', label: 'Utility cargos' },
  { id: 'flare', label: 'Flared denim' },
  { id: 'shorts', label: 'Tour shorts and tights' },
  { id: 'kilt', label: 'Plaid kilt and tights' },
  { id: 'wide', label: 'Wide-leg trousers' },
  { id: 'joggers', label: 'Cuffed joggers' },
];

export const SHOES: readonly ClothingOption<ArtistShoes>[] = [
  { id: 'original', label: 'Ivory low-tops' },
  { id: 'high-tops', label: 'Crimson high-tops' },
  { id: 'boots', label: 'Black stage boots' },
  { id: 'loafers', label: 'Penny loafers' },
  { id: 'heels', label: 'Stage heels' },
  { id: 'runners', label: 'Mesh runners' },
  { id: 'platforms', label: 'Platform sneakers' },
  { id: 'cowboy', label: 'Western boots' },
];

const fitted = {
  relaxed: {
    crystal: require('../../assets/illustrated/wardrobe/relaxed-crystal.png'),
    'long-coat': require('../../assets/illustrated/wardrobe/relaxed-long-coat.png'),
    tailored: require('../../assets/illustrated/wardrobe/relaxed-tailored.png'),
    track: require('../../assets/illustrated/wardrobe/relaxed-track.png'),
    hoodie: require('../../assets/illustrated/wardrobe/relaxed-hoodie.png'),
    varsity: require('../../assets/illustrated/wardrobe/relaxed-varsity.png'),
    tux: require('../../assets/illustrated/wardrobe/relaxed-tux.png'),
    moto: require('../../assets/illustrated/wardrobe/relaxed-moto.png'),
    puffer: require('../../assets/illustrated/wardrobe/relaxed-puffer.png'),
    poncho: require('../../assets/illustrated/wardrobe/relaxed-poncho.png'),
    trench: require('../../assets/illustrated/wardrobe/relaxed-trench.png'),
    jersey: require('../../assets/illustrated/wardrobe/relaxed-jersey.png'),
    cargo: require('../../assets/illustrated/wardrobe/relaxed-cargo.png'),
    flare: require('../../assets/illustrated/wardrobe/relaxed-flare.png'),
    shorts: require('../../assets/illustrated/wardrobe/relaxed-shorts.png'),
    kilt: require('../../assets/illustrated/wardrobe/relaxed-kilt.png'),
    wide: require('../../assets/illustrated/wardrobe/relaxed-wide.png'),
    joggers: require('../../assets/illustrated/wardrobe/relaxed-joggers.png'),
  },
  pockets: {
    crystal: require('../../assets/illustrated/wardrobe/pockets-crystal.png'),
    'long-coat': require('../../assets/illustrated/wardrobe/pockets-long-coat.png'),
    tailored: require('../../assets/illustrated/wardrobe/pockets-tailored.png'),
    track: require('../../assets/illustrated/wardrobe/pockets-track.png'),
    hoodie: require('../../assets/illustrated/wardrobe/pockets-hoodie.png'),
    varsity: require('../../assets/illustrated/wardrobe/pockets-varsity.png'),
    tux: require('../../assets/illustrated/wardrobe/pockets-tux.png'),
    moto: require('../../assets/illustrated/wardrobe/pockets-moto.png'),
    puffer: require('../../assets/illustrated/wardrobe/pockets-puffer.png'),
    poncho: require('../../assets/illustrated/wardrobe/pockets-poncho.png'),
    trench: require('../../assets/illustrated/wardrobe/pockets-trench.png'),
    jersey: require('../../assets/illustrated/wardrobe/pockets-jersey.png'),
    cargo: require('../../assets/illustrated/wardrobe/pockets-cargo.png'),
    flare: require('../../assets/illustrated/wardrobe/pockets-flare.png'),
    shorts: require('../../assets/illustrated/wardrobe/pockets-shorts.png'),
    kilt: require('../../assets/illustrated/wardrobe/pockets-kilt.png'),
    wide: require('../../assets/illustrated/wardrobe/pockets-wide.png'),
    joggers: require('../../assets/illustrated/wardrobe/pockets-joggers.png'),
  },
};

const shoes = {
  'high-tops': require('../../assets/illustrated/wardrobe/high-tops.png'),
  boots: require('../../assets/illustrated/wardrobe/boots.png'),
  loafers: require('../../assets/illustrated/wardrobe/loafers.png'),
  heels: require('../../assets/illustrated/wardrobe/heels.png'),
  runners: require('../../assets/illustrated/wardrobe/runners.png'),
  platforms: require('../../assets/illustrated/wardrobe/platforms.png'),
  cowboy: require('../../assets/illustrated/wardrobe/cowboy.png'),
};

const sleeveless: Record<string, number> = {
  'black-fade-plum': require('../../assets/illustrated/wardrobe/black-fade-plum-sleeveless.png'),
  'black-fade-plum-alternate': require('../../assets/illustrated/wardrobe/black-fade-plum-alternate-sleeveless.png'),
  'black-locs-plum': require('../../assets/illustrated/wardrobe/black-locs-plum-sleeveless.png'),
  'black-locs-plum-alternate': require('../../assets/illustrated/wardrobe/black-locs-plum-alternate-sleeveless.png'),
  'east-asian-fade-plum': require('../../assets/illustrated/wardrobe/east-asian-fade-plum-sleeveless.png'),
  'east-asian-fade-plum-alternate': require('../../assets/illustrated/wardrobe/east-asian-fade-plum-alternate-sleeveless.png'),
  'east-asian-locs-plum': require('../../assets/illustrated/wardrobe/east-asian-locs-plum-sleeveless.png'),
  'east-asian-locs-plum-alternate': require('../../assets/illustrated/wardrobe/east-asian-locs-plum-alternate-sleeveless.png'),
  'south-asian-fade-plum': require('../../assets/illustrated/wardrobe/south-asian-fade-plum-sleeveless.png'),
  'south-asian-fade-plum-alternate': require('../../assets/illustrated/wardrobe/south-asian-fade-plum-alternate-sleeveless.png'),
  'south-asian-locs-plum': require('../../assets/illustrated/wardrobe/south-asian-locs-plum-sleeveless.png'),
  'south-asian-locs-plum-alternate': require('../../assets/illustrated/wardrobe/south-asian-locs-plum-alternate-sleeveless.png'),
  'latino-fade-plum': require('../../assets/illustrated/wardrobe/latino-fade-plum-sleeveless.png'),
  'latino-fade-plum-alternate': require('../../assets/illustrated/wardrobe/latino-fade-plum-alternate-sleeveless.png'),
  'latino-locs-plum': require('../../assets/illustrated/wardrobe/latino-locs-plum-sleeveless.png'),
  'latino-locs-plum-alternate': require('../../assets/illustrated/wardrobe/latino-locs-plum-alternate-sleeveless.png'),
  'black-woman-fade-plum': require('../../assets/illustrated/wardrobe/black-woman-fade-plum-sleeveless.png'),
  'black-woman-locs-plum': require('../../assets/illustrated/wardrobe/black-woman-locs-plum-sleeveless.png'),
  'middle-eastern-fade-plum': require('../../assets/illustrated/wardrobe/middle-eastern-fade-plum-sleeveless.png'),
  'middle-eastern-locs-plum': require('../../assets/illustrated/wardrobe/middle-eastern-locs-plum-sleeveless.png'),
  'white-fade-plum': require('../../assets/illustrated/wardrobe/white-fade-plum-sleeveless.png'),
  'white-locs-plum': require('../../assets/illustrated/wardrobe/white-locs-plum-sleeveless.png'),
  'latino-man-fade-plum': require('../../assets/illustrated/wardrobe/latino-man-fade-plum-sleeveless.png'),
  'latino-man-locs-plum': require('../../assets/illustrated/wardrobe/latino-man-locs-plum-sleeveless.png'),
};

export function wardrobeLayers(key: string): number[] {
  if (!key.startsWith('illustrated-') || !key.includes(':')) return [];
  const [base, ...layers] = key.slice('illustrated-'.length).split('~');
  const pose = /^(black-woman|middle-eastern|white|latino-man)-/.test(base) ? fitted.pockets : fitted.relaxed;
  const pants = layerId(layers, 'pants:');
  const top = layerId(layers, 'top:');
  const shoe = layerId(layers, 'shoes:');
  return [
    ownLayer(pose, pants),
    top === 'sleeveless' ? sleeveless[base] : ownLayer(pose, top),
    ownLayer(shoes, shoe),
  ].filter((source): source is number => source !== undefined);
}

function layerId(layers: string[], prefix: string): string {
  return layers.find((layer) => layer.startsWith(prefix))?.slice(prefix.length) ?? '';
}

function ownLayer(sources: Record<string, number>, id: string): number | undefined {
  return Object.hasOwn(sources, id) ? sources[id] : undefined;
}
