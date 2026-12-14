import { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { ZoomIn, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { AwardResult, Nomination } from '../types/calendar';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useCalendarStore } from '../store/calendarStore';
import {
  applyAwardResults,
  awardNightTonight,
  rollAwardNight,
  runAwardsCampaign,
} from '../systems/calendar/calendarTick';
import { campaignBonus } from '../systems/calendar/awardsEngine';
import { CALENDAR, weeksUntil } from '../systems/calendar/calendar';
import {
  giveSpeech,
  reactToLoss,
  walkRedCarpet,
  type CarpetLook,
  type LossReaction,
  type SpeechKind,
} from '../systems/calendar/awardNight';
import { saveProgress } from '../systems/persistence';
import { awardCard } from '../systems/share/shareCards';
import { openShareCard } from '../store/shareStore';
import { PressableScale } from '../components/ui/PressableScale';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { Card } from '../components/ui/Card';
import { Grid } from '../components/ui/Grid';
import { RuleLabel } from '../components/ui/RuleLabel';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { Orb3D } from '../components/fx/Orb3D';
import { Tile3D } from '../components/fx/Tile3D';
import { formatMoney, monthOfYear } from '../utils/formatters';
import { CEREMONY_MOTION, COLORS, GRADIENTS, RADIUS, SPACING, withAlpha } from '../constants/theme';
import { ParticleBurst } from '../components/fx/ParticleBurst';
import { ceremonyEnter, ceremonySpring, ceremonyTiming, useAfter } from '../components/ceremony/motion';
import { useStatusStore } from '../store/statusStore';
import { useIdentityStore } from '../store/identityStore';
import { usePeopleStore } from '../store/peopleStore';
import { teamEffects } from '../systems/team/teamEngine';
import { outfitById, pieceFor, styleScore, wearable } from '../systems/look/style';
import { ArtistPortrait } from '../components/look/ArtistPortrait';
import { MomentTakeover } from '../components/ceremony/Moment';
import { Arrivals } from '../components/ceremony/Arrivals';

const LOOKS: { id: CarpetLook; label: string; blurb: string; icon: string }[] = [
  { id: 'classic', label: 'Classic', blurb: 'Timeless. Safe.', icon: 'shirt' },
  { id: 'daring', label: 'Daring', blurb: 'Best dressed or a meme.', icon: 'flame' },
  { id: 'statement', label: 'Statement', blurb: 'Say something with it.', icon: 'megaphone' },
];

const SPEECHES: { id: SpeechKind; label: string }[] = [
  { id: 'fans', label: 'Thank the fans who found you first' },
  { id: 'family', label: 'Thank your family, by name' },
  { id: 'real', label: 'Put the paper away. Say something real.' },
  { id: 'rival', label: 'Thank everyone… and mention your rival' },
];

const REACTIONS: { id: LossReaction; label: string }[] = [
  { id: 'clap', label: 'Stand and clap' },
  { id: 'side-eye', label: 'Let the camera catch your face' },
  { id: 'storm', label: 'Walk up there and take the mic' },
];

/** Award season: the campaign before, and the night itself, envelope by envelope. */
export default function AwardsModal() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const awards = useCalendarStore((s) => s.awards);
  const [step, setStep] = useState(0); // 0 carpet, 1..n categories, n+1 done
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [lines, setLines] = useState<Record<string, string>>({});
  /** Wins whose full-screen moment the player has had. */
  const [cheered, setCheered] = useState<Record<string, boolean>>({});
  const [carpetLine, setCarpetLine] = useState<string | null>(null);
  // Tonight's outfit: what they wear now (null lets the wardrobe pick for the era).
  const [fit, setFit] = useState<string | null>(() => useStatusStore.getState().wearing);
  /** The night opens on the arrivals, before the artist's own carpet. */
  const [arrived, setArrived] = useState(false);
  if (!player) return null;

  if (!awards || awards.resolved) {
    return (
      <Screen scroll tint={COLORS.gold}>
        <ScreenHeader eyebrow="THE MERIDIANS" title="Award season" accent={COLORS.gold} right={<Orb3D size={52} color={COLORS.gold} icon="trophy" />} />
        <Text variant="body" muted center>
          {`Nominations are announced every ${monthOfYear(CALENDAR.nominations)}. ${weeksUntil(week, CALENDAR.nominations)} months to go.`}
        </Text>
      </Screen>
    );
  }

  const mine = awards.nominations.filter((n) => n.nominees.some((x) => x.isPlayer));
  const tonight = awardNightTonight();

  // ─── Before the night: the campaign ───
  if (!tonight) {
    const spends = [10_000, 50_000, 200_000].map((n) => Math.round(Math.min(n, Math.max(5_000, player.money * 0.25)) / 1000) * 1000);
    const unique = [...new Set(spends)];
    return (
      <Screen scroll tint={COLORS.gold}>
        <ScreenHeader
          eyebrow={awards.show.toUpperCase()}
          title={`${mine.length} nomination${mine.length === 1 ? '' : 's'}`}
          subtitle={`Award night is in ${weeksUntil(week, CALENDAR.awards)} month${weeksUntil(week, CALENDAR.awards) === 1 ? '' : 's'}.`}
          accent={COLORS.gold}
          right={<Orb3D size={52} color={COLORS.gold} icon="ribbon" />}
        />
        {mine.map((n) => (
          <NominationCard key={n.category} nom={n} />
        ))}
        <RuleLabel color={COLORS.gold}>FOR YOUR CONSIDERATION</RuleLabel>
        <Text variant="caption" muted center style={styles.lead}>
          {`Ads, screenings, dinners with voters. Spent so far: ${formatMoney(awards.campaign)} (+${campaignBonus(awards.campaign).toFixed(1)} with voters).`}
        </Text>
        <Grid columns={unique.length} gap={SPACING.sm}>
          {unique.map((amount) => (
            <Button
              key={amount}
              label={formatMoney(amount)}
              variant="secondary"
              disabled={player.money < amount}
              onPress={() => {
                if (runAwardsCampaign(amount)) saveProgress();
              }}
            />
          ))}
        </Grid>
      </Screen>
    );
  }

  // ─── The night ───
  const results = awards.results ?? [];
  const order: Nomination[] = [
    ...mine.filter((n) => n.category !== 'artist-of-the-year'),
    ...awards.nominations.filter((n) => n.category === 'artist-of-the-year'),
  ];
  const done = step > order.length;

  const finish = () => {
    applyAwardResults(true);
    saveProgress();
    router.back();
  };

  if (step === 0 && !arrived) {
    return (
      <Arrivals awards={awards} playerName={player.artistName} onContinue={() => setArrived(true)} onLeave={() => router.back()} />
    );
  }

  if (step === 0) {
    return (
      <Screen scroll tint={COLORS.gold}>
        <ScreenHeader eyebrow="TONIGHT" title={awards.show} subtitle="The red carpet first. Every camera is pointed at you." accent={COLORS.gold} right={<Orb3D size={52} color={COLORS.gold} icon="camera" />} />
        <CarpetPortrait fitId={carpetLine ? null : fit} />
        {carpetLine ? (
          <>
            <Card accent={COLORS.gold}>
              <Text variant="body">{carpetLine}</Text>
            </Card>
            <Button
              label="Go inside"
              icon="arrow-forward"
              variant="gold"
              size="lg"
              fullWidth
              onPress={() => {
                rollAwardNight();
                saveProgress();
                setStep(1);
              }}
            />
          </>
        ) : (
          <>
            <WardrobePick value={fit} onChange={setFit} />
            <Grid columns={3} gap={SPACING.sm}>
            {LOOKS.map((l) => (
              <Card key={l.id} accent={COLORS.gold} onPress={() => setCarpetLine(walkRedCarpet(l.id, fit))}>
                <View style={styles.center}>
                  <Tile3D icon={l.icon} color={COLORS.gold} size={44} />
                  <Text variant="subheading" center style={styles.small}>
                    {l.label}
                  </Text>
                  <Text variant="caption" muted center style={styles.small}>
                    {l.blurb}
                  </Text>
                </View>
              </Card>
            ))}
            </Grid>
          </>
        )}
      </Screen>
    );
  }

  if (done) {
    const wins = results.filter((r) => r.playerWon);
    const shareWin = (r: AwardResult) =>
      awardCard(usePlayerStore.getState().player?.artistName ?? '', { year: awards.year, category: r.category, label: r.label, won: true, work: r.winner.work });
    return (
      <Screen scroll tint={COLORS.gold}>
        <ScreenHeader
          eyebrow="THE NIGHT IS OVER"
          title={wins.length > 0 ? `${wins.length} win${wins.length > 1 ? 's' : ''}` : 'No wins tonight'}
          accent={COLORS.gold}
          right={<Orb3D size={52} color={COLORS.gold} icon={wins.length > 0 ? 'trophy' : 'moon'} />}
        />
        {results
          .filter((r) => r.playerNominated || r.category === 'artist-of-the-year')
          .map((r) => {
            const row = (
              <View style={styles.resultRow}>
                <Ionicons name={r.playerWon ? 'trophy' : 'ellipse-outline'} size={16} color={r.playerWon ? COLORS.gold : COLORS.textMuted} />
                <Text variant="body" style={styles.flex}>
                  {r.label}
                </Text>
                <Text variant="caption" color={r.playerWon ? COLORS.gold : COLORS.textSecondary}>
                  {r.winner.name}
                </Text>
                {r.playerWon ? <Ionicons name="share-social-outline" size={15} color={COLORS.gold} /> : null}
              </View>
            );
            // A win can be sent as a picture.
            return r.playerWon ? (
              <PressableScale key={r.category} onPress={() => openShareCard(shareWin(r))}>
                {row}
              </PressableScale>
            ) : (
              <View key={r.category}>{row}</View>
            );
          })}
        {wins.length > 0 ? (
          <Button label="Share the trophy" icon="share-social" variant="secondary" fullWidth onPress={() => openShareCard(shareWin(wins.find((w) => w.category === 'artist-of-the-year') ?? wins[0]))} style={styles.gap} />
        ) : null}
        <Button label="Back Home" variant="gold" size="lg" fullWidth onPress={finish} style={styles.gap} />
      </Screen>
    );
  }

  const nom = order[step - 1];
  const result: AwardResult | undefined = results.find((r) => r.category === nom.category);
  const isOpen = !!opened[nom.category];
  const playerIn = nom.nominees.some((x) => x.isPlayer);
  const next = () => setStep(step + 1);
  // A win takes the whole screen first: the artist, the trophy, the category.
  const winMoment = isOpen && !!result?.playerWon && !cheered[nom.category];

  return (
    <View style={styles.flex}>
    <Screen scroll tint={COLORS.gold}>
      <ScreenHeader eyebrow={`${awards.show.toUpperCase()} · ${step} OF ${order.length}`} title={nom.label} accent={COLORS.gold} right={<Orb3D size={52} color={COLORS.gold} icon="trophy" />} />
      <Text variant="label" muted center>
        THE NOMINEES ARE
      </Text>
      <View style={styles.nominees}>
        {nom.nominees.map((n) => {
          const won = isOpen && result?.winner.name === n.name;
          return (
            <View
              key={n.name}
              style={[
                styles.nominee,
                n.isPlayer && { borderColor: withAlpha(COLORS.primary, 0.6) },
                won && { borderColor: COLORS.gold, backgroundColor: withAlpha(COLORS.gold, 0.16) },
              ]}
            >
              {n.isPlayer ? <ArtistPortrait size={34} style={styles.nomineeFace} /> : null}
              <Text variant="subheading" color={won ? COLORS.gold : n.isPlayer ? COLORS.text : COLORS.textSecondary}>
                {n.isPlayer ? `${n.name} (you)` : n.name}
              </Text>
              {n.work ? (
                <Text variant="caption" muted>
                  {`"${n.work}"`}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {!isOpen ? (
        <Button
          label="Open the envelope"
          icon="mail-open"
          variant="gold"
          size="lg"
          fullWidth
          onPress={() => setOpened({ ...opened, [nom.category]: true })}
        />
      ) : result ? (
        <>
          <WinnerReveal key={nom.category} won={result.playerWon} name={result.winner.isPlayer ? 'YOU.' : result.winner.name} />
          {lines[nom.category] ? (
            <>
              <Card>
                <Text variant="body">{lines[nom.category]}</Text>
              </Card>
              <Button label="Next" icon="arrow-forward" variant="gold" fullWidth onPress={next} />
            </>
          ) : result.playerWon ? (
            SPEECHES.map((s) => (
              <Button
                key={s.id}
                label={s.label}
                variant="secondary"
                fullWidth
                style={styles.gap}
                onPress={() => setLines({ ...lines, [nom.category]: giveSpeech(s.id, nom.label) })}
              />
            ))
          ) : playerIn ? (
            REACTIONS.map((r) => (
              <Button
                key={r.id}
                label={r.label}
                variant={r.id === 'storm' ? 'danger' : 'secondary'}
                fullWidth
                style={styles.gap}
                onPress={() => setLines({ ...lines, [nom.category]: reactToLoss(r.id, result.winner.name, nom.label) })}
              />
            ))
          ) : (
            <Button label="Next" icon="arrow-forward" variant="gold" fullWidth onPress={next} />
          )}
        </>
      ) : null}
    </Screen>
    {winMoment ? (
      <MomentTakeover
        eyebrow={awards.show.toUpperCase()}
        stamp="WINNER"
        title={nom.label}
        subtitle={result?.winner.work ? `“${result.winner.work}”` : undefined}
        line="They called your name. The room is on its feet."
        color={COLORS.gold}
        cta="Take the stage"
        onDone={() => setCheered({ ...cheered, [nom.category]: true })}
      />
    ) : null}
    </View>
  );
}

/** The envelope: a beat of silence, the card, then the name lands. A win gets confetti. */
function WinnerReveal({ won, name }: { won: boolean; name: string }) {
  const { width } = useWindowDimensions();
  const s = useSharedValue(1.7);
  const o = useSharedValue(0);
  const landed = useAfter(1050);
  useEffect(() => {
    s.value = ceremonySpring(1, 900, { damping: 10, stiffness: 210 });
    o.value = ceremonyTiming(1, 160, 900);
  }, [s, o]);
  const nameStyle = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  return (
    <Animated.View entering={ceremonyEnter(ZoomIn.delay(250).springify().damping(14))}>
      <View style={styles.winner}>
        <LinearGradient colors={won ? GRADIENTS.gold : GRADIENTS.dark} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {won ? (
          <View style={styles.winnerFace}>
            <ArtistPortrait size={64} />
          </View>
        ) : null}
        <Text variant="label" center color={won ? '#3A2600' : COLORS.textSecondary}>
          AND THE MERIDIAN GOES TO
        </Text>
        <Animated.View style={nameStyle}>
          <Text variant="title" center color={won ? '#2A1A00' : COLORS.text} style={styles.small}>
            {name}
          </Text>
        </Animated.View>
      </View>
      {won && landed && CEREMONY_MOTION ? <ParticleBurst ceremony playKey={name} x={width / 2 - SPACING.lg} y={70} spread={width * 0.45} /> : null}
    </Animated.View>
  );
}

/** What the wardrobe says about tonight's outfit choice. */
function useCarpetRead(fitId: string | null) {
  const owned = useStatusStore((s) => s.owned);
  const aesthetic = useIdentityStore((s) => s.eras.find((e) => e.id === s.currentEraId)?.aesthetic ?? null);
  const people = usePeopleStore((s) => s.people);
  return styleScore({ owned: owned.map((o) => o.itemId), aesthetic, stylist: teamEffects(people).carpetEdge > 0, wearing: fitId });
}

/** The artist on the carpet: their face in this era's look, and what they're wearing. */
function CarpetPortrait({ fitId }: { fitId: string | null }) {
  const { width } = useWindowDimensions();
  const gender = usePlayerStore((s) => s.player?.gender ?? 'female');
  const read = useCarpetRead(fitId);
  const w = Math.min(150, width * 0.38);
  return (
    <View style={styles.carpet}>
      <View style={styles.carpetFrame}>
        <ArtistPortrait size={w} height={Math.round(w * 1.25)} shape="rounded" radius={18} color={COLORS.gold} />
      </View>
      <Text variant="caption" muted center style={styles.small}>
        {read.fit ? `Wearing ${pieceFor(read.fit, gender)}` : 'Nothing from your wardrobe: a borrowed look tonight'}
      </Text>
      <Text variant="label" color={COLORS.gold} center style={styles.small}>
        {`STYLE ${read.score} · ${read.label.toUpperCase()}`}
      </Text>
    </View>
  );
}

/** Pick tonight's outfit from what the artist owns. */
function WardrobePick({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const owned = useStatusStore((s) => s.owned);
  const pieces = owned.map((o) => outfitById(o.itemId)).filter((o): o is NonNullable<typeof o> => !!o && wearable(o));
  if (pieces.length === 0) {
    return (
      <Text variant="caption" muted center style={styles.lead}>
        Your wardrobe is empty. Clothes from Profile · Edit Profile change how the carpet goes.
      </Text>
    );
  }
  const chips: { id: string | null; label: string }[] = [{ id: null, label: 'Stylist’s pick' }, ...pieces.map((o) => ({ id: o.id, label: o.name }))];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fits}>
      {chips.map((c) => {
        const on = value === c.id;
        return (
          <PressableScale key={c.id ?? 'auto'} onPress={() => onChange(c.id)} scaleTo={0.95} style={[styles.fit, on && styles.fitOn]}>
            <Text variant="caption" weight="semibold" color={on ? '#2A1A00' : COLORS.textSecondary}>
              {c.label}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

function NominationCard({ nom }: { nom: Nomination }) {
  const me = nom.nominees.find((x) => x.isPlayer);
  return (
    <Card accent={COLORS.gold}>
      <Text variant="label" color={COLORS.gold}>
        {nom.label.toUpperCase()}
      </Text>
      {me?.work ? (
        <Text variant="subheading" style={styles.small}>
          {`"${me.work}"`}
        </Text>
      ) : null}
      <Text variant="caption" muted style={styles.small}>
        {`Against ${nom.nominees
          .filter((x) => !x.isPlayer)
          .map((x) => x.name)
          .join(', ')}`}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  lead: { marginBottom: SPACING.md },
  small: { marginTop: 4, lineHeight: 18 },
  gap: { marginTop: SPACING.sm },
  nominees: { gap: SPACING.sm, marginVertical: SPACING.md },
  nominee: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.base,
    alignItems: 'center',
  },
  winner: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    overflow: 'hidden',
    marginVertical: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.sm },
  carpet: { alignItems: 'center', marginBottom: SPACING.md },
  nomineeFace: { marginBottom: 6 },
  winnerFace: { alignSelf: 'center', marginBottom: SPACING.sm, borderRadius: 32, borderWidth: 2, borderColor: 'rgba(42,26,0,0.35)' },
  carpetFrame: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: withAlpha(COLORS.gold, 0.35),
    boxShadow: '0px 14px 28px rgba(0,0,0,0.5)',
  },
  fits: { gap: SPACING.sm, paddingBottom: SPACING.md, paddingHorizontal: 2 },
  fit: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  fitOn: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
});
