import type { PlayerStats } from '../../types/player';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { useVibeStore } from '../../store/vibeStore';
import { dominantTags, monthlyDrift, vibeLine, type VibeTag } from './vibeEngine';

/**
 * Close the month's vibe: work out who the artist has been behaving like,
 * drift their stats a little in that direction, and say it once.
 *
 * The drift is silent — no chips, no sound, nothing to react to. The only
 * thing the player sees is one line in the recap, and that line is what makes
 * the whole system read as designed instead of as the game being moody.
 */
export function runVibeMonth(): VibeTag[] {
  const vibe = useVibeStore.getState();
  const counts = vibe.month;
  const tags = dominantTags(counts);
  const drift = monthlyDrift(counts);

  if (drift.length > 0) {
    const player = usePlayerStore.getState();
    player.updateStats(
      drift.map((d) => ({ stat: d.stat as keyof PlayerStats, delta: d.delta }))
    );
  }

  const line = vibeLine(tags);
  if (line) useGameStore.getState().addWeekSummaryNotes([line], 'personal');

  vibe.closeMonth(tags);
  vibe.save();
  return tags;
}
