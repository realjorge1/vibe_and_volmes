import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { usePlayerStore } from '../../store/playerStore';
import { useProgressionStore } from '../../store/progressionStore';
import { useLabelStore } from '../../store/labelStore';
import { useTourStore } from '../../store/tourStore';
import { usePressStore } from '../../store/pressStore';
import { useCrossoverStore } from '../../store/crossoverStore';
import { useCalendarStore } from '../../store/calendarStore';
import { useMusicStore } from '../../store/musicStore';
import { useRevealed } from '../../hooks/useGuide';
import { useSongActions } from '../../hooks/useSongActions';
import { getLabel } from '../../data/industry/labels';
import { stageForProgress } from '../../systems/career/careerStage';
import { studioMicPhoto } from '../../systems/visuals/activityArt';
import { Page } from '../../components/kit/Page';
import { PhotoBanner } from '../../components/kit/Bits';
import { ActionRow } from '../../components/kit/ActionRow';
import { SectionHeader } from '../../components/kit/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Text } from '../../components/ui/Typography';
import { Hint } from '../../components/ui/Hint';
import { CollabSheet, QuickDropSheet } from '../../components/career/CareerSheets';
import { GoalHero } from '../../components/career/GoalHero';
import { useAwardGoal } from '../../hooks/useAwardChase';
import { COLORS, FONTS, SPACING } from '../../constants/theme';

/**
 * Career: the music business. A hero that says what this is for, one big
 * way to start a song, the four moves that grow a career (drop a single,
 * compete, collaborate, promote), then the business (label, touring, press,
 * deals) and the legacy (stage, charts, story).
 */
