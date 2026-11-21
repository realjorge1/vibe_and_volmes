import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { STARTER_TRAITS, STARTER_TRAIT_COUNT } from '../../data/identity/traits';
import { AUTO_PICK_WEEK, choosePersonality, compatible } from '../../systems/identity/personality';
import { saveProgress } from '../../systems/persistence';
import { useGameStore } from '../../store/gameStore';
import { COLORS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Grid } from '../ui/Grid';
import { RuleLabel } from '../ui/RuleLabel';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { PressableScale } from '../ui/PressableScale';
import { Tile3D } from '../fx/Tile3D';

/**
 * "Who are you, really?": the two starter traits, picked after the first
 * week instead of during onboarding. Shown on the You screen until chosen.
 */
export function TraitPicker() {
  const week = useGameStore((s) => s.week);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggle = (id: string) => {
    setError(null);
    setPicked((cur) =>
      cur.includes(id) ? cur.filter((t) => t !== id) : cur.length >= STARTER_TRAIT_COUNT ? [...cur.slice(1), id] : [...cur, id]
    );
  };

  const confirm = () => {
    const r = choosePersonality(picked);
    if (r.ok) saveProgress();
    else setError(r.reason);
  };

  const clash = picked.length === STARTER_TRAIT_COUNT && !compatible(picked, []);
  const left = Math.max(0, AUTO_PICK_WEEK - week);

  return (
    <View>
      <RuleLabel color={'#A08BFF'}>WHO ARE YOU, REALLY?</RuleLabel>
      <Text variant="caption" muted center style={styles.lead}>
        {`Pick ${STARTER_TRAIT_COUNT}. They open choices only you would make, bend your luck and shape what you want. ${
          left > 0 ? `Decide within ${left} month${left === 1 ? '' : 's'}, or people will decide for you.` : 'Decide now, or people will decide for you.'
        }`}
      </Text>
      <Grid columns={2} gap={SPACING.sm}>
        {STARTER_TRAITS.map((t) => {
          const on = picked.includes(t.id);
          return (
            <PressableScale
              key={t.id}
              onPress={() => toggle(t.id)}
              scaleTo={0.97}
              style={[styles.trait, on && { borderColor: withAlpha(t.color, 0.85), backgroundColor: withAlpha(t.color, 0.12) }]}
            >
              <View style={styles.head}>
                <Tile3D icon={t.icon} color={t.color} size={28} />
                <Text variant="subheading" color={on ? t.color : COLORS.text} numberOfLines={1} style={styles.flex}>
                  {t.label}
                </Text>
              </View>
              <Text variant="caption" muted numberOfLines={3} style={styles.blurb}>
                {t.blurb}
              </Text>
            </PressableScale>
          );
        })}
      </Grid>
      {clash || error ? (
        <Text variant="caption" color={COLORS.warning} center style={styles.lead}>
          {error ?? 'Those two don’t go together.'}
        </Text>
      ) : null}
      <Button
        label={picked.length === STARTER_TRAIT_COUNT ? 'This is who I am' : `Pick ${STARTER_TRAIT_COUNT - picked.length} more`}
        icon="sparkles"
        variant="brand"
        fullWidth
        disabled={picked.length !== STARTER_TRAIT_COUNT || clash}
        onPress={confirm}
        style={styles.cta}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  lead: { marginBottom: SPACING.md, lineHeight: 18 },
  trait: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  blurb: { marginTop: 4, lineHeight: 16 },
  cta: { marginTop: SPACING.md },
});
