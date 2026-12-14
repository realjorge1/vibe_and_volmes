import { useRouter } from 'expo-router';
import type { PhotoTag } from '../data/photos/photoPack';
import { COLORS } from '../constants/theme';
import { WEEKS_PER_YEAR } from '../constants/gameConfig';
import { useGameStore } from '../store/gameStore';
import { useCalendarStore } from '../store/calendarStore';
import { useTourStore } from '../store/tourStore';
import { useShowStore } from '../store/showStore';
import { usePressStore } from '../store/pressStore';
import { CALENDAR, careerYear, weeksUntil, yearWeek } from '../systems/calendar/calendar';
import { festivalName, slotLabel } from '../systems/calendar/festivalEngine';
import { AWARD_SHOW } from '../systems/calendar/awardsEngine';
import { showsTonight } from '../systems/show/showActions';
import { formatMoney, monthOfYear, shortDate } from '../utils/formatters';

/** Something on the calendar: a show, a festival, award night, the holidays. */
export interface Upcoming {
  id: string;
  title: string;
  /** Where, or what it means for the artist. */
  sub: string;
  /** Months from now; 0 = this month (tonight, for a show). */
  inWeeks: number;
  /** The absolute game week it falls on. */
  week: number;
  /** Happening right now, and the artist can go. */
  live: boolean;
  icon: string;
  color: string;
  /** What its photo shows. */
  art: readonly PhotoTag[];
  /** The button on it, when it wants the artist ("Build your set"). */
  action?: string;
  /** Where tapping it goes; nothing more to open when absent. */
  onPress?: () => void;
}

/** "Tonight", "Next month", "In 3 months · Jun Y2". */
export function whenLabel(inWeeks: number, week: number, live = false): string {
  if (inWeeks <= 0) return live ? 'Tonight' : 'This month';
  if (inWeeks === 1) return `Next month · ${shortDate(week)}`;
  return `In ${inWeeks} months · ${shortDate(week)}`;
}

/** "March" or "March – May": a short date line for a banner. */
export function monthSpan(week: number, nights = 0): string {
  const a = monthOfYear(yearWeek(week));
  if (nights <= 0) return `${a}, Year ${careerYear(week)}`;
  return `${a} – ${monthOfYear(yearWeek(week + nights))}, Year ${careerYear(week)}`;
}

/**
 * Everything coming up for the artist, soonest first: tonight's shows, the
 * tour's next stops, a booked gig, the festival weekend, award nominations
 * and award night, the holidays, and the turn of the year (Wrapped).
 */
