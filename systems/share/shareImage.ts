import type { ComponentRef, RefObject } from 'react';
import { Share, type View } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { ImageFormat, makeImageFromView } from '@shopify/react-native-skia';
import { GAME_NAME, type ShareCardData } from './shareCards';

/**
 * Turns a drawn share card into a PNG and hands it to the Android share
 * sheet. The capture is Skia's view snapshot (already in the app's native
 * build), so no extra native module. If anything fails the card goes out as
 * text instead, so sharing never dead-ends.
 */

const DIR = 'share_cards';

export type ShareOutcome = 'image' | 'text' | 'failed';

/**
 * The thing a `ref` on a <View> actually holds. Since RN 0.88 that is a host
 * element, not a `React.Component`, so it has to be named this way (plain
 * `View` is now the component function) — and Skia's snapshot signature still
 * asks for the old class-component shape, hence the cast at the call.
 */
export type ViewHandle = ComponentRef<typeof View>;

export async function shareCardImage(ref: RefObject<ViewHandle | null>, card: ShareCardData): Promise<ShareOutcome> {
  try {
    // Skia's makeImageFromView is typed against the legacy class-component ref.
    // It only ever reads the native handle, which is what this ref carries.
    const image = await makeImageFromView(ref as unknown as RefObject<never>);
    if (image && (await Sharing.isAvailableAsync())) {
      const bytes = image.encodeToBytes(ImageFormat.PNG, 100);
      const dir = new Directory(Paths.cache, DIR);
      if (!dir.exists) dir.create({ intermediates: true });
      const f = new File(dir, `${card.fileName}.png`);
      if (f.exists) f.delete();
      f.create();
      f.write(bytes);
      await Sharing.shareAsync(f.uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: `${card.artist} · ${GAME_NAME}` });
      return 'image';
    }
  } catch {
    // Fall through to text.
  }
  try {
    await Share.share({ message: card.text });
    return 'text';
  } catch {
    return 'failed';
  }
}
