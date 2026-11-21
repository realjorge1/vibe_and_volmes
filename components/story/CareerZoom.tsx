import { shortDate } from '../../utils/formatters';
import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { usePlayerStore } from '../../store/playerStore';
import { useGameStore } from '../../store/gameStore';
import { openShareCard } from '../../store/shareStore';
import { enhanceDocumentary, enhanceBiography, enhanceTopMoments } from '../../ai';
import { buildDossier, buildBiography, buildTopMoments } from '../../systems/legacy';
import { careerCard } from '../../systems/share/shareCards';
import { ageAtWeek } from '../../systems/life/age';
import { saveProgress } from '../../systems/persistence';
import { getCultureBias } from '../../systems/culture/cultureEngine';
import { COLORS, SPACING } from '../../constants/theme';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { ListGroup } from '../ui/ListGroup';
import { RuleLabel } from '../ui/RuleLabel';
import { Text } from '../ui/Typography';
import { LooksStrip } from '../look/LooksStrip';

/**
 * Story · The career: the legacy score and what it's made of, who the world
 * thinks you are, the era you live in, the legendary moments, the biography
 * and the documentary. Sharing the story and retiring live here too.
 */
export function CareerZoom() {
  const router = useRouter();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const [confirmRetire, setConfirmRetire] = useState(false);

  // One projection on open (pure over the current career).
  const dossier = useMemo(() => (player ? buildDossier(null) : null), [player]);
  const culture = useMemo(() => getCultureBias(), []);
  const bio = useMemo(() => (dossier ? buildBiography(dossier) : null), [dossier]);
  const top = useMemo(() => (dossier ? buildTopMoments(dossier) : null), [dossier]);

  // AI decorator: richer prose when a cloud model is on; the offline text shows first and stays the truth.
  const [doc, setDoc] = useState<string[] | null>(null);
  const [bioParas, setBioParas] = useState<string[] | null>(null);
  const [topParas, setTopParas] = useState<string[] | null>(null);
  useEffect(() => {
    if (!dossier || !bio || !top) return;
    let alive = true;
    enhanceDocumentary(dossier.documentary, week)
      .then((p) => alive && p !== dossier.documentary && setDoc(p))
      .catch(() => {});
    enhanceBiography(bio.paragraphs, week)
      .then((p) => alive && p !== bio.paragraphs && setBioParas(p))
      .catch(() => {});
    enhanceTopMoments(top.paragraphs, week)
      .then((p) => alive && p !== top.paragraphs && setTopParas(p))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [dossier, bio, top, week]);

  if (!player || !dossier) {
    return (
      <Text variant="body" muted center>
        No career to chronicle yet.
      </Text>
    );
  }

  const L = dossier.legacy;
  const comp = (label: string, v: number, max: number) => (
    <View style={styles.compRow} key={label}>
      <Text variant="caption" muted style={styles.compLabel}>
        {label}
      </Text>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.min(100, (v / max) * 100)}%` }]} />
      </View>
      <Text variant="caption" style={styles.compVal}>
        {v}
      </Text>
    </View>
  );

  const retire = () => {
    // Retiring is an ending like any other: it goes through the end screen.
    const p = usePlayerStore.getState().player;
    if (!p) return;
    useGameStore.getState().setEnding({ id: 'retirement', week, age: ageAtWeek(p.startAge, week) });
    saveProgress();
    router.replace('/ending');
  };

  return (
    <View>
      <Card accent={COLORS.gold}>
        <View style={styles.legacyHead}>
          <View style={styles.flex}>
            <Text variant="label" muted>
              {`LEGACY · ${L.tier.toUpperCase()}`}
            </Text>
            <Text variant="title" color={COLORS.gold}>
              {`${L.total} / 1000`}
            </Text>
          </View>
          <View style={styles.right}>
            <Text variant="subheading">{dossier.identity.title}</Text>
            <Text variant="caption" muted>
              {`${dossier.identity.confidence}% certain`}
            </Text>
          </View>
        </View>
        <View style={styles.gap}>
          {comp('Fame', L.fameComponent, 260)}
          {comp('Longevity', L.longevityComponent, 240)}
          {comp('Influence', L.influenceComponent, 220)}
          {comp('Artistry', L.artistryComponent, 160)}
          {comp('Notoriety', L.notorietyComponent, 120)}
        </View>
      </Card>

      <Text variant="body" muted center style={styles.blurb}>
        {dossier.identity.blurb}
      </Text>

      {/* Every look the artist has had: the face as picked, then each era's. */}
      <RuleLabel color={COLORS.secondary}>THE LOOKS</RuleLabel>
      <LooksStrip />

      <RuleLabel color={COLORS.accent}>THE WORLD RIGHT NOW</RuleLabel>
      <Text variant="subheading" center>
        {culture.eraLabel}
      </Text>
      <Text variant="caption" muted center style={styles.small}>
        {`Your ${dossier.genre} · heat ${culture.playerGenreHeat} · ${culture.playerGenreTrend} · ${dossier.erasLived.length} era${dossier.erasLived.length === 1 ? '' : 's'} lived`}
      </Text>

      <RuleLabel color={COLORS.gold}>LEGENDARY MOMENTS</RuleLabel>
      <ListGroup>
        {dossier.moments.map((m) => (
          <View key={m.id} style={styles.momentRow}>
            <Text variant="caption" color={COLORS.accent} style={styles.wk}>
              {shortDate(m.week)}
            </Text>
            <View style={styles.flex}>
              <Text variant="body">{m.headline}</Text>
              <Text variant="caption" muted>
                {m.detail}
              </Text>
            </View>
          </View>
        ))}
      </ListGroup>

      <RuleLabel color={COLORS.gold}>TOP MOMENTS</RuleLabel>
      <ListGroup>
        {(topParas ?? top?.paragraphs ?? []).map((p, i) => (
          <View key={i} style={styles.momentRow}>
            <Text variant="caption" color={COLORS.accent} style={styles.wk}>
              {`#${i + 1}`}
            </Text>
            <Text variant="body" style={styles.flex}>
              {p}
            </Text>
          </View>
        ))}
      </ListGroup>

      <RuleLabel>BIOGRAPHY</RuleLabel>
      {(bioParas ?? bio?.paragraphs ?? []).map((p, i) => (
        <Text key={i} variant="body" style={styles.docPara}>
          {p}
        </Text>
      ))}

      <RuleLabel>THE DOCUMENTARY</RuleLabel>
      {(doc ?? dossier.documentary).map((p, i) => (
        <Text key={i} variant="body" style={styles.docPara}>
          {p}
        </Text>
      ))}

      <Button label="Share your story" icon="share-social" variant="secondary" fullWidth onPress={() => openShareCard(careerCard(dossier))} style={styles.section} />

      {!confirmRetire ? (
        <Button label="Retire this artist" variant="ghost" fullWidth onPress={() => setConfirmRetire(true)} style={styles.gap} />
      ) : (
        <Card>
          <Text variant="body">Retiring ends this career for good. Your legacy carries forward; this artist does not. Sure?</Text>
          <View style={styles.confirmRow}>
            <Button label="Cancel" variant="ghost" onPress={() => setConfirmRetire(false)} style={styles.flex} />
            <Button label="Retire" onPress={retire} style={styles.flex} />
          </View>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginTop: SPACING.sm },
  small: { marginTop: 3 },
  section: { marginTop: SPACING.lg },
  blurb: { marginTop: SPACING.sm, lineHeight: 21, paddingHorizontal: SPACING.sm },
  legacyHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  right: { alignItems: 'flex-end', maxWidth: '50%' },
  compRow: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm },
  compLabel: { width: 78 },
  compVal: { width: 34, textAlign: 'right' },
  barTrack: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.surface3,
    borderRadius: 3,
    marginHorizontal: SPACING.sm,
    overflow: 'hidden',
  },
  barFill: { height: 6, backgroundColor: COLORS.accent, borderRadius: 3 },
  momentRow: { flexDirection: 'row', gap: SPACING.sm, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2 },
  wk: { width: 40 },
  docPara: { marginBottom: SPACING.md, lineHeight: 21 },
  confirmRow: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.md },
});
