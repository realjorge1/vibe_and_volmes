import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import type { EventHistoryEntry } from '../../types/events';
import { isNoteEntry } from '../../store/gameStore';
import { COLORS, FONTS, RADIUS, SPACING, withAlpha } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Sheet } from '../kit/Bits';
import { Icon } from '../kit/Icon';
import { Button } from '../ui/Button';

/**
 * What happened this month, read in one place.
 *
 * The decisions the artist made are at the top, because those were theirs.
 * Under them is everything the month did on its own: the sim's notes, and
 * the small unasked-for things — the shower, the toilet phone, the cat.
 *
 * Those small ones are deliberately a list and not a stack of cards. There
 * are hundreds of them and they are meant to be read fast and swiped past;
 * a popup each would be hundreds of interruptions in a career.
 */

/** The shape of a life a flash event came from, as an icon. */
const KIND_ICON: Record<string, string> = {
  home: 'home',
  body: 'fitness',
  money: 'cash',
  street: 'car-sport',
  phone: 'phone-portrait',
  food: 'restaurant',
  animals: 'paw',
  strangers: 'people',
  family: 'heart',
  city: 'business',
  studio: 'mic',
  fame: 'star',
  absurd: 'help-circle',
};

const TONE_COLOR: Record<string, string> = {
  good: COLORS.positive,
  bad: COLORS.negative,
  odd: COLORS.primaryLight,
};

interface Props {
  visible: boolean;
  onClose: () => void;
  entries: EventHistoryEntry[];
  /** What the month did to the two numbers people watch. */
  fansDelta: number;
  moneyDelta: number;
  fansText: (n: number) => string;
  moneyText: (n: number) => string;
}

export function MonthRecap({ visible, onClose, entries, fansDelta, moneyDelta, fansText, moneyText }: Props) {
  const { decisions, world, life, vibe } = useMemo(() => split(entries), [entries]);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="This month"
      footer={<Button label="Done" variant="brand" size="lg" fullWidth onPress={onClose} />}
    >
      <View style={styles.totals}>
        <Total label="Fans" value={signed(fansDelta, fansText)} up={fansDelta >= 0} />
        <Total label="Money" value={signed(moneyDelta, moneyText)} up={moneyDelta >= 0} />
      </View>

      {vibe ? (
        <View style={styles.vibe}>
          <Icon name="sparkles" size={15} color={COLORS.primaryLight} />
          <Text variant="body" weight="semibold" style={styles.vibeText}>
            {vibe}
          </Text>
        </View>
      ) : null}

      {decisions.length > 0 ? (
        <Group title="What you decided">
          {decisions.map((e, i) => (
            <Line key={`${e.eventId}-${i}`} entry={e} accent={COLORS.primaryLight} icon="albums" />
          ))}
        </Group>
      ) : null}

      {world.length > 0 ? (
        <Group title="What the world did">
          {world.map((e, i) => (
            <Line key={`${e.eventId}-w${i}`} entry={e} accent={COLORS.accent} icon="globe" />
          ))}
        </Group>
      ) : null}

      {life.length > 0 ? (
        <Group title="And also, this month">
          {life.map((e, i) => (
            <Line
              key={`${e.eventId}-l${i}`}
              entry={e}
              accent={TONE_COLOR[e.tone ?? 'odd'] ?? COLORS.primaryLight}
              icon={KIND_ICON[e.kind ?? ''] ?? 'ellipse'}
            />
          ))}
        </Group>
      ) : null}

      {entries.length === 0 ? (
        <Text variant="body" color={COLORS.textSecondary} style={styles.empty}>
          A quiet month. Nothing happened to you that you did not do yourself.
        </Text>
      ) : null}
    </Sheet>
  );
}

function signed(n: number, fmt: (v: number) => string): string {
  if (!n) return '—';
  return `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}`;
}

function Total({ label, value, up }: { label: string; value: string; up: boolean }) {
  const color = value === '—' ? COLORS.textSecondary : up ? COLORS.positive : COLORS.negative;
  return (
    <View style={styles.total}>
      <Text variant="caption" color={COLORS.textSecondary}>
        {label}
      </Text>
      <Text style={[styles.totalValue, { color }]}>{value}</Text>
    </View>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

function Line({ entry, accent, icon }: { entry: EventHistoryEntry; accent: string; icon: string }) {
  return (
    <View style={styles.line}>
      <View style={[styles.dot, { backgroundColor: withAlpha(accent, 0.16) }]}>
        <Icon name={icon} size={15} color={accent} />
      </View>
      <View style={styles.lineBody}>
        <Text variant="body" style={styles.lineText}>
          {entry.flavorText}
        </Text>
        {entry.effects && entry.effects.length > 0 ? (
          <View style={styles.chips}>
            {entry.effects.map((chip) => {
              const up = chip.includes('+');
              const color = up ? COLORS.positive : chip.includes('−') ? COLORS.negative : COLORS.textSecondary;
              return (
                <View key={chip} style={[styles.chip, { backgroundColor: withAlpha(color, 0.12), borderColor: withAlpha(color, 0.3) }]}>
                  <Text variant="caption" weight="semibold" color={color}>
                    {chip}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** The one line the vibe layer is allowed to say out loud. */
const VIBE_LINE = 'This month you were:';

/** Decisions, the sim's own notes, the month's small weather, and who you were. */
function split(entries: EventHistoryEntry[]) {
  const decisions: EventHistoryEntry[] = [];
  const world: EventHistoryEntry[] = [];
  const life: EventHistoryEntry[] = [];
  let vibe: string | null = null;
  for (const e of entries) {
    if (e.flavorText.startsWith(VIBE_LINE)) vibe = e.flavorText;
    else if (e.choiceId === 'flash') life.push(e);
    else if (isNoteEntry(e)) world.push(e);
    else decisions.push(e);
  }
  return { decisions, world, life, vibe };
}

const styles = StyleSheet.create({
  totals: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  total: {
    flex: 1,
    gap: 2,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  totalValue: { fontFamily: FONTS.families.display['700'], fontSize: 20, lineHeight: 25 },
  group: { marginTop: SPACING.sm, marginBottom: SPACING.md },
  groupTitle: {
    fontFamily: FONTS.families.body['600'],
    fontSize: 11,
    letterSpacing: 1.1,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  line: { flexDirection: 'row', gap: SPACING.sm + 2, paddingVertical: SPACING.sm },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  lineBody: { flex: 1, gap: SPACING.xs },
  lineText: { lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  chip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  vibe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.lg,
    backgroundColor: withAlpha(COLORS.primary, 0.12),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: withAlpha(COLORS.primary, 0.3),
    marginBottom: SPACING.xs,
  },
  vibeText: { flex: 1 },
  empty: { paddingVertical: SPACING.md },
});
