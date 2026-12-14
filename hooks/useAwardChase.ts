import { useMemo } from 'react';
import type { AwardCategoryId } from '../types/calendar';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useMusicStore } from '../store/musicStore';
import { useShowStore } from '../store/showStore';
import { useCalendarStore } from '../store/calendarStore';
import { useWorldStore } from '../store/worldStore';
import { awardContext, npcCandidates } from '../systems/calendar/calendarTick';
import { AWARD_SHOW, CATEGORY_ORDER } from '../systems/calendar/awardsEngine';
import { CALENDAR, careerYear, weeksUntil } from '../systems/calendar/calendar';
import { chaseFor, closestChase, type AwardChase } from '../systems/goals/awardChase';

export interface AwardGoal {
  chase: AwardChase;
  /** Every category, for the picker. */
  all: AwardChase[];
  /** True when the artist chose this goal; false when the game picked it. */
  chosen: boolean;
  show: string;
  /** "Nominations in 3 months", "Award night next month". */
  when: string;
}

const inMonths = (n: number, what: string) =>
  n === 0 ? `${what} this month` : n === 1 ? `${what} next month` : `${what} in ${n} months`;

/**
 * The award the artist is chasing, read live from the same builders
 * nomination day uses (`calendarTick.awardContext` / `npcCandidates`).
 * Subscribes to everything those builders read, so the card updates the
 * moment a release, a show or a chart week changes the race.
 */
export function useAwardGoal(): AwardGoal | null {
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const discography = useMusicStore((s) => s.discography);
  const shows = useShowStore((s) => s.history);
  const awards = useCalendarStore((s) => s.awards);
  const awardHistory = useCalendarStore((s) => s.awardHistory);
  const goal = useCalendarStore((s) => s.goalCategory);
  const world = useWorldStore((s) => s.world);

  return useMemo(() => {
    if (!player) return null;
    const ctx = awardContext();
    if (!ctx) return null;
    const npcs = npcCandidates();
    // Only this year's nominations settle this year's race.
    const thisYear = awards && awards.year === careerYear(week) ? awards : null;
    const all = CATEGORY_ORDER.map((id) => chaseFor(id, ctx, npcs, player.genre, thisYear));
    const chosen = goal !== null;
    const chase = goal ? all.find((c) => c.category === goal)! : closestChase(ctx, npcs, player.genre, thisYear);

    const out = thisYear && !thisYear.resolved;
    const when = out
      ? inMonths(weeksUntil(week, CALENDAR.awards), 'Award night')
      : inMonths(weeksUntil(week, CALENDAR.nominations), 'Nominations');
    return { chase, all, chosen, show: AWARD_SHOW, when };
    // The builders read the stores directly; these are what they read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, week, discography, shows, awards, awardHistory, goal, world]);
}

/** Set (or clear, with null) the award the artist is chasing. */
export function setAwardGoal(category: AwardCategoryId | null): void {
  useCalendarStore.getState().setGoalCategory(category);
  useCalendarStore.getState().save();
}
