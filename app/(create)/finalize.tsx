import { useEffect, useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { usePlayerStore } from '../../store/playerStore';
import { useAudioStore } from '../../store/audioStore';
import { draftPlan } from '../../systems/songs/songEngine';
import { draftSpend, releaseDraft, songEnergyCost, type ReleasedSong } from '../../systems/songs/releaseSong';
import { describePlan, planCost } from '../../systems/music/promo';
import { releaseOutlook } from '../../systems/music/releaseCurve';
import { msUntilEnergy, reconcileEnergy } from '../../systems/live/energySystem';
import { exportSong } from '../../audio/export/exporter';
import { renderMaster } from '../../audio/vocal/master';
import { voiceEngineAvailable } from '../../audio/vocal/engine';
import { playSfx } from '../../audio/sfx/sfx';
import { draftBeatCost } from '../../data/beats/beatPrice';
import { Screen } from '../../components/ui/Screen';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Text } from '../../components/ui/Typography';
import { StepHeader } from '../../components/audio/StepHeader';
import { ScoreCard } from '../../components/audio/ScoreCard';
import { ChartBreakdown } from '../../components/music/ChartBreakdown';
import { CoverArt, CoverArtPicker } from '../../components/audio/CoverArt';
import { formatStreams } from '../../utils/statHelpers';
import { formatWait, ordinal } from '../../utils/formatters';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { ceremonyEnter, ceremonySpring, ceremonyTiming, useCountUp } from '../../components/ceremony/motion';

export default function FinalizeStep() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const draft = useAudioStore((s) => s.draft);
  const setTitle = useAudioStore((s) => s.setTitle);
  const setCover = useAudioStore((s) => s.setCover);

  const [busy, setBusy] = useState(false);
  const [released, setReleased] = useState<ReleasedSong | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [mastering, setMastering] = useState(false);

  // Waiting on energy can mean closing the app. The song is still here after.
  useEffect(() => {
    reconcileEnergy();
    useAudioStore.getState().save();
  }, []);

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

  const plan = draft ? draftPlan(draft) : null;
  const promoSpend = plan ? planCost(plan, player.stats.fans) : 0;
  const beatCost = draftBeatCost(draft);
  const spend = draft ? draftSpend(draft, player.stats.fans) : 0;
  const canAfford = player.money >= spend;
  const energyCost = songEnergyCost(draft);
  const hasEnergy = player.stats.energy >= energyCost;
  const canRelease = hasEnergy && canAfford;

  const release = () => {
    if (!draft || busy || !canRelease) return;
    setBusy(true);
    // The draft is consumed by the release, so hold on to what the mix needs.
    const { recording, tune, lock, mix, voiceFirst } = draft;
    const out = releaseDraft(draft);
    setBusy(false);
    if (!out) return;
    playSfx('release');
    setReleased(out);

    // Print the finished song, in a build that can.
    if (voiceFirst && recording && voiceEngineAvailable()) {
      setMastering(true);
      void renderMaster({ songId: out.song.id, beatId: out.song.beatId, take: recording, tune, lock, mix }).then((uri) => {
        if (uri) useAudioStore.getState().setMaster(out.song.id, uri);
        setMastering(false);
      });
    }
  };

  const doExport = async () => {
    if (!released) return;
    setExportMsg('Exporting…');
    const current = useAudioStore.getState().getSong(released.song.id) ?? released.song;
    const res = await exportSong(current, released.lyrics, { share: true });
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
            <RollingStat label="First month" value={r.streamCount} delay={800} format={formatStreams} />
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

        <Button
          label={mastering ? 'Mixing your song…' : 'Play your song'}
          icon="play"
          variant="brand"
          size="lg"
          disabled={mastering}
          onPress={() => router.push({ pathname: '/song-modal', params: { id: song.id } } as never)}
          fullWidth
          style={styles.done}
        />

        <Card>
          <Text variant="subheading">Keep it forever</Text>
          <Text variant="caption" muted style={styles.exportSub}>
            Save it to your phone. It also lives under Released Songs in the Studio.
          </Text>
          <Button
            label={song.exported ? 'Save again' : 'Save to your phone'}
            onPress={doExport}
            disabled={mastering}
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
          disabled={mastering}
          variant="outline"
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
        beatCost > 0 ||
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
          {beatCost > 0 ? (
            <Text variant="caption" muted style={styles.planLine}>
              Beat: ${beatCost.toLocaleString('en-US')}
            </Text>
          ) : null}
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
              ? `Needs ${energyCost} energy · ${formatWait(msUntilEnergy(energyCost))}`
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
