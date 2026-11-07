import { useEffect, useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { trackOnce } from '../../systems/telemetry';
import { useMusicStore } from '../../store/musicStore';
import { useSocialStore } from '../../store/socialStore';
import { useAudioStore } from '../../store/audioStore';
import { useProgressionStore } from '../../store/progressionStore';
import {
  draftPlan,
  produceAndRelease,
  releaseStatDeltas,
} from '../../systems/songs/songEngine';
import { describePlan, planCost } from '../../systems/music/promo';
import { settlePromo } from '../../systems/music/promoSettle';
import { promoRiskMult } from '../../systems/team/teamActions';
import { refreshSocial } from '../../systems/weekEngine';
import { awardReleaseXp } from '../../systems/progression/xpEngine';
import { releaseOutlook } from '../../systems/music/releaseCurve';
import { afterRelease, releaseBoost, stampTrack } from '../../systems/music/releaseHooks';
import { notifyRelease } from '../../systems/notifications/triggers';
import { exportSong } from '../../audio/export/exporter';
import type { ProducedSong, Lyrics } from '../../types/audio';
import type { ReleaseResult } from '../../types/music';
import { Screen } from '../../components/ui/Screen';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Text } from '../../components/ui/Typography';
import { StepHeader } from '../../components/audio/StepHeader';
import { ScoreCard } from '../../components/audio/ScoreCard';
import { ChartBreakdown } from '../../components/music/ChartBreakdown';
import { CoverArt, CoverArtPicker } from '../../components/audio/CoverArt';
import { formatStreams } from '../../utils/statHelpers';
import { ordinal } from '../../utils/formatters';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { ceremonyEnter, ceremonySpring, ceremonyTiming, useCountUp } from '../../components/ceremony/motion';

const ENERGY_COST = 25;

interface Released {
  song: ProducedSong;
  release: ReleaseResult;
  lyrics: Lyrics | null;
}