export function useUpcoming(): Upcoming[] {
  const router = useRouter();
  const week = useGameStore((s) => s.week);
  const festival = useCalendarStore((s) => s.festival);
  const awards = useCalendarStore((s) => s.awards);
  const chartDay = useCalendarStore((s) => s.chartDay);
  const tour = useTourStore((s) => s.activeTour);
  const gig = useShowStore((s) => s.gig);
  const interview = usePressStore((s) => s.pendingInterview);

  const out: Upcoming[] = [];
  const at = (w: number) => week + w;
  const year = careerYear(week);

  for (const show of showsTonight()) {
    out.push({
      id: `show-${show.key}`,
      title: show.name,
      sub: `${show.city} · ${show.crowd.toLocaleString('en-US')} people`,
      inWeeks: 0,
      week,
      live: true,
      icon: show.kind === 'festival' ? 'mci:party-popper' : 'mic',
      color: show.kind === 'festival' ? '#FF8A3D' : COLORS.primary,
      art: show.kind === 'festival' ? ['festival', 'crowd', 'stage'] : ['stage', 'crowd', 'venue'],
      action: 'Build your set',
      onPress: () => router.push({ pathname: '/show-modal', params: { key: show.key } }),
    });
  }

  if (interview) {
    out.push({
      id: 'interview',
      title: `Interview: ${interview.outletName}`,
      sub: 'Every answer is a risk.',
      inWeeks: 0,
      week,
      live: true,
      icon: 'mic',
      color: COLORS.warning,
      art: ['press', 'mic', 'studio'],
      action: 'Do the interview',
      onPress: () => router.push('/interview-modal'),
    });
  }

  if (chartDay && !chartDay.seen) {
    out.push({
      id: 'chart-day',
      title: 'Chart day',
      sub: chartDay.beat === 'fall' ? 'Not every month goes up.' : 'Your songs moved. See where they landed.',
      inWeeks: 0,
      week,
      live: true,
      icon: 'stats-chart',
      color: COLORS.accent,
      art: ['screen', 'music', 'studio'],
      action: 'See the chart',
      onPress: () => router.push('/chart-modal'),
    });
  }

  if (tour && tour.status === 'active') {
    tour.stops
      .filter((s) => !s.played && s.week > week)
      .slice(0, 3)
      .forEach((s, i) => {
        out.push({
          id: `tour-${tour.id}-${i}`,
          title: `${tour.name}: ${s.city}`,
          sub: `${s.capacity.toLocaleString('en-US')} capacity`,
          inWeeks: s.week - week,
          week: s.week,
          live: false,
          icon: 'mci:ticket',
          color: COLORS.accent,
          art: ['tourbus', 'venue', 'crowd'],
          onPress: () => router.push('/business'),
        });
      });
  }

  if (gig && !gig.played && gig.week > week) {
    out.push({
      id: `gig-${gig.week}`,
      title: `${gig.venue}`,
      sub: `${gig.city} · ${formatMoney(gig.payout)}`,
      inWeeks: gig.week - week,
      week: gig.week,
      live: false,
      icon: 'mic',
      color: COLORS.primary,
      art: ['venue', 'nightlife', 'stage'],
    });
  }

  // The festival weekend: booked, offered, or just the date.
  const toFest = weeksUntil(week, CALENDAR.festival);
  const festWeek = at(toFest);
  const fest = festival && festival.year === careerYear(festWeek) ? festival : null;
  const festLive = toFest === 0 && !!fest?.slot && fest.accepted === true && !fest.played;
  if (!(toFest === 0 && festLive)) {
    const offered = fest?.slot && fest.accepted === null;
    out.push({
      id: `festival-${careerYear(festWeek)}`,
      title: fest?.name ?? festivalName(careerYear(festWeek)),
      sub: fest?.slot
        ? fest.accepted === true
          ? `You’re on the poster · ${slotLabel(fest.slot)}`
          : offered
            ? `${slotLabel(fest.slot)} offer · ${formatMoney(fest.fee)}`
            : 'You passed on it this year'
        : weeksUntil(week, CALENDAR.lineup) < toFest
          ? `Festival weekend · the lineup drops ${monthOfYear(CALENDAR.lineup)}`
          : 'Festival weekend · you’re not on the poster',
      inWeeks: toFest,
      week: festWeek,
      live: false,
      icon: 'mci:party-popper',
      color: '#FF8A3D',
      art: ['festival', 'crowd', 'stage'],
      action: offered ? 'Answer the offer' : undefined,
      onPress: offered ? () => router.push('/lineup-modal') : undefined,
    });
  }

  // Award season: nominations, then the night.
  const toNoms = weeksUntil(week, CALENDAR.nominations);
  const toNight = weeksUntil(week, CALENDAR.awards);
  const mine = awards && awards.year === year ? awards.nominations.filter((n) => n.nominees.some((x) => x.isPlayer)).length : 0;
  if (toNoms < toNight && toNoms > 0) {
    out.push({
      id: `noms-${careerYear(at(toNoms))}`,
      title: `${AWARD_SHOW} nominations`,
      sub: 'Who gets a seat on award night',
      inWeeks: toNoms,
      week: at(toNoms),
      live: false,
      icon: 'ribbon',
      color: COLORS.gold,
      art: ['press', 'paparazzi', 'stage'],
      onPress: () => router.push('/awards-modal'),
    });
  }
  if (!(toNight === 0 && awards?.resolved)) {
    out.push({
      id: `awards-${careerYear(at(toNight))}`,
      title: awards && awards.year === careerYear(at(toNight)) ? awards.show : AWARD_SHOW,
      sub: mine > 0 ? `${mine} nomination${mine === 1 ? '' : 's'} · award night` : 'Award night',
      inWeeks: toNight,
      week: at(toNight),
      live: toNight === 0 && mine > 0,
      icon: 'star',
      color: COLORS.gold,
      art: ['paparazzi', 'fashion', 'stage'],
      action: toNight === 0 && mine > 0 ? 'Get dressed' : mine > 0 ? 'Run a campaign' : undefined,
      onPress: () => router.push('/awards-modal'),
    });
  }

  const toHoliday = weeksUntil(week, CALENDAR.holidayStart);
  if (toHoliday > 0) {
    out.push({
      id: `holiday-${careerYear(at(toHoliday))}`,
      title: 'Holiday season',
      sub: 'Holiday songs come back every year',
      inWeeks: toHoliday,
      week: at(toHoliday),
      live: false,
      icon: 'gift',
      color: COLORS.secondary,
      art: ['night', 'city', 'lifestyle'],
    });
  }

  const toNewYear = weeksUntil(week, 1) || WEEKS_PER_YEAR;
  out.push({
    id: `wrapped-${year + 1}`,
    title: `Year ${year} Wrapped`,
    sub: 'Your year in music, when the year turns',
    inWeeks: toNewYear,
    week: at(toNewYear),
    live: false,
    icon: 'sparkles',
    color: COLORS.primaryLight,
    art: ['party', 'night', 'crowd'],
  });

  return out.sort((a, b) => a.inWeeks - b.inWeeks || Number(b.live) - Number(a.live));
}
