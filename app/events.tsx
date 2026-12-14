import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useCalendarStore } from '../store/calendarStore';
import { useUpcoming, whenLabel, type Upcoming } from '../hooks/useUpcoming';
import { slotLabel } from '../systems/calendar/festivalEngine';
import { pickPhoto } from '../systems/visuals/photoIndex';
import { Page } from '../components/kit/Page';
import { PhotoBanner, Pill } from '../components/kit/Bits';
import { ActionRow } from '../components/kit/ActionRow';
import { SectionHeader } from '../components/kit/SectionHeader';
import { IconTile, Icon } from '../components/kit/Icon';
import { Button } from '../components/ui/Button';
import { Text } from '../components/ui/Typography';
import { COLORS, FONTS, SPACING } from '../constants/theme';

/**
 * Events: the music year on one page. The biggest thing happening now (or
 * next) as a photo with the way in, then everything coming up, then the
 * nights already behind the artist: festivals played, award nights.
 */
export default function Events() {
  const router = useRouter();
  const upcoming = useUpcoming();
  const festivals = useCalendarStore((s) => s.festivalHistory);
  const awardHistory = useCalendarStore((s) => s.awardHistory);

  const hero: Upcoming | undefined = upcoming.find((u) => u.live) ?? upcoming[0];
  const rest = upcoming.filter((u) => u !== hero);
  const photo = useMemo(() => (hero ? pickPhoto(hero.art, `event-hero:${hero.id}`, { orientation: 'landscape' }) : null), [hero]);
  const wins = awardHistory.filter((a) => a.won);

  return (
    <Page
      title="Events"
      actions={[{ icon: 'trophy', color: COLORS.gold, gloss: true, label: 'Award season', onPress: () => router.push('/awards-modal') }]}
    >
      {hero && photo ? (
        <View style={styles.heroWrap}>
          <PhotoBanner photo={photo} height={210} fade="bottom" contentStyle={styles.heroContent}>
            <Pill label={hero.live ? 'Live Event' : 'Coming Up'} color={COLORS.primary} solid={hero.live} />
            <Text numberOfLines={2} style={styles.heroTitle}>
              {hero.title}
            </Text>
            <View style={styles.date}>
              <Icon name="calendar" size={15} color={COLORS.gold} />
              <Text numberOfLines={1} style={styles.dateText}>
                {`${whenLabel(hero.inWeeks, hero.week, hero.live)} · ${hero.sub}`}
              </Text>
            </View>
          </PhotoBanner>
          {hero.action && hero.onPress ? (
            <Button label={hero.action} iconRight="arrow-forward" variant="brand" onPress={hero.onPress} style={styles.join} />
          ) : null}
        </View>
      ) : null}

      <SectionHeader title="Upcoming Events" />
      {rest.map((u) => (
        <ActionRow
          key={u.id}
          left={<IconTile name={u.icon} color={u.color} size={52} />}
          title={u.title}
          sub={`${whenLabel(u.inWeeks, u.week, u.live)} · ${u.sub}`}
          onPress={u.onPress}
        />
      ))}

      {festivals.length > 0 || awardHistory.length > 0 ? <SectionHeader title="Your Nights" meta={wins.length > 0 ? `${wins.length} won` : undefined} /> : null}
      {[...festivals].reverse().slice(0, 6).map((f) => (
        <ActionRow
          key={`f-${f.year}`}
          left={<IconTile name="mci:party-popper" color="#FF8A3D" size={44} />}
          title={f.name}
          sub={`Year ${f.year} · ${slotLabel(f.slot)} · ${f.score}/100`}
        />
      ))}
      {[...awardHistory].reverse().slice(0, 8).map((a, i) => (
        <ActionRow
          key={`a-${a.year}-${a.category}-${i}`}
          left={<IconTile name={a.won ? 'trophy' : 'ribbon'} color={a.won ? COLORS.gold : COLORS.neutral} size={44} />}
          title={a.label}
          sub={`Year ${a.year} · ${a.won ? 'Won' : 'Nominated'}${a.work ? ` · "${a.work}"` : ''}`}
          valueColor={a.won ? COLORS.gold : undefined}
        />
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  heroWrap: { marginTop: SPACING.xs, marginBottom: SPACING.sm },
  heroContent: { justifyContent: 'flex-end', paddingBottom: 34 },
  heroTitle: {
    color: COLORS.text,
    fontFamily: FONTS.families.body['700'],
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.6,
    marginTop: SPACING.sm,
  },
  date: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  dateText: { flexShrink: 1, color: COLORS.text, fontFamily: FONTS.families.body['500'], fontSize: 13.5, lineHeight: 18 },
  join: { alignSelf: 'center', marginTop: -22, minWidth: '58%' },
});