export default function FinalizeStep() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const draft = useAudioStore((s) => s.draft);
  const setTitle = useAudioStore((s) => s.setTitle);
  const setCover = useAudioStore((s) => s.setCover);

  const [busy, setBusy] = useState(false);
  const [released, setReleased] = useState<Released | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  if (!player) return null;

  if (!draft && !released) {
    return (
      <Screen>
        <Text variant="body" muted>
          No draft in progress.
        </Text>
      </Screen>
    );
  }

  const collabCost = draft?.collaborators.reduce((s, c) => s + c.cost, 0) ?? 0;
  const plan = draft ? draftPlan(draft) : null;
  const promoSpend = plan ? planCost(plan, player.stats.fans) : 0;
  const spend = (draft?.marketingBudget ?? 0) + collabCost + promoSpend;
  const canAfford = player.money >= spend;
  const hasEnergy = player.stats.energy >= ENERGY_COST;
  const canRelease = hasEnergy && canAfford;

  const release = () => {
    if (!draft || busy || !canRelease) return;
    setBusy(true);

    const lyrics = draft.lyrics;
    // Who the artist is right now (traits, era, a comeback's hype) shapes it.
    const produced = produceAndRelease(player, week, draft, releaseBoost());
    const { song, reactions } = produced;
    // ...and who owns it is stamped on it (masters), plus the story stamps.
    const result = { ...produced.release, track: stampTrack(produced.release.track) };

    const music = useMusicStore.getState();
    const ps = usePlayerStore.getState();
    const audio = useAudioStore.getState();

    music.addTrack(result.track);
    trackOnce('first_release');
    music.setLastRelease(result);
    if (result.chartPosition !== null) {
      music.addChartEntry({
        week,
        trackId: result.track.id,
        trackTitle: result.track.title,
        position: result.chartPosition,
        streams: result.streamCount,
      });
    }
    ps.updateStats(releaseStatDeltas(result, ENERGY_COST));
    if (spend > 0) ps.addMoney(-spend); // pay features + promo
    audio.commitSong(song); // consumes the draft + persists

    // Shipping a record is a real progression beat.
    awardReleaseXp(result.reception);
    // The label's quota, the era, the comeback, the wants it fulfils.
    afterRelease(result);
    // The promo run: how it felt, and what went right or wrong in public.
    if (plan) settlePromo(result, plan, promoRiskMult(), promoSpend);

    // The world reacts immediately to what was actually made.
    refreshSocial(reactions, []);
    // ...and the artist's phone starts lighting up.
    notifyRelease(result.track.id);

    ps.save();
    music.save();
    useSocialStore.getState().save();
    useGameStore.getState().saveGameState();
    useProgressionStore.getState().save();

    setReleased({ song, release: result, lyrics });
    setBusy(false);
  };

  const doExport = async () => {
    if (!released) return;
    setExportMsg('Exporting…');
    const res = await exportSong(released.song, released.lyrics, { share: true });
    if (res.ok && res.path) {
      useAudioStore.getState().markExported(released.song.id, res.path);
      setExportMsg(
        res.shared ? 'Exported & shared.' : 'Saved to your device storage.'
      );
    } else {
      setExportMsg(res.error ?? 'Export failed.');
    }
  };

  // ─── Released view ───
  if (released) {
    const { song, release: r } = released;
    return (
      <Screen scroll>
        <Animated.View entering={ceremonyEnter(FadeInDown.duration(380))}>
          <Text variant="title" style={styles.dropTitle}>
            It&apos;s out.
          </Text>
        </Animated.View>
        <Animated.View entering={ceremonyEnter(FadeInDown.delay(160).springify().damping(15))}>
        <Card accent={COLORS.gold}>
          <View style={styles.releaseHead}>
            <CoverArt coverArtId={song.coverArtId} title={song.title} size={72} />
            <View style={styles.releaseMeta}>
              <Text variant="heading">&quot;{song.title}&quot;</Text>
              <Text variant="caption" muted>
                {song.beatTitle} · {song.emotionalTone}
              </Text>
              <Stamp text={r.reception.toUpperCase()} delay={1700} />
            </View>
          </View>
          <Text variant="body" muted style={styles.msg}>
            {r.message}
          </Text>
          {/* The numbers come in one at a time, the way release night feels. */}
          <View style={styles.stats}>
            <RollingStat label="Critics" value={r.criticsScore} delay={450} format={(n) => `${Math.round(n)}`} />
            <RollingStat label="First week" value={r.streamCount} delay={800} format={formatStreams} />
            <RollingStat
              label="Debut"
              value={r.chartPosition ?? 0}
              from={100}
              delay={1150}
              format={(n) => (r.chartPosition ? ordinal(Math.round(n)) : 'Uncharted')}
            />
            <RollingStat label="New Fans" value={r.fansGained} delay={1450} format={formatStreams} />
          </View>
          {releaseOutlook(r.track) ? (
            <Text variant="caption" muted style={styles.outlook}>
              {releaseOutlook(r.track)}
            </Text>
          ) : null}
        </Card>
        </Animated.View>

        <ScoreCard score={song.score} />

        {r.chartFactors ? (
          <ChartBreakdown factors={r.chartFactors} score={r.chartScore} />
        ) : null}

        <Card>
          <Text variant="subheading">Keep it forever</Text>
          <Text variant="caption" muted style={styles.exportSub}>
            Export the take + song data to your device. The beat stays in-game;
            play your vocal anywhere.
          </Text>
          <Button
            label={song.exported ? 'Re-export' : 'Export song'}
            onPress={doExport}
            variant="secondary"
            style={styles.exportBtn}
          />
          {exportMsg ? (
            <Text variant="caption" muted style={styles.exportMsg}>
              {exportMsg}
            </Text>
          ) : null}
        </Card>

        <Button
          label="Back to the studio"
          onPress={() => router.replace('/(game)/studio')}
          fullWidth
          style={styles.done}
        />
      </Screen>
    );
  }

  // ─── Finalize form ───
  return (
    <Screen scroll>
      <StepHeader
        step="finalize"
        title="Name it & drop it"
        subtitle="Last step. Title, cover, release into the world."
        onBack={() => router.back()}
      />

      <Text variant="label" muted style={styles.section}>
        TITLE
      </Text>
      <TextInput
        value={draft?.title ?? ''}
        onChangeText={setTitle}
        placeholder="Song title"
        placeholderTextColor={COLORS.textMuted}
        style={styles.input}
        maxLength={40}
      />

      <View style={styles.preview}>
        <CoverArt
          coverArtId={draft?.coverArtId ?? null}
          title={draft?.title || 'Untitled'}
          size={88}
        />
        <View style={styles.previewMeta}>
          <Text variant="heading">{draft?.title || 'Untitled'}</Text>
          <Text variant="caption" muted>
            {player.artistName}
          </Text>
        </View>
      </View>

      <Text variant="label" muted style={styles.section}>
        COVER
      </Text>
      <CoverArtPicker
        selected={draft?.coverArtId ?? null}
        title={draft?.title || 'Untitled'}
        onSelect={setCover}
      />

      {draft &&
      (draft.collaborators.length > 0 ||
        draft.marketingBudget > 0 ||
        promoSpend > 0 ||
        draft.rollout !== 'standard') ? (
        <Card>
          <Text variant="label" muted>
            RELEASE PLAN
          </Text>
          {draft.collaborators.length > 0 ? (
            <Text variant="caption" muted style={styles.planLine}>
              feat. {draft.collaborators.map((c) => c.name).join(', ')}
            </Text>
          ) : null}
          <Text variant="caption" muted style={styles.planLine}>
            {plan && (plan.promo.length > 0 || plan.video)
              ? `Rollout: ${draft.rollout} · Promo: ${describePlan(plan)}`
              : `Rollout: ${draft.rollout} · Marketing: $${draft.marketingBudget.toLocaleString('en-US')}`}
          </Text>
          <Text
            variant="caption"
            color={canAfford ? COLORS.textMuted : COLORS.negative}
            style={styles.planLine}
          >
            Total spend: ${spend.toLocaleString('en-US')}
          </Text>
        </Card>
      ) : null}

      <View style={styles.footer}>
        <Button
          label={
            !hasEnergy
              ? `Too drained (need ${ENERGY_COST} energy)`
              : !canAfford
                ? 'Not enough money for this plan'
                : 'Release song'
          }
          onPress={release}
          loading={busy}
          disabled={!canRelease || !(draft?.title ?? '').trim()}
          fullWidth
        />
        {!(draft?.title ?? '').trim() ? (
          <Text variant="caption" muted center style={styles.needTitle}>
            Give it a title first
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

/** A release-night number rolling up to where it landed. */
function RollingStat({
  label,
  value,
  delay,
  format,
  from = 0,
}: {
  label: string;
  value: number;
  delay: number;
  format: (n: number) => string;
  from?: number;
}) {
  const shown = useCountUp(value, 900, delay, from);
  return <Stat label={label} value={format(shown)} />;
}

/** The reception, stamped on once the numbers are in. */
function Stamp({ text, delay }: { text: string; delay: number }) {
  const s = useSharedValue(1.8);
  const o = useSharedValue(0);
  useEffect(() => {
    s.value = ceremonySpring(1, delay, { damping: 10, stiffness: 220 });
    o.value = ceremonyTiming(1, 160, delay);
  }, [s, o, delay]);
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={[styles.stampWrap, st]}>
      <Text variant="subheading" color={COLORS.primary} style={styles.reception}>
        {text}
      </Text>
    </Animated.View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text variant="label" muted>
        {label.toUpperCase()}
      </Text>
      <Text variant="subheading">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dropTitle: { marginVertical: SPACING.md },
  releaseHead: { flexDirection: 'row', gap: SPACING.base },
  releaseMeta: { flex: 1 },
  reception: { marginTop: SPACING.sm },
  stampWrap: { alignSelf: 'flex-start' },
  msg: { marginTop: SPACING.base, lineHeight: 20 },
  outlook: { marginTop: SPACING.md, lineHeight: 18 },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xl,
    marginTop: SPACING.base,
  },
  exportSub: { marginTop: SPACING.xs, lineHeight: 18 },
  exportBtn: { marginTop: SPACING.md },
  exportMsg: { marginTop: SPACING.sm },
  done: { marginTop: SPACING.sm },
  section: { marginTop: SPACING.lg, marginBottom: SPACING.sm },
  input: {
    color: COLORS.text,
    backgroundColor: COLORS.surface2,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.base,
    marginTop: SPACING.lg,
  },
  previewMeta: { flex: 1 },
  footer: { paddingVertical: SPACING.xl },
  needTitle: { marginTop: SPACING.sm },
  planLine: { marginTop: SPACING.xs, lineHeight: 18 },
});
