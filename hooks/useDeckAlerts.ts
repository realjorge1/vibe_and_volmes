import { useRouter } from 'expo-router';
import { COLORS } from '../constants/theme';
import { useGameStore } from '../store/gameStore';
import { useLabelStore } from '../store/labelStore';
import { usePressStore } from '../store/pressStore';
import { useIdentityStore } from '../store/identityStore';
import { useCalendarStore } from '../store/calendarStore';
import { useLegalStore } from '../store/legalStore';
import { useTourStore } from '../store/tourStore';
import { useShowStore } from '../store/showStore';
import { useCrossoverStore } from '../store/crossoverStore';
import { ASK_FROM_WEEK, PERSONALITY_PENDING_TAG } from '../systems/identity/personality';
import { showsTonight } from '../systems/show/showActions';
import { awardNightTonight } from '../systems/calendar/calendarTick';
import { slotLabel } from '../systems/calendar/festivalEngine';
import { formatMoney } from '../utils/formatters';

/** One thing waiting on the artist outside this month's inbox. */
export interface DeckAlert {
  id: string;
  icon: string;
  tone: string;
  /** Short enough for a chip: what it is. */
  title: string;
  /** One line of why. */
  sub: string;
  onPress: () => void;
}

/**
 * Everything that wants the player outside the month's decisions: a show
 * tonight, award night, a festival offer, chart day, a Wrapped, offers on
 * the table, an unanswered controversy. Being locked up or on the run is
 * said by the artist's condition on the Deck; the chip here is just the
 * way to the Life tab, where it's dealt with.
 */
