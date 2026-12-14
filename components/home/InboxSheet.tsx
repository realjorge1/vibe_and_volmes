import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import type { DeckAlert } from '../../hooks/useDeckAlerts';
import type { ActiveWant } from '../../types/identity';
import { weeksLeft } from '../../systems/identity/wantsEngine';
import { COLORS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Sheet } from '../kit/Bits';
import { ActionRow } from '../kit/ActionRow';
import { SectionHeader } from '../kit/SectionHeader';

interface Props {
  visible: boolean;
  onClose: () => void;
  alerts: DeckAlert[];
  wants: ActiveWant[];
  week: number;
}

/**
 * Behind the bell: everything that wants the artist outside this month's
 * decisions (a show tonight, award night, offers, a controversy), and the
 * wants and fears on the clock.
 */
export function InboxSheet({ visible, onClose, alerts, wants, week }: Props) {
  const router = useRouter();
  const go = (fn: () => void) => {
    onClose();
    fn();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Needs you">
      {alerts.length === 0 ? (
        <Text variant="body" color={COLORS.textSecondary} style={styles.empty}>
          Nothing waiting on you right now. This month’s decisions are on Home.
        </Text>
      ) : (
        alerts.map((a) => (
          <ActionRow key={a.id} icon={a.icon} color={a.tone} iconStyle="tile" title={a.title} sub={a.sub} onPress={() => go(a.onPress)} />
        ))
      )}
      {wants.length > 0 ? (
        <View>
          <SectionHeader title="Wants & fears" meta={`${wants.length}`} style={styles.head} />
          {wants.map((w) => {
            const left = weeksLeft(w, week);
            const fear = w.kind === 'fear';
            return (
              <ActionRow
                key={w.uid}
                icon={w.icon}
                color={fear ? COLORS.negative : COLORS.positive}
                iconStyle="circle"
                title={w.text}
                sub={`${fear ? 'Fear' : 'Want'} · ${left === 0 ? 'this month' : `${left} month${left === 1 ? '' : 's'} left`}`}
                onPress={() => go(() => router.push('/profile'))}
              />
            );
          })}
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: SPACING.md, paddingHorizontal: SPACING.xs },
  head: { marginTop: SPACING.md },
});