export default function Career() {
  const router = useRouter();
  const fans = usePlayerStore((s) => s.player?.stats.fans ?? 0);
  const level = useProgressionStore((s) => s.level);
  const contract = useLabelStore((s) => s.contract);
  const offers = useLabelStore((s) => s.offers);
  const tour = useTourStore((s) => s.activeTour);
  const controversies = usePressStore((s) => s.controversies.filter((c) => !c.resolved).length);
  const interview = usePressStore((s) => s.pendingInterview);
  const deals = useCrossoverStore((s) => s.offers.length);
  const awards = useCalendarStore((s) => s.awards);
  const festival = useCalendarStore((s) => s.festival);
  const released = useMusicStore((s) => s.discography.length);
  const business = useRevealed('business');
  const mogul = useRevealed('mogul');
  const { createSong, resumable, inJail } = useSongActions();
  const [sheet, setSheet] = useState<'collab' | 'drop' | null>(null);
  const goal = useAwardGoal();

  const stage = stageForProgress(level, fans);
  const nominated = !!awards && !awards.resolved && awards.nominations.some((n) => n.nominees.some((x) => x.isPlayer));
  const festivalOffer = !!festival?.slot && festival.accepted === null;
  const competeSub = nominated
    ? `Nominated at ${awards!.show}`
    : festivalOffer
      ? `${festival!.name} wants you on the lineup`
      : 'Award shows and festivals · win big';

  return (
    <Page
      title="Career"
      back={false}
      inTabs
      actions={[{ icon: 'calendar', label: 'Events', onPress: () => router.push('/events') }]}
    >
      <Hint screen="empire" style={styles.hint} />

      {/* The goal the career is pointed at: an award, and exactly what it takes. */}
      {goal ? (
        <GoalHero goal={goal} />
      ) : (
        <PhotoBanner photo={studioMicPhoto()} height={176} fade="left" contentStyle={styles.heroContent}>
          <Text style={styles.heroTitle}>{'Build your\nmusic empire'}</Text>
          <Text numberOfLines={1} style={styles.heroSub}>
            {`${stage.label} · ${released} song${released === 1 ? '' : 's'} out`}
          </Text>
        </PhotoBanner>
      )}
      <Button
        label={inJail ? 'No studio inside' : resumable ? 'Finish your song' : 'Start a Project'}
        icon={inJail ? 'lock-closed' : 'play'}
        variant="brand"
        size="lg"
        disabled={inJail}
        onPress={createSong}
        style={styles.start}
      />

      <ActionRow
        icon="mci:album"
        color={COLORS.primaryLight}
        tint
        title="Release a Single"
        sub="Grow your fanbase"
        onPress={() => setSheet('drop')}
      />
      <ActionRow
        icon="trophy"
        color={COLORS.gold}
        tint
        title="Enter a Competition"
        sub={competeSub}
        badge={nominated || festivalOffer ? 1 : undefined}
        onPress={() => router.push(festivalOffer ? '/lineup-modal' : nominated ? '/awards-modal' : '/events')}
      />
      <ActionRow
        icon="mci:handshake"
        color="#F4B860"
        tint
        title="Collaborate"
        sub="Work with top artists"
        onPress={() => setSheet('collab')}
      />
      <ActionRow
        icon="megaphone"
        color="#8D7BFF"
        tint
        title="Promote Your Music"
        sub="Post about it and get more streams"
        onPress={() => router.push({ pathname: '/(game)/social', params: { compose: String(Date.now()) } })}
      />

      <SectionHeader title="Your Business" />
      {business ? (
        <>
          <ActionRow
            icon="document-text"
            color={COLORS.primaryLight}
            iconStyle="tile"
            title="Record Label"
            sub={contract ? `Signed to ${getLabel(contract.labelId)?.name ?? 'a label'}` : offers.length > 0 ? 'Offers on the table' : 'Independent'}
            badge={!contract && offers.length > 0 ? offers.length : undefined}
            onPress={() => router.push('/business')}
          />
          <ActionRow
            icon="bus"
            color={COLORS.accent}
            iconStyle="tile"
            title="Touring"
            sub={tour && tour.status === 'active' ? `${tour.name} · stop ${Math.min(tour.currentStopIndex + 1, tour.stops.length)} of ${tour.stops.length}` : 'Book a tour'}
            onPress={() => router.push('/business')}
          />
          <ActionRow
            icon="newspaper"
            color={COLORS.warning}
            iconStyle="tile"
            title="Press & PR"
            sub={interview ? `${interview.outletName} wants an interview` : controversies > 0 ? 'The internet is waiting on you' : 'Interviews, scandals and your image'}
            badge={controversies + (interview ? 1 : 0) || undefined}
            onPress={() => router.push(interview && controversies === 0 ? '/interview-modal' : '/business')}
          />
          <ActionRow
            icon="pricetag"
            color={COLORS.gold}
            iconStyle="tile"
            title="Brand Deals"
            sub="Brands, roles and the halftime show"
            badge={deals || undefined}
            onPress={() => router.push('/business')}
          />
          {mogul ? (
            <ActionRow
              icon="business"
              color={COLORS.positive}
              iconStyle="tile"
              title="Mogul"
              sub="Your own label and businesses"
              onPress={() => router.push({ pathname: '/empire', params: { tab: 'mogul' } })}
            />
          ) : null}
        </>
      ) : (
        <ActionRow
          icon="lock-closed"
          color={COLORS.neutral}
          iconStyle="tile"
          dim
          title="Labels, tours and press"
          sub="Open up once the industry notices you: a label offer, a real fanbase."
        />
      )}

      <SectionHeader title="Your Legacy" />
      <ActionRow
        icon="rocket"
        color={COLORS.primaryLight}
        iconStyle="tile"
        title="Career Stage"
        sub={`${stage.label} · level, badges and plaques`}
        onPress={() => router.push('/empire')}
      />
      <ActionRow
        icon="mci:chart-line-variant"
        color={COLORS.gold}
        iconStyle="tile"
        title="Billboard"
        sub="The Hot 100, the artists table and every run you've had"
        onPress={() => router.push('/billboard')}
      />
      <ActionRow
        icon="trophy"
        color={COLORS.gold}
        iconStyle="tile"
        title="Trophy Room"
        sub="Awards, number ones, festivals and plaques"
        onPress={() => router.push('/trophies')}
      />
      <ActionRow
        icon="book"
        color={COLORS.secondary}
        iconStyle="tile"
        title="Your Story"
        sub="Every month, year and generation"
        onPress={() => router.push('/story-modal')}
      />

      <CollabSheet visible={sheet === 'collab'} onClose={() => setSheet(null)} />
      <QuickDropSheet visible={sheet === 'drop'} onClose={() => setSheet(null)} />
    </Page>
  );
}

const styles = StyleSheet.create({
  hint: { marginBottom: SPACING.md },
  heroContent: { justifyContent: 'center' },
  heroTitle: {
    color: COLORS.text,
    fontFamily: FONTS.families.body['700'],
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.6,
    maxWidth: '62%',
  },
  heroSub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18, marginTop: SPACING.sm, maxWidth: '62%' },
  start: { marginTop: -26, marginBottom: SPACING.lg - 4, alignSelf: 'center', width: '82%' },
});
