import type { FlashEvent } from '../../../types/flash';
import { EVERYDAY_FLASH } from './everyday';
import { MONEY_FLASH } from './money';
import { MORE_FLASH } from './more';
import { OUTSIDE_FLASH } from './outside';
import { SCREEN_FLASH } from './screen';
import { WORK_FLASH } from './work';

/**
 * Every small thing that can happen to an artist in a month, in one list.
 * Add to the themed files, not here.
 */
export const ALL_FLASH: FlashEvent[] = [
  ...EVERYDAY_FLASH,
  ...MONEY_FLASH,
  ...MORE_FLASH,
  ...OUTSIDE_FLASH,
  ...SCREEN_FLASH,
  ...WORK_FLASH,
];

export { EVERYDAY_FLASH, MONEY_FLASH, MORE_FLASH, OUTSIDE_FLASH, SCREEN_FLASH, WORK_FLASH };
