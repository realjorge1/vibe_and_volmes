import { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Platform, SocialPost } from '../../types/social';
import { useSocialStore } from '../../store/socialStore';
import { useGameStore } from '../../store/gameStore';
import { useNotificationStore } from '../../store/notificationStore';
import { PLATFORM_ORDER } from '../../data/social/platforms';
import { usePlatformFeed } from '../../components/phone/hooks';
import { AppIcon } from '../../components/phone/AppIcon';
import type { IconOrigin } from '../../components/phone/PhoneApp';
import { Page } from '../../components/kit/Page';
import { Surface } from '../../components/kit/Surface';
import { ActionRow } from '../../components/kit/ActionRow';
import { SectionHeader } from '../../components/kit/SectionHeader';
import { SegmentedControl, type Segment } from '../../components/ui/SegmentedControl';
import { Button } from '../../components/ui/Button';
import { Text } from '../../components/ui/Typography';
import { Composer } from '../../components/social/Composer';
import { PostCard } from '../../components/social/PostCard';
import { NotificationsSheet } from '../../components/social/NotificationsSheet';
import { shortNumber } from '../../utils/formatters';
import { COLORS, FONTS, SPACING } from '../../constants/theme';

type Tab = 'feed' | 'fans' | 'trending';

const SEGMENTS: readonly Segment<Tab>[] = [
  { key: 'feed', label: 'Feed' },
  { key: 'fans', label: 'Fans' },
  { key: 'trending', label: 'Trending' },
];

/** Who counts as a fan's voice. */
const FAN_TYPES = new Set(['fan', 'stan']);
const PAGE = 15;

/** Two feeds woven together, one from each, so neither app hogs the top. */
function weave(a: readonly SocialPost[], b: readonly SocialPost[]): SocialPost[] {
  const out: SocialPost[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) out.push(a[i]);
    if (b[i]) out.push(b[i]);
  }
  return out;
}

/**
 * Social: what the internet is saying. Your own post box, your apps, and one
 * feed across them: everything (Feed), your fans' voices (Fans), and what's
 * trending. Every post opens in the app it was posted on; the apps' DMs sit
 * behind the paper plane and everything they pinged about behind the bell.
 */
