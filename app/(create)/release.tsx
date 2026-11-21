import { useEffect } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { usePlayerStore } from '../../store/playerStore';
import { useAudioStore } from '../../store/audioStore';
import { getCareerStage } from '../../systems/career/careerStage';
import { draftBeatCost } from '../../data/beats/beatPrice';
import {
  getAvailableFeatures,
  combineFeatures,
} from '../../data/collabs/featureRoster';
import type { ReleaseRollout } from '../../types/audio';
import { MAX_PROMO, PROMO_CHANNELS, VIDEO_TIERS } from '../../data/music/promo';
import { channelCost, planCost, videoCost } from '../../systems/music/promo';
import { FAME_LEVELS } from '../../constants/gameConfig';
import { getFameLevelNumber , formatStreams } from '../../utils/statHelpers';
import { Grid } from '../../components/ui/Grid';
import { Tile3D } from '../../components/fx/Tile3D';
import { Screen } from '../../components/ui/Screen';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Text } from '../../components/ui/Typography';
import { StepHeader } from '../../components/audio/StepHeader';
import { Chip } from '../../components/audio/Chip';

import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';

const ROLLOUTS: { id: ReleaseRollout; label: string; desc: string }[] = [
  {
    id: 'surprise',
    label: 'Surprise drop',
    desc: 'No warning. A spike of buzz and authenticity, but less sustained push.',
  },
  {
    id: 'standard',
    label: 'Standard release',
    desc: 'A normal rollout. No bonus, no risk.',
  },
  {
    id: 'campaign',
    label: 'Marketing campaign',
    desc: 'A full rollout — big first month and playlist push. Rewards a real budget.',
  },
];

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

