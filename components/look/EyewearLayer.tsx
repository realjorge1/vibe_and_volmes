import { Image } from 'expo-image';
import { illustratedEyewear } from '../../systems/look/illustrated';
import { isStudioPortrait } from '../../systems/look/studioPortrait';

interface Props {
  photoKey: string;
  width: number;
  height: number;
  left?: number;
  top?: number;
}

/** Fit the accessory in the coordinate space of the full artist sprite. */
export function EyewearLayer({ photoKey, width, height, left = 0, top = 0 }: Props) {
  const source = illustratedEyewear(photoKey);
  if (source === null || width <= 0 || height <= 0) return null;
  const studio = isStudioPortrait(photoKey);
  const frameWidth = width * (studio ? 0.46 : 0.142);
  const frameHeight = frameWidth * 0.2;
  return (
    <Image source={source} contentFit="contain" accessible={false} style={{
      position: 'absolute',
      width: frameWidth,
      height: frameHeight,
      left: left + (width - frameWidth) / 2,
      top: top + height * (studio ? 0.36 : 0.128) - frameHeight / 2,
    }} />
  );
}
