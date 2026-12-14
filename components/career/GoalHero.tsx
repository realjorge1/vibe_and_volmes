import React, { useMemo, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import type { AwardChase, ChaseRequirement, ChaseStatus, Lever } from '../../systems/goals/awardChase';
import type { AwardGoal } from '../../hooks/useAwardChase';
import { setAwardGoal } from '../../hooks/useAwardChase';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { Photo } from '../visuals/Photo';
import { Text } from '../ui/Typography';
import { Icon, IconTile } from '../kit/Icon';
import { ProgressBar, Sheet } from '../kit/Bits';
import { Surface } from '../kit/Surface';
import { ActionRow } from '../kit/ActionRow';
import { COLORS, FONTS, GAME, GRADIENTS, RADIUS, SPACING, withAlpha } from '../../constants/theme';

/**
 * YOUR GOAL, AS A CARD.
 *
 * The award you are chasing, every requirement for a nomination with where
 * you are and where the line is, and one sentence on what to do about it.
 * Tap a requirement and you go to the part of the game that moves it. Tap
 * the star and you choose a different race.
 *
 * Every number here comes from `systems/goals/awardChase`, which is tested
 * against the real nomination code: meet every line on this card and
 * nomination day puts you on the list.
 */

const LEVER: Record<Lever, { icon: string; color: string; route: string | null; params?: Record<string, string> }> = {
  release: { icon: 'mci:album', color: COLORS.primaryLight, route: '/(game)/studio' },
  song: { icon: 'musical-notes', color: COLORS.primaryLight, route: '/(game)/studio' },
  critics: { icon: 'newspaper', color: COLORS.warning, route: '/(game)/studio' },
  chart: { icon: 'mci:chart-line-variant', color: COLORS.gold, route: '/billboard' },
  fame: { icon: 'people', color: COLORS.accent, route: '/(game)/social' },
  respect: { icon: 'mci:handshake', color: '#F4B860', route: '/business' },
  reputation: { icon: 'star', color: COLORS.gold, route: '/business' },
  vocals: { icon: 'mic', color: COLORS.secondary, route: '/activities', params: { focus: 'music' } },
  show: { icon: 'mci:microphone-variant', color: COLORS.secondary, route: '/(game)/studio' },
  charisma: { icon: 'sparkles', color: COLORS.gold, route: '/activities', params: { focus: 'nightlife' } },
  year: { icon: 'time', color: COLORS.neutral, route: null },
};

const STATUS: Record<ChaseStatus, { label: string; color: string }> = {
  ineligible: { label: 'Not eligible yet', color: COLORS.textMuted },
  short: { label: 'In the race', color: COLORS.warning },
  contender: { label: 'Contender', color: COLORS.positive },
  nominated: { label: 'Nominated', color: COLORS.gold },
  missed: { label: 'Not this year', color: COLORS.negative },
};

function Requirement({ r, onPress }: { r: ChaseRequirement; onPress?: () => void }) {
  const l = LEVER[r.lever];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${r.label}: ${r.now}, needs ${r.need}${r.met ? ', met' : ''}`}
      style={({ pressed }) => [styles.req, pressed && styles.pressed]}
    >
      <IconTile name={l.icon} color={l.color} size={38} dim={r.met} />
      <View style={styles.reqBody}>
        <Text numberOfLines={1} style={styles.reqLabel}>
          {r.label}
        </Text>
        <View style={styles.reqLine}>
          <Text style={[styles.reqNow, r.met && styles.reqNowMet]}>{r.now}</Text>
          {!r.met ? (
            <>
              <Icon name="arrow-forward" size={11} color={COLORS.textMuted} />
              <Text style={styles.reqNeed}>{r.need}</Text>
            </>
          ) : null}
        </View>
        {r.kind === 'lever' && !r.met ? (
          <ProgressBar value={r.progress} height={4} style={styles.reqBar} />
        ) : null}
      </View>
      {r.met ? (
        <View style={styles.tick}>
          <Icon name="checkmark" size={14} color={COLORS.bg} />
        </View>
      ) : onPress ? (
        <Icon name="chevron-forward" size={16} color={COLORS.textMuted} />
      ) : null}
    </Pressable>
  );
}

export function GoalHero({ goal }: { goal: AwardGoal }) {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const { chase } = goal;
  const status = STATUS[chase.status];
  const photo = useMemo(() => pickPhoto(['paparazzi', 'stage'], `goal:${chase.category}`, { orientation: 'landscape' }), [chase.category]);

  const go = (r: ChaseRequirement) => {
    const l = LEVER[r.lever];
    if (!l.route) return;
    router.push((l.params ? { pathname: l.route, params: l.params } : l.route) as never);
  };

  return (
    <>
      <Surface tone="raised" tint={COLORS.gold} tintStrength={0.14} radius={RADIUS.xl} style={styles.card}>
        <View style={styles.banner}>
          <Photo photo={photo} style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(18,14,36,0.15)', 'rgba(60,24,40,0.55)', 'rgba(18,14,36,0.92)']}
            locations={[0, 0.5, 1]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient colors={GRADIENTS.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.trophy}>
            <Icon name="trophy" size={22} color="#2A1E05" />
          </LinearGradient>
          <Pressable
            onPress={() => setPicking(true)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Choose a different award to chase"
            style={styles.star}
          >
            <Icon name={goal.chosen ? 'star' : 'star-outline'} size={20} color={COLORS.gold} />
          </Pressable>
          <View style={styles.bannerText}>
            <Text style={[styles.eyebrow, GAME.textShadow]}>{goal.chosen ? 'YOUR GOAL' : 'YOUR CLOSEST RACE'}</Text>
            <Text numberOfLines={1} style={[styles.show, GAME.textShadow]}>
              {goal.show}
            </Text>
            <Text numberOfLines={2} style={[styles.category, GAME.textShadow]}>
              {chase.label}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.metaRow}>
            <View style={[styles.statusPill, { backgroundColor: withAlpha(status.color, 0.16) }]}>
              <Text style={[styles.statusText, { color: status.color }]}>{status.label.toUpperCase()}</Text>
            </View>
            <Text style={styles.when}>{goal.when}</Text>
            <Text style={styles.count}>{`${chase.met}/${chase.total}`}</Text>
          </View>
          <ProgressBar
            value={chase.total === 0 ? 0 : chase.met / chase.total}
            height={6}
            colors={chase.status === 'contender' || chase.status === 'nominated' ? GRADIENTS.gold : GRADIENTS.primary}
            style={styles.progress}
          />

          {chase.appeal !== null ? (
            <View style={styles.appealRow}>
              <Text style={styles.appealLabel}>Your appeal</Text>
              <Text style={[styles.appealValue, chase.appeal >= chase.bar && styles.appealOver]}>
                {Math.round(chase.appeal)}
              </Text>
              <Text style={styles.appealLabel}>· the line</Text>
              <Text style={styles.appealValue}>{Math.round(chase.bar)}</Text>
            </View>
          ) : null}

          <Text style={styles.summary}>{chase.summary}</Text>

          <View style={styles.reqs}>
            {chase.requirements.map((r) => (
              <Requirement key={r.id} r={r} onPress={!r.met && LEVER[r.lever].route ? () => go(r) : undefined} />
            ))}
          </View>
        </View>
      </Surface>

      <GoalPicker
        visible={picking}
        all={goal.all}
        current={goal.chosen ? chase.category : null}
        onClose={() => setPicking(false)}
      />
    </>
  );
}

function GoalPicker({
  visible,
  all,
  current,
  onClose,
}: {
  visible: boolean;
  all: AwardChase[];
  current: string | null;
  onClose: () => void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Chase an award">
      <Text style={styles.pickerNote}>
        Pick the race you want. The card tracks it all year, and every line on it is a real requirement.
      </Text>
      {all.map((c) => {
        const s = STATUS[c.status];
        return (
          <ActionRow
            key={c.category}
            icon="trophy"
            color={current === c.category ? COLORS.gold : COLORS.primaryLight}
            iconStyle="tile"
            raised={current === c.category}
            title={c.label}
            sub={`${s.label} · ${c.met}/${c.total} met`}
            valueColor={s.color}
            onPress={() => {
              setAwardGoal(c.category);
              onClose();
            }}
          />
        );
      })}
      <ActionRow
        icon="sparkles"
        color={COLORS.accent}
        iconStyle="tile"
        title="Let the game pick"
        sub="Always show the race you're closest to"
        raised={current === null}
        onPress={() => {
          setAwardGoal(null);
          onClose();
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  card: { marginBottom: SPACING.md },

  banner: { height: 132, justifyContent: 'flex-end' },
  trophy: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  star: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(16,12,32,0.65)',
  },
  bannerText: { paddingHorizontal: SPACING.base, paddingBottom: SPACING.md },
  eyebrow: { color: COLORS.gold, fontFamily: FONTS.families.body['800'], fontSize: 10, lineHeight: 14, letterSpacing: 1.1 },
  show: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['600'], fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  category: { color: COLORS.text, fontFamily: FONTS.families.display['800'], fontSize: 22, lineHeight: 27, letterSpacing: -0.6 },

  body: { padding: SPACING.base },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm },
  statusText: { fontFamily: FONTS.families.body['800'], fontSize: 9.5, lineHeight: 13, letterSpacing: 0.7 },
  when: { flex: 1, color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 12.5, lineHeight: 17 },
  count: { color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 13, lineHeight: 17, fontVariant: ['tabular-nums'] },
  progress: { marginTop: SPACING.sm },

  appealRow: { flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: SPACING.md },
  appealLabel: { color: COLORS.textMuted, fontFamily: FONTS.families.body['500'], fontSize: 12, lineHeight: 16 },
  appealValue: { color: COLORS.text, fontFamily: FONTS.families.body['800'], fontSize: 15, lineHeight: 19, fontVariant: ['tabular-nums'] },
  appealOver: { color: COLORS.positive },
  summary: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 20, marginTop: SPACING.sm },

  reqs: { marginTop: SPACING.md, gap: 2 },
  req: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
  reqBody: { flex: 1, minWidth: 0 },
  reqLabel: { color: COLORS.text, fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 19 },
  reqLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  reqNow: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['700'], fontSize: 12.5, lineHeight: 17, fontVariant: ['tabular-nums'] },
  reqNowMet: { color: COLORS.positive },
  reqNeed: { color: COLORS.gold, fontFamily: FONTS.families.body['700'], fontSize: 12.5, lineHeight: 17, fontVariant: ['tabular-nums'] },
  reqBar: { marginTop: 5 },
  tick: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.positive },

  pickerNote: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 13.5, lineHeight: 20, marginBottom: SPACING.md },
});
