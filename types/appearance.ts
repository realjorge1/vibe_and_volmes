export type ArtistPreset = 'black' | 'east-asian' | 'south-asian' | 'latino' | 'black-woman' | 'middle-eastern' | 'white' | 'latino-man';
export type ArtistEyewear = 'shades' | 'silver';
export type ArtistOutfit =
  | 'plum' | 'ivory' | 'crystal' | 'long-coat' | 'sleeveless'
  | 'hoodie' | 'varsity' | 'tux' | 'moto' | 'puffer' | 'poncho' | 'trench' | 'jersey';
export type ArtistPants =
  | 'original' | 'tailored' | 'track' | 'cargo' | 'flare' | 'shorts' | 'kilt' | 'wide' | 'joggers';
export type ArtistShoes =
  | 'original' | 'high-tops' | 'boots' | 'loafers' | 'heels' | 'runners' | 'platforms' | 'cowboy';

export interface ArtistAppearance {
  preset?: ArtistPreset;
  tone?: 'original' | 'alternate';
  eyewear?: ArtistEyewear | null;
  hair: 'fade' | 'locs';
  outfit: ArtistOutfit;
  pants?: ArtistPants;
  shoes?: ArtistShoes;
}
