import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/** One thing ML Kit sees in the photo ("Dog", "Selfie", "Screenshot"...). */
export interface SenseLabel {
  text: string;
  confidence: number;
}

/** A face box, as fractions of the photo (0..1). */
export interface SenseFace {
  x: number;
  y: number;
  w: number;
  h: number;
  smile?: number | null;
}

/** How much text sits on the photo and where (never the words themselves). */
export interface SenseText {
  chars: number;
  lines: number;
  blocks: number;
  /** Share of the picture covered by text blocks. */
  coverage: number;
  /** Share of the text in the top third / bottom third (meme captions). */
  top: number;
  bottom: number;
}

export interface SenseResult {
  ok: boolean;
  w?: number;
  h?: number;
  /** Null when that model wasn't ready on the phone yet. */
  labels?: SenseLabel[] | null;
  faces?: SenseFace[] | null;
  text?: SenseText | null;
}

export interface CameraInfo {
  ok: boolean;
  camera?: boolean;
  front?: boolean;
}

interface PhotoSenseNative {
  prepare(): Promise<boolean>;
  analyze(uri: string): Promise<SenseResult>;
  camera(uri: string): Promise<CameraInfo>;
}

/**
 * READING A PHOTO ON THE PHONE.
 *
 * On-device only (Android, ML Kit via Play services) and only in a build that
 * includes this module. Missing anywhere else — iOS, web, Expo Go, an older
 * build, the test runner — and the game reads the caption and the file's
 * details instead (systems/social/sense/classify).
 *
 * Nothing outside this file touches the native object, and every function
 * below answers safely when it is absent: no throw, no rejected promise. A
 * null result means "we could not read it", which every caller already
 * handles, so an iOS build simply never gets a vision read.
 *
 * Nothing this module returns ever leaves the device — see
 * docs/ship-readiness/data-flow-audit.md §2 and
 * systems/social/__tests__/photoPrivacy.test.ts.
 */

const native: PhotoSenseNative | null =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<PhotoSenseNative>('PhotoSense') ?? null
    : null;

/** Can this build read photos with the phone's vision models? */
export function photoSenseAvailable(): boolean {
  return !!native;
}

/** Ask Play services for the models. False when there is nothing to ask. */
export async function preparePhotoSense(): Promise<boolean> {
  if (!native) return false;
  try {
    return (await native.prepare()) === true;
  } catch {
    return false;
  }
}

/** What the photo shows, or null when it could not be read. */
export async function analyzePhoto(uri: string): Promise<SenseResult | null> {
  if (!native) return null;
  try {
    const result = await native.analyze(uri);
    return result?.ok ? result : null;
  } catch {
    return null;
  }
}

/** Whether the file came from a camera, and which one. Null when unknown. */
export async function readCameraInfo(uri: string): Promise<CameraInfo | null> {
  if (!native) return null;
  try {
    const info = await native.camera(uri);
    return info?.ok ? info : null;
  } catch {
    return null;
  }
}
