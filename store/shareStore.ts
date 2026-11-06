import { create } from 'zustand';
import type { ShareCardData } from '../systems/share/shareCards';

/**
 * The share card on screen, if any. Any screen opens one; the share host at
 * the root (components/share/ShareHost) shows it over everything. Not saved:
 * a card is a moment, not state.
 */
interface ShareState {
  card: ShareCardData | null;
  open: (card: ShareCardData) => void;
  close: () => void;
}

export const useShareStore = create<ShareState>((set) => ({
  card: null,
  open: (card) => set({ card }),
  close: () => set({ card: null }),
}));

/** Show a card with its Share button. */
export function openShareCard(card: ShareCardData | null): void {
  if (card) useShareStore.getState().open(card);
}