export default function Social() {
  const router = useRouter();
  const { compose } = useLocalSearchParams<{ compose?: string }>();
  const week = useGameStore((s) => s.week);
  const trending = useSocialStore((s) => s.trending);
  const authored = useSocialStore((s) => s.authored);
  const items = useNotificationStore((s) => s.items);
  const chirp = usePlatformFeed('chirper');
  const gram = usePlatformFeed('flashpic');
  const [tab, setTab] = useState<Tab>('feed');
  const [shown, setShown] = useState(PAGE);
  const [notifs, setNotifs] = useState(false);

  const badges = useMemo(() => {
    const out = {} as Record<Platform, number>;
    for (const p of PLATFORM_ORDER) out[p] = 0;
    for (const n of items) if (!n.read && n.app !== 'game') out[n.app] += 1;
    return out;
  }, [items]);
  const unread = PLATFORM_ORDER.reduce((s, p) => s + badges[p], 0);

  const posts = useMemo(() => {
    const seen = new Set<string>();
    const mine = authored.slice(0, 3);
    const out: SocialPost[] = [];
    for (const p of [...mine, ...weave(chirp.data, gram.data)]) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p);
    }
    return out;
  }, [authored, chirp.data, gram.data]);
  const fans = useMemo(() => posts.filter((p) => FAN_TYPES.has(p.account.accountType) || !!p.fanSegment), [posts]);
  const top = useMemo(() => [...posts].sort((a, b) => b.likes - a.likes).slice(0, 5), [posts]);

  const openApp = (platform: Platform, origin?: IconOrigin | null, tabName?: string) => {
    const params: Record<string, string> = { platform };
    if (origin) {
      params.x = String(Math.round(origin.x));
      params.y = String(Math.round(origin.y));
    }
    if (tabName) params.tab = tabName;
    router.push({ pathname: '/phone-app', params });
  };

  const list = tab === 'fans' ? fans : posts;
  const more = () => {
    setShown((n) => n + PAGE);
    if (shown + PAGE > list.length) {
      chirp.loadMore();
      gram.loadMore();
    }
  };

  return (
    <Page
      title="Social"
      back={false}
      inTabs
      actions={[
        { icon: 'notifications-outline', label: 'Notifications', badge: unread, onPress: () => setNotifs(true) },
        { icon: 'paper-plane', label: 'Messages', onPress: () => openApp('flashpic', null, 'messages') },
      ]}
    >
      <Composer openSignal={compose} onPhotos={() => openApp('flashpic')} />

      {/* The phone's home screen, in a strip: the four apps as they really look. */}
      <Surface tone="well" style={styles.apps}>
        {PLATFORM_ORDER.map((p) => (
          <AppIcon key={p} platform={p} size={54} badge={badges[p]} onOpen={(o) => openApp(p, o)} />
        ))}
      </Surface>

      <SegmentedControl
        segments={SEGMENTS}
        value={tab}
        onChange={(t) => {
          setTab(t);
          setShown(PAGE);
        }}
        style={styles.tabs}
      />

      {tab === 'trending' ? (
        <>
          {trending.length === 0 ? (
            <Text variant="body" color={COLORS.textSecondary} style={styles.empty}>
              Nothing’s trending yet. Make some noise.
            </Text>
          ) : (
            trending.slice(0, 8).map((t, i) => (
              <ActionRow
                key={t.hashtag}
                left={
                  <View style={styles.rank}>
                    <Text style={[styles.rankText, i < 3 && styles.rankTop]}>{i + 1}</Text>
                  </View>
                }
                title={t.hashtag.startsWith('#') ? t.hashtag : `#${t.hashtag}`}
                sub={`${shortNumber(t.volume)} posts${t.momentum === 'rising' ? ' · rising' : t.momentum === 'cooling' ? ' · cooling' : ''}`}
                right={t.momentum === 'rising' ? <Text style={styles.up}>▲</Text> : t.momentum === 'cooling' ? <Text style={styles.down}>▼</Text> : undefined}
                onPress={() => openApp('chirper', null, 'explore')}
              />
            ))
          )}
          {top.length > 0 ? <SectionHeader title="Top Posts" /> : null}
          {top.map((p) => (
            <PostCard key={p.id} post={p} week={week} onOpen={() => openApp(p.platform)} />
          ))}
        </>
      ) : (
        <>
          {list.length === 0 ? (
            <Text variant="body" color={COLORS.textSecondary} style={styles.empty}>
              {tab === 'fans' ? 'No fan posts yet. Put something out and they’ll find you.' : 'The feed is quiet. Post something.'}
            </Text>
          ) : (
            list.slice(0, shown).map((p) => <PostCard key={p.id} post={p} week={week} onOpen={() => openApp(p.platform)} />)
          )}
          {list.length > 0 ? <Button label="Load more" variant="secondary" onPress={more} fullWidth /> : null}
        </>
      )}

      <NotificationsSheet visible={notifs} onClose={() => setNotifs(false)} />
    </Page>
  );
}

const styles = StyleSheet.create({
  apps: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: SPACING.base,
    paddingBottom: SPACING.md,
    marginTop: SPACING.md,
  },
  tabs: { marginTop: SPACING.base, marginBottom: SPACING.base },
  empty: { paddingVertical: SPACING.lg, textAlign: 'center' },
  rank: { width: 32, height: 32, borderRadius: 10, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  rankText: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['700'], fontSize: 14, lineHeight: 18 },
  rankTop: { color: COLORS.gold },
  up: { color: COLORS.positive, fontSize: 12 },
  down: { color: COLORS.negative, fontSize: 12 },
});
