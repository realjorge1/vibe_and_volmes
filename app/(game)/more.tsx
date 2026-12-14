import { View, StyleSheet } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { usePlayerStore } from '../../store/playerStore';
import { useProgressionStore } from '../../store/progressionStore';
import { usePremiumStore } from '../../store/premiumStore';
import { useActivityStore } from '../../store/activityStore';
import { usePeopleStore } from '../../store/peopleStore';
import { useMusicStore } from '../../store/musicStore';
import { useGameStore } from '../../store/gameStore';
import { useIdentityStore } from '../../store/identityStore';
import { levelInfo, levelProgress } from '../../constants/progression';
import { buildActivityContext } from '../../systems/life/lifeContext';
import { activitiesPerWeek } from '../../systems/life/activityEngine';
import { useUpcoming } from '../../hooks/useUpcoming';
import { genreLabel } from '../../utils/formatters';
import { formatFanCount, formatMoney } from '../../utils/statHelpers';
import { Page } from '../../components/kit/Page';
import { AvatarRing } from '../../components/kit/AvatarRing';
import { ActionRow } from '../../components/kit/ActionRow';
import { SectionHeader } from '../../components/kit/SectionHeader';
import { ProgressBar } from '../../components/kit/Bits';
import { Surface, SurfaceButton } from '../../components/kit/Surface';
import { IconTile, Icon } from '../../components/kit/Icon';
import { ListGroup } from '../../components/ui/ListGroup';
import { Text } from '../../components/ui/Typography';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { isEnabled } from '../../constants/featureFlags';

interface Door {
  icon: string;
  color: string;
  label: string;
  /** What this door says about the game right now. Never a tagline. */
  sub: string;
  badge?: number;
  href: Href;
}

/**
 * More: everywhere else in the game.
 *
 * Not a launcher. The screen opens on who the artist is and how far along
 * they are, then six doors that each report something true right now ("2
 * coming up", "4 people", "$12.4K to spend") so the screen is worth reading
 * before it is worth tapping, then the rest as two grouped lists.
 */
