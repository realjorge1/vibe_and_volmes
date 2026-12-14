import { Image } from 'expo-image';
import { wardrobeLayers } from '../../systems/look/wardrobe';
import { EyewearLayer } from './EyewearLayer';

interface Props {
  photoKey: string;
  width: number;
  height: number;
  left?: number;
  top?: number;
  blur?: number;
}

/** Paint each garment in the same image coordinates as the underlying portrait. */
export function AppearanceLayers({ photoKey, width, height, left = 0, top = 0, blur }: Props) {
  if (width <= 0 || height <= 0) return null;
  return (
    <>
      {wardrobeLayers(photoKey).map((source) => (
        <Image key={source} source={source} style={{ position: 'absolute', width, height, left, top }}
          contentFit="fill" cachePolicy="memory-disk" blurRadius={blur} accessible={false} />
      ))}
      <EyewearLayer photoKey={photoKey} width={width} height={height} left={left} top={top} />
    </>
  );
}
