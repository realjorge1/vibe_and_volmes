import { useMemo } from 'react';
import type { Person, PersonRole } from '../types/people';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { usePeopleStore } from '../store/peopleStore';
import { useCareerStore } from '../store/careerStore';
import { useCalendarStore } from '../store/calendarStore';
import { useAudioStore } from '../store/audioStore';
import { useLegalStore } from '../store/legalStore';
import { useTalkStore } from '../store/talkStore';
import { isEstranged } from '../systems/life/peopleEngine';
import { openTalks } from '../systems/talk/talkActions';
import { hottestRival } from '../systems/drama/publish';
import { showsTonight } from '../systems/show/showActions';
import { nextMoves, type MoveSnapshot, type NextMove } from '../systems/home/nextMoves';

/** The people a month can be spent on. Staff are paid to be there. */
const CLOSE_ROLES: readonly PersonRole[] = ['parent', 'sibling', 'partner', 'friend', 'child'];

/**
 * The person who has gone longest without the artist. Ties go to whoever is
 * closer, because that is who it would hurt more.
 */
function mostOverdue(people: readonly Person[], week: number): Person | null {
  let best: Person | null = null;
  for (const p of people) {
    if (!CLOSE_ROLES.includes(p.role) || isEstranged(p)) continue;
    if (!best) {
      best = p;
      continue;
    }
    const gap = week - p.lastSeenWeek;
    const bestGap = week - best.lastSeenWeek;
    if (gap > bestGap || (gap === bestGap && p.affinity > best.affinity)) best = p;
  }
  return best;
}

/**
 * The six Home tiles, live. Subscribes to exactly the stores the tiles read,
 * so the grid re-says itself the moment any of them changes — come back from
 * a conversation with your mom and her tile already reads differently.
 */
export function useNextMoves(): { moves: NextMove[]; snapshot: MoveSnapshot | null } {
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const people = usePeopleStore((s) => s.people);
  const debt = useCareerStore((s) => s.economy.debt);
  const chart = useCalendarStore((s) => s.chart);
  const draft = useAudioStore((s) => s.draft);
  const inJail = useLegalStore((s) => s.activeCase?.stage === 'jailed');
  // A finished conversation changes which talk is open next.
  const talks = useTalkStore((s) => s.history.length);

  return useMemo(() => {
    if (!player) return { moves: [], snapshot: null };

    const person = mostOverdue(people, week);
    const rival = hottestRival();
    const rows = chart?.rows ?? [];
    const mine = rows.filter((r) => r.isPlayer).sort((a, b) => a.pos - b.pos)[0];
    const theirs = rows.find((r) => r.isRival);
    const show = showsTonight()[0];

    const snapshot: MoveSnapshot = {
      energy: player.stats.energy,
      mentalHealth: player.stats.mentalHealth,
      money: player.money,
      debt,
      overdue: person
        ? {
            personId: person.id,
            name: person.name,
            title: person.title,
            weeks: Math.max(0, week - person.lastSeenWeek),
            scriptId: openTalks(person)[0]?.id ?? null,
          }
        : null,
      rival: rival ? { name: rival.name, theirs: theirs?.pos ?? null, yours: mine?.pos ?? null } : null,
      showTonight: show ? { key: show.key, name: show.name } : null,
      songInProgress: !!draft && !!(draft.recording || draft.beatId),
      inJail,
    };
    return { moves: nextMoves(snapshot), snapshot };
    // `talks` is read only to re-run when a conversation finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, week, people, debt, chart, draft, inJail, talks]);
}