export function useDeckAlerts(): DeckAlert[] {
  const router = useRouter();
  const week = useGameStore((s) => s.week);
  const offers = useLabelStore((s) => s.offers);
  const contract = useLabelStore((s) => s.contract);
  const pendingInterview = usePressStore((s) => s.pendingInterview);
  const controversies = usePressStore((s) => s.controversies);
  const dreamOffer = useIdentityStore((s) => s.dreamOffer);
  const chartDay = useCalendarStore((s) => s.chartDay);
  const wrapped = useCalendarStore((s) => s.wrapped);
  const festival = useCalendarStore((s) => s.festival);
  const awards = useCalendarStore((s) => s.awards);
  const legalCase = useLegalStore((s) => s.activeCase);
  const crossoverOffers = useCrossoverStore((s) => s.offers);
  const personalityPending = useGameStore((s) => s.playerTags.includes(PERSONALITY_PENDING_TAG));
  // Re-render when a show becomes (or stops being) tonight's.
  useTourStore((s) => s.activeTour);
  useShowStore((s) => s.gig);

  const alerts: DeckAlert[] = [];
  const toBusiness = () =>
    router.push({ pathname: '/(game)/empire', params: { section: 'business', at: String(Date.now()) } });

  if (legalCase?.stage === 'jailed' || legalCase?.stage === 'fugitive') {
    alerts.push({
      id: 'legal',
      icon: legalCase.stage === 'jailed' ? 'lock-closed' : 'walk',
      tone: COLORS.negative,
      title: legalCase.stage === 'jailed' ? 'Inside' : 'On the run',
      sub: 'Life is where you deal with it.',
      onPress: () => router.push('/(game)/life'),
    });
  }
  for (const show of showsTonight()) {
    alerts.push({
      id: `show-${show.key}`,
      icon: 'mic',
      tone: COLORS.accent,
      title: `Tonight: ${show.name}`,
      sub: `${show.city} · ${show.crowd.toLocaleString('en-US')} people · build your set`,
      onPress: () => router.push({ pathname: '/show-modal', params: { key: show.key } }),
    });
  }
  const nominated = !!awards && awards.nominations.some((n) => n.nominees.some((x) => x.isPlayer));
  if (awards && !awards.resolved && awardNightTonight()) {
    const mine = awards.nominations.filter((n) => n.nominees.some((x) => x.isPlayer)).length;
    alerts.push({
      id: 'awards-night',
      icon: 'trophy',
      tone: COLORS.gold,
      title: `${awards.show} tonight`,
      sub: `${mine} nomination${mine === 1 ? '' : 's'}. Get dressed.`,
      onPress: () => router.push('/awards-modal'),
    });
  } else if (awards && !awards.resolved && awards.campaign === 0 && nominated) {
    alerts.push({
      id: 'awards-campaign',
      icon: 'ribbon',
      tone: COLORS.gold,
      title: 'Nominated',
      sub: `Run a campaign before ${awards.show}.`,
      onPress: () => router.push('/awards-modal'),
    });
  }
  if (festival && festival.slot && festival.accepted === null) {
    alerts.push({
      id: 'lineup',
      icon: 'sunny',
      tone: '#FF8A3D',
      title: `${festival.name} wants you`,
      sub: `${slotLabel(festival.slot)} · ${formatMoney(festival.fee)} · answer before the weekend`,
      onPress: () => router.push('/lineup-modal'),
    });
  }
  if (chartDay && !chartDay.seen) {
    alerts.push({
      id: 'chart-day',
      icon: 'stats-chart',
      tone: COLORS.primary,
      title: 'Chart day',
      sub: chartDay.beat === 'fall' ? 'Not every month goes up.' : 'Your songs moved.',
      onPress: () => router.push('/chart-modal'),
    });
  }
  if (wrapped && !wrapped.seen) {
    alerts.push({
      id: 'wrapped',
      icon: 'gift',
      tone: COLORS.secondary,
      title: `Year ${wrapped.year} Wrapped`,
      sub: 'Your year in music is ready.',
      onPress: () => router.push('/wrapped-modal'),
    });
  }
  if (personalityPending && week >= ASK_FROM_WEEK) {
    alerts.push({
      id: 'personality',
      icon: 'sparkles',
      tone: '#A08BFF',
      title: 'Who are you?',
      sub: 'Pick two traits, or people will decide for you.',
      onPress: () => router.push('/you-modal'),
    });
  }
  if (dreamOffer) {
    alerts.push({
      id: 'dream',
      icon: 'star',
      tone: COLORS.gold,
      title: 'Choose your dream',
      sub: 'One big thing for this stretch of your life.',
      onPress: () => router.push('/you-modal'),
    });
  }
  if (pendingInterview) {
    alerts.push({
      id: 'interview',
      icon: 'mic',
      tone: COLORS.warning,
      title: 'Interview booked',
      sub: `${pendingInterview.outletName}. Every answer is a risk.`,
      onPress: () => router.push('/interview-modal'),
    });
  }
  if (crossoverOffers.length > 0) {
    const halftime = crossoverOffers.some((o) => o.kind === 'halftime');
    alerts.push({
      id: 'crossover',
      icon: halftime ? 'american-football' : 'pricetag',
      tone: COLORS.gold,
      title: halftime ? 'Halftime show' : `${crossoverOffers.length} offer${crossoverOffers.length > 1 ? 's' : ''} outside music`,
      sub: halftime ? 'Answer this month. Empire · Business.' : 'Brands and roles. Empire · Business.',
      onPress: toBusiness,
    });
  }
  if (!contract && offers.length > 0) {
    alerts.push({
      id: 'offers',
      icon: 'document-text',
      tone: COLORS.primary,
      title: `${offers.length} label offer${offers.length > 1 ? 's' : ''}`,
      sub: 'Review the terms in Empire · Business.',
      onPress: toBusiness,
    });
  }
  const live = controversies.filter((c) => !c.resolved && !c.strategyApplied).length;
  if (live > 0) {
    alerts.push({
      id: 'controversy',
      icon: 'warning',
      tone: COLORS.negative,
      title: `${live} controvers${live > 1 ? 'ies' : 'y'}`,
      sub: 'The internet is waiting on a response.',
      onPress: toBusiness,
    });
  }
  return alerts;
}