export default function More() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const xp = useProgressionStore((s) => s.xp);
  const level = useProgressionStore((s) => s.level);
  const vibes = usePremiumStore((s) => s.currency);
  const week = useGameStore((s) => s.week);
  const done = useActivityStore((s) => s.weekTally(week).done);
  const people = usePeopleStore((s) => s.people);
  const released = useMusicStore((s) => s.discography.length);
  const seeds = useIdentityStore((s) => s.seeds);
  const upcoming = useUpcoming();
  if (!player) return null;

  const ctx = buildActivityContext();
  const left = ctx ? Math.max(0, activitiesPerWeek(ctx) - done) : 0;
  const prog = levelProgress(xp);
  const info = levelInfo(level);
  const live = upcoming.filter((u) => u.inWeeks <= 0).length;
  // The newest thing that might come back, in its own words.
  const latestSeed = seeds.reduce<(typeof seeds)[number] | null>((a, s) => (!a || s.plantedWeek >= a.plantedWeek ? s : a), null);

  const doors: Door[] = [
    {
      icon: 'calendar',
      color: '#9E7DFF',
      label: 'Events',
      sub: upcoming.length === 0 ? 'Nothing booked' : live > 0 ? `${live} happening now` : `${upcoming.length} coming up`,
      badge: live || undefined,
      href: '/events',
    },
    {
      icon: 'stats-chart',
      color: '#3DDC84',
      label: 'Statistics',
      sub: `${formatFanCount(player.stats.fans)} fans · ${released} out`,
      href: '/stats',
    },
    {
      icon: 'cart',
      color: '#FFC53D',
      label: 'Shop',
      sub: `${formatMoney(player.money)} to spend`,
      href: '/shop',
    },
    {
      icon: 'heart',
      color: '#FF5C8A',
      label: 'Relationships',
      sub: people.length === 0 ? 'Nobody yet' : `${people.length} ${people.length === 1 ? 'person' : 'people'}`,
      href: '/relationships',
    },
    {
      icon: 'mci:run-fast',
      color: '#4DA3FF',
      label: 'Life',
      sub: left > 0 ? `${left} thing${left === 1 ? '' : 's'} you can do` : 'Nothing left this month',
      badge: left || undefined,
      href: '/activities',
    },
    {
      icon: 'person',
      color: '#B79CFF',
      label: 'Profile',
      sub: 'Your look, your stats',
      href: '/profile',
    },
  ];

  return (
    <Page title="More" back={false} inTabs>
      {/* Who you are and how far along: the one raised card on the screen. */}
      <SurfaceButton
        tone="raised"
        onPress={() => router.push('/profile')}
        accessibilityLabel={`${player.artistName}, level ${prog.level}. Your profile`}
        style={styles.me}
      >
        <View style={styles.meTop}>
          <AvatarRing size={56} crown={false} />
          <View style={styles.flex}>
            <Text numberOfLines={1} style={styles.name}>
              {player.artistName}
            </Text>
            <Text numberOfLines={1} style={styles.sub}>
              {`${genreLabel(player.genre)} · ${info.title}`}
            </Text>
          </View>
          <View style={styles.levelChip}>
            <Text style={styles.levelNum}>{prog.level}</Text>
            <Text style={styles.levelWord}>Level</Text>
          </View>
        </View>
        <ProgressBar value={prog.ratio} height={7} style={styles.xpBar} />
        <Text style={styles.xp}>
          {prog.ratio >= 1 && prog.span <= 1
            ? `${Math.round(xp).toLocaleString('en-US')} XP · max level`
            : `${Math.max(0, Math.round(prog.intoLevel)).toLocaleString('en-US')} / ${Math.round(prog.span).toLocaleString('en-US')} XP to level ${prog.level + 1}`}
        </Text>
      </SurfaceButton>

      {/* Six doors, two across, each one reporting the state behind it. */}
      <View style={styles.grid}>
        {doors.map((d) => (
          <SurfaceButton
            key={d.label}
            tint={d.color}
            tintStrength={0.14}
            onPress={() => router.push(d.href)}
            accessibilityLabel={`${d.label}. ${d.sub}`}
            wrapStyle={styles.cell}
            style={styles.door}
          >
            <IconTile name={d.icon} color={d.color} size={44} />
            <View style={styles.doorText}>
              <Text numberOfLines={1} style={styles.doorLabel}>
                {d.label}
              </Text>
              <Text numberOfLines={2} style={styles.doorSub}>
                {d.sub}
              </Text>
            </View>
            {d.badge ? (
              <View style={[styles.badge, { backgroundColor: d.color }]}>
                <Text style={styles.badgeText}>{d.badge > 9 ? '9+' : d.badge}</Text>
              </View>
            ) : null}
          </SurfaceButton>
        ))}
      </View>

      <SectionHeader title="Your Life" />
      <ListGroup divider="text">
        <ActionRow
          grouped
          icon="time"
          color={COLORS.gold}
          iconStyle="tile"
          title="Might Come Back"
          sub={latestSeed ? latestSeed.note : 'Choices that aren’t done with you'}
          onPress={() => router.push('/callbacks')}
        />
        {isEnabled('passivePlan') ? (
          <ActionRow
            grouped
            icon="calendar-clear"
            color={COLORS.accent}
            iconStyle="tile"
            title="Daily Plan"
            sub="What you do while the game is closed"
            onPress={() => router.push('/plan-modal')}
          />
        ) : null}
        <ActionRow
          grouped
          icon="book"
          color={COLORS.secondary}
          iconStyle="tile"
          title="Your Story"
          sub="Every month, year and generation"
          onPress={() => router.push('/story-modal')}
        />
        <ActionRow
          grouped
          icon="earth"
          color={COLORS.positive}
          iconStyle="tile"
          title="Community"
          sub="Anonymous world standings and events"
          onPress={() => router.push('/community-modal')}
        />
      </ListGroup>

      <SectionHeader title="Game" />
      <ListGroup divider="text">
        {isEnabled('premiumStore') ? (
          <ActionRow
            grouped
            icon="diamond"
            color={COLORS.gold}
            iconStyle="tile"
            title="Store"
            sub="Themes, beat packs and flair · cosmetic only"
            value={`${vibes.toLocaleString('en-US')} Vibes`}
            valueColor={COLORS.gold}
            onPress={() => router.push('/store-modal')}
          />
        ) : null}
        <ActionRow
          grouped
          icon="settings"
          color="#9E7DFF"
          iconStyle="tile"
          title="Settings"
          sub="Sound, notifications, privacy"
          onPress={() => router.push('/settings')}
        />
      </ListGroup>

      {/* Where the player is in the whole run, in one line. */}
      <Surface tone="well" style={styles.foot} radius={RADIUS.md}>
        <Icon name="time-outline" size={14} color={COLORS.textMuted} />
        <Text numberOfLines={1} style={styles.footText}>
          {`${info.title} · Level ${prog.level} · Month ${week}`}
        </Text>
      </Surface>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },

  me: { padding: SPACING.base, marginTop: SPACING.xs },
  meTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  name: { color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 20, lineHeight: 25, letterSpacing: -0.5 },
  sub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 13, lineHeight: 18, marginTop: 2 },
  levelChip: { alignItems: 'center', minWidth: 44 },
  levelNum: { color: COLORS.gold, fontFamily: FONTS.families.body['800'], fontSize: 26, lineHeight: 30, letterSpacing: -0.8 },
  levelWord: { color: COLORS.textMuted, fontFamily: FONTS.families.body['600'], fontSize: 10, lineHeight: 13, letterSpacing: 0.6, textTransform: 'uppercase' },
  xpBar: { marginTop: SPACING.md },
  xp: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12.5, lineHeight: 17, marginTop: 7 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: SPACING.base },
  cell: { width: '48.4%' },
  door: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, minHeight: 78 },
  doorText: { flex: 1, minWidth: 0 },
  doorLabel: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 14.5, lineHeight: 19, letterSpacing: -0.2 },
  doorSub: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 11.5, lineHeight: 15, marginTop: 1 },
  badge: {
    position: 'absolute',
    top: 7,
    right: 7,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#1A1030', fontFamily: FONTS.families.body['800'], fontSize: 11, lineHeight: 14 },

  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    marginTop: SPACING.sm,
  },
  footText: { color: COLORS.textMuted, fontFamily: FONTS.families.body['600'], fontSize: 12, lineHeight: 16 },
});