export default function ReleaseStep() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const draft = useAudioStore((s) => s.draft);
  const setStep = useAudioStore((s) => s.setStep);
  const setRollout = useAudioStore((s) => s.setRollout);
  const toggleCollaborator = useAudioStore((s) => s.toggleCollaborator);
  const togglePromoChannel = useAudioStore((s) => s.togglePromoChannel);
  const setVideo = useAudioStore((s) => s.setVideo);
  const patchDraft = useAudioStore((s) => s.patchDraft);

  // A draft from before promo channels moves onto them (no double marketing).
  const legacy = !!draft && draft.promo === undefined;
  useEffect(() => {
    if (legacy) patchDraft({ promo: [], video: null, marketingBudget: 0 });
  }, [legacy, patchDraft]);

  if (!player || !draft) {
    return (
      <Screen>
        <Text variant="body" muted>
          No draft in progress.
        </Text>
      </Screen>
    );
  }

  const stage = getCareerStage();
  const available = getAvailableFeatures(stage);
  const selected = draft.collaborators;
  const selectedIds = new Set(selected.map((c) => c.artistId));
  const collabCost = selected.reduce((s, c) => s + c.cost, 0);
  const fans = player.stats.fans;
  const fame = getFameLevelNumber(fans);
  const plan = { promo: draft.promo ?? [], video: draft.video ?? null };
  const promoSpend = planCost(plan, fans);
  const totalSpend = collabCost + draft.marketingBudget + promoSpend + draftBeatCost(draft);
  const overBudget = totalSpend > player.money;
  const combo = combineFeatures(selected);

  const next = () => {
    if (overBudget) return;
    setStep('finalize');
    router.push('/(create)/finalize');
  };

  return (
    <Screen>
      <StepHeader
        step="release"
        title="Plan the release"
        subtitle="Features, rollout, promo and the video. Money talks on the charts."
        onBack={() => router.back()}
      />

      <ScrollView showsVerticalScrollIndicator={false} style={styles.body}>
        <Card accent={COLORS.gold}>
          <View style={styles.walletRow}>
            <View>
              <Text variant="label" muted>
                WALLET
              </Text>
              <Text variant="subheading">{money(player.money)}</Text>
            </View>
            <View style={styles.right}>
              <Text variant="label" muted>
                THIS RELEASE
              </Text>
              <Text
                variant="subheading"
                color={overBudget ? COLORS.negative : COLORS.text}
              >
                {money(totalSpend)}
              </Text>
            </View>
          </View>
          {selected.length > 0 ? (
            <Text variant="caption" muted style={styles.comboLine}>
              Features add +{combo.reach} reach · +{combo.credibility} credibility
            </Text>
          ) : null}
        </Card>

        <Text variant="label" muted style={styles.section}>
          COLLABORATORS · {stage.label.toUpperCase()}
        </Text>
        {available.length === 0 ? (
          <Text variant="caption" muted>
            No artists will take a feature at your stage yet. Grow your name.
          </Text>
        ) : (
          available.map((f) => {
            const on = selectedIds.has(f.artistId);
            const affordable =
              on || f.cost + totalSpend <= player.money;
            return (
              <Pressable
                key={f.artistId}
                onPress={() => (affordable ? toggleCollaborator(f) : undefined)}
                style={[
                  styles.collab,
                  { borderColor: on ? COLORS.primary : COLORS.border },
                  !affordable && styles.dim,
                ]}
              >
                <View style={styles.flex}>
                  <Text variant="subheading">{f.name}</Text>
                  <Text variant="caption" muted>
                    {f.genre} · {formatStreams(f.fans)} fans · +{f.reachBonus} reach
                  </Text>
                </View>
                <Text
                  variant="subheading"
                  color={on ? COLORS.primary : COLORS.textSecondary}
                >
                  {money(f.cost)}
                </Text>
              </Pressable>
            );
          })
        )}

        <Text variant="label" muted style={styles.section}>
          ROLLOUT
        </Text>
        {ROLLOUTS.map((r) => {
          const on = draft.rollout === r.id;
          return (
            <Pressable
              key={r.id}
              onPress={() => setRollout(r.id)}
              style={[
                styles.rollout,
                { borderColor: on ? COLORS.primary : COLORS.border },
              ]}
            >
              <Text variant="subheading" color={on ? COLORS.primary : COLORS.text}>
                {r.label}
              </Text>
              <Text variant="caption" muted style={styles.rolloutDesc}>
                {r.desc}
              </Text>
            </Pressable>
          );
        })}

        <Text variant="label" muted style={styles.section}>
          {`PROMO RUN · UP TO ${MAX_PROMO} · ${plan.promo.length} BOOKED`}
        </Text>
        <Grid columns={2} gap={SPACING.sm}>
          {PROMO_CHANNELS.map((c) => {
            const on = plan.promo.includes(c.id);
            const locked = fame < c.minFame;
            const cost = channelCost(c.id, fans);
            const full = !on && plan.promo.length >= MAX_PROMO;
            const affordable = on || cost + totalSpend <= player.money;
            const dim = locked || full || !affordable;
            return (
              <Pressable
                key={c.id}
                onPress={() => (!dim || on ? togglePromoChannel(c.id) : undefined)}
                style={[
                  styles.promo,
                  on && { borderColor: withAlpha(c.color, 0.8), backgroundColor: withAlpha(c.color, 0.12) },
                  dim && !on && styles.dim,
                ]}
              >
                <View style={styles.promoHead}>
                  <Tile3D icon={c.icon} color={c.color} size={30} dim={locked} />
                  <Text variant="label" color={on ? c.color : COLORS.textSecondary} style={styles.promoCost}>
                    {locked ? `${FAME_LEVELS[c.minFame].label}+` : money(cost)}
                  </Text>
                </View>
                <Text variant="subheading" numberOfLines={1} style={styles.promoName}>
                  {c.label}
                </Text>
                <Text variant="caption" muted numberOfLines={3} style={styles.promoBlurb}>
                  {c.blurb}
                </Text>
                {c.risk ? (
                  <Text variant="label" color={COLORS.warning} style={styles.promoRisk}>
                    CAN BACKFIRE
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </Grid>

        <Text variant="label" muted style={styles.section}>
          MUSIC VIDEO
        </Text>
        <View style={styles.presets}>
          <Chip label="None" on={!plan.video} onPress={() => setVideo(null)} />
          {VIDEO_TIERS.map((v) => {
            const locked = fame < v.minFame;
            const cost = videoCost(v.id, fans);
            const on = plan.video === v.id;
            const affordable = on || cost + totalSpend - (plan.video ? videoCost(plan.video, fans) : 0) <= player.money;
            return (
              <Chip
                key={v.id}
                label={locked ? `${v.label} · ${FAME_LEVELS[v.minFame].label}+` : `${v.label} · ${money(cost)}`}
                on={on}
                onPress={() => (!locked && affordable ? setVideo(v.id) : undefined)}
              />
            );
          })}
        </View>
        <Text variant="caption" muted style={styles.note}>
          {plan.video
            ? VIDEO_TIERS.find((v) => v.id === plan.video)?.blurb
            : 'Each push is good for something different: a big first month, a long run, a shot at catching fire. The live ones can go wrong in public.'}
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={overBudget ? 'Over budget' : 'Continue'}
          onPress={next}
          disabled={overBudget}
          fullWidth
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  walletRow: { flexDirection: 'row', justifyContent: 'space-between' },
  right: { alignItems: 'flex-end' },
  comboLine: { marginTop: SPACING.sm },
  section: { marginTop: SPACING.lg, marginBottom: SPACING.sm },
  flex: { flex: 1, paddingRight: SPACING.md },
  collab: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    marginBottom: SPACING.md,
  },
  rollout: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    marginBottom: SPACING.md,
  },
  rolloutDesc: { marginTop: SPACING.xs, lineHeight: 18 },
  dim: { opacity: 0.4 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  promo: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    minHeight: 122,
  },
  promoHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  promoCost: { fontSize: 10 },
  promoName: { marginTop: SPACING.sm },
  promoBlurb: { marginTop: 2, lineHeight: 16 },
  promoRisk: { marginTop: SPACING.xs, fontSize: 8.5, letterSpacing: 1 },
  note: { marginTop: SPACING.md, lineHeight: 18 },
  footer: { paddingVertical: SPACING.base },
});
