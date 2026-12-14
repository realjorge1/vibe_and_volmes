import { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { TalkOutcome, TalkState } from '../types/talk';
import { usePlayerStore } from '../store/playerStore';
import { usePeopleStore } from '../store/peopleStore';
import { getScript } from '../data/talk/scripts';
import { beatOf, progressLabel, readyChoices, say } from '../systems/talk/talkEngine';
import { beginTalk, finishTalk } from '../systems/talk/talkActions';
import { fillPersonTokens } from '../systems/life/peopleEngine';
import { playReaction } from '../audio/sfx/sfx';
import { Page } from '../components/kit/Page';
import { Surface } from '../components/kit/Surface';
import { Text } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/kit/Icon';
import { TalkScene, TONE } from '../components/talk/TalkScene';
import { COLORS, FONTS, RADIUS, SPACING } from '../constants/theme';

/**
 * ONE CONVERSATION, START TO FINISH.
 *
 * The screen holds the conversation's state and nothing else: `talkEngine`
 * decides what happens when a line is said, `talkActions` pays it out when
 * the conversation ends. Backing out before the end costs the energy and
 * nothing more — which is the honest model of leaving a conversation early.
 */
export default function Talk() {
  const router = useRouter();
  const { person: personId, script: scriptId } = useLocalSearchParams<{ person?: string; script?: string }>();
  const player = usePlayerStore((s) => s.player);
  // Subscribed so the closing card shows the relationship as it now stands.
  const people = usePeopleStore((s) => s.people);

  const script = scriptId ? getScript(scriptId) : undefined;

  /** Opened once, on the first render that has everything it needs. */
  const [opened] = useState(() =>
    personId && scriptId ? beginTalk(personId, scriptId) : ({ ok: false, reason: 'Nobody to talk to' } as const)
  );
  const [state, setState] = useState<TalkState | null>(opened.ok ? opened.state : null);
  const [outcome, setOutcome] = useState<TalkOutcome | null>(null);
  const [effects, setEffects] = useState<string[]>([]);
  /** What they last said, kept so the closing card still shows the room. */
  const [lastLine, setLastLine] = useState<{ line: string; line2?: string } | null>(null);

  const person = useMemo(() => people.find((p) => p.id === personId) ?? null, [people, personId]);

  if (!player) return null;

  if (!opened.ok || !script || !person || !state) {
    return (
      <Page title="Talk" back>
        <Surface tone="flat" radius={RADIUS.lg} style={styles.card}>
          <Text style={styles.title}>Not right now.</Text>
          <Text style={styles.body}>{opened.ok ? 'That conversation isn’t there any more.' : opened.reason}</Text>
        </Surface>
        <Button label="Back" variant="ghost" fullWidth onPress={() => router.back()} style={styles.gap} />
      </Page>
    );
  }

  const beat = beatOf(script, state.beatId);
  const fill = (text: string) => fillPersonTokens(text, person, player.artistName);

  const choose = (choiceId: string) => {
    if (!beat) return;
    const next = say(script, state, choiceId);
    setState(next);
    if (next.done) {
      // Remember the last thing they said: the closing card keeps the room.
      setLastLine({ line: fill(beat.line), line2: beat.line2 ? fill(beat.line2) : undefined });
      const result = finishTalk(script, next);
      setOutcome(result.outcome);
      setEffects(result.effects);
      // Tier 2: a conversation is a real beat, not a stat tick, but it is
      // not a chart day either.
      playReaction(
        result.outcome.mood === 'good' ? 'good' : result.outcome.mood === 'bad' ? 'bad' : 'none',
        2
      );
    }
  };

  // ─── Over: the same room, with the read of how it went ───
  if (outcome) {
    const color = outcome.mood === 'good' ? COLORS.positive : outcome.mood === 'bad' ? COLORS.negative : COLORS.gold;
    return (
      <TalkScene
        person={person}
        place={script.place}
        progress={`${script.title} · done`}
        line={lastLine?.line ?? outcome.line}
        line2={lastLine?.line2}
        onClose={() => router.back()}
        footer={
          <>
            <Surface tone="deep" radius={RADIUS.lg} style={styles.outcome}>
              <Text style={[styles.outcomeLine, { color }]}>{outcome.line}</Text>
              <View style={styles.outcomeRow}>
                <Icon
                  name={outcome.affinity >= 0 ? 'heart' : 'heart-dislike'}
                  size={14}
                  color={color}
                />
                <Text style={[styles.outcomeDelta, { color }]}>
                  {`${outcome.affinity >= 0 ? '+' : '−'}${Math.abs(outcome.affinity)} with ${person.name}`}
                </Text>
                {outcome.leaning ? (
                  <Text style={[styles.leaning, { color: TONE[outcome.leaning].color }]}>
                    {`You were ${TONE[outcome.leaning].label.toLowerCase()}`}
                  </Text>
                ) : null}
              </View>
              {effects.map((e) => (
                <Text key={e} style={styles.effect}>
                  {e}
                </Text>
              ))}
            </Surface>
            <Button label="Leave it there" variant="brand" size="lg" fullWidth onPress={() => router.back()} />
          </>
        }
      />
    );
  }

  if (!beat) {
    // A script that points at a beat it does not have. Close it cleanly
    // rather than leaving the player in a room with nothing in it.
    return (
      <Page title={script.title} back>
        <Surface tone="flat" radius={RADIUS.lg} style={styles.card}>
          <Text style={styles.title}>The conversation ended there.</Text>
        </Surface>
        <Button label="Back" variant="ghost" fullWidth onPress={() => router.back()} style={styles.gap} />
      </Page>
    );
  }

  const choices = readyChoices(beat.choices, person, player.stats).map((c) => ({
    ...c,
    choice: { ...c.choice, label: fill(c.choice.label) },
  }));

  return (
    <TalkScene
      person={person}
      place={script.place}
      progress={progressLabel(script, state)}
      line={fill(beat.line)}
      line2={beat.line2 ? fill(beat.line2) : undefined}
      choices={choices}
      onChoose={choose}
      onClose={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  card: { padding: SPACING.lg, marginTop: SPACING.base },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 18, lineHeight: 24 },
  body: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 14, lineHeight: 21, marginTop: SPACING.sm },
  gap: { marginTop: SPACING.base },

  outcome: { padding: SPACING.base },
  outcomeLine: { fontFamily: FONTS.families.body['600'], fontSize: 15.5, lineHeight: 22 },
  outcomeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md, flexWrap: 'wrap' },
  outcomeDelta: { fontFamily: FONTS.families.body['800'], fontSize: 13, lineHeight: 18 },
  leaning: { fontFamily: FONTS.families.body['600'], fontSize: 12, lineHeight: 17 },
  effect: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 13, lineHeight: 19, marginTop: SPACING.sm },
});
