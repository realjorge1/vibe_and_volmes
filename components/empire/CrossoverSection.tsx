import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCrossoverStore } from '../../store/crossoverStore';
import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import { usePeopleStore } from '../../store/peopleStore';
import { BRANDS, HALFTIME, ROLE_TIERS } from '../../data/crossover/crossover';
import { acceptOffer, declineOffer } from '../../systems/crossover/crossoverTick';
import { staffOf } from '../../systems/team/teamEngine';
import { getFameLevelNumber } from '../../utils/statHelpers';
import { formatMoney } from '../../utils/formatters';
import type { CrossoverOffer } from '../../types/crossover';
import { SectionTitle } from '../ui/SectionTitle';
import { ListGroup } from '../ui/ListGroup';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { StatBar } from '../ui/StatBar';
import { Tile3D } from '../fx/Tile3D';
import { COLORS, SPACING } from '../../constants/theme';

const ICON = { brand: 'pricetag', role: 'film', halftime: 'american-football' } as const;
const COLOR = { brand: COLORS.gold, role: COLORS.accent, halftime: '#FF8A3D' } as const;

function title(o: CrossoverOffer): string {
  if (o.kind === 'brand') {
    const b = BRANDS.find((x) => x.id === o.brandId);
    return `${b?.name ?? 'A brand'} · ${b?.product ?? 'campaign'}`;
  }
  if (o.kind === 'role') return `${ROLE_TIERS.find((t) => t.tier === o.tier)?.label ?? 'Role'} in ${o.project}`;
  return 'The halftime show';
}

function detail(o: CrossoverOffer, week: number): string {
  const left = o.expiresWeek - week;
  const answer = left <= 0 ? 'answer this month' : `answer within ${left + 1} months`;
  if (o.kind === 'brand') return `${formatMoney(o.fee)} a month for ${o.weeks} months · ${answer}`;
  if (o.kind === 'role') return `${formatMoney(o.fee)} · ${o.weeks} month${o.weeks === 1 ? '' : 's'} filming · ${answer}`;
  return `${HALFTIME.name}, next month · ${answer}`;
}

/**
 * Empire · Business: the career outside music. Offers waiting on an answer,
 * the brand deals running, the role being filmed, and the acting record.
 */
export function CrossoverSection() {
  const offers = useCrossoverStore((s) => s.offers);
  const deals = useCrossoverStore((s) => s.deals);
  const filming = useCrossoverStore((s) => s.filming);
  const credits = useCrossoverStore((s) => s.credits);
  const cred = useCrossoverStore((s) => s.actingCred);
  const week = useGameStore((s) => s.week);
  const fans = usePlayerStore((s) => s.player?.stats.fans ?? 0);
  const hasAgent = usePeopleStore((s) => !!staffOf(s.people, 'agent'));
  const [msg, setMsg] = useState<string | null>(null);

  const active = deals.filter((d) => !d.dropped && d.startWeek <= week && week < d.endWeek);
  const fame = getFameLevelNumber(fans);
  const nothing = offers.length === 0 && active.length === 0 && !filming && credits.length === 0;
  if (nothing && fame < 4) return null;

  return (
    <View>
      <SectionTitle accent={COLORS.gold} meta={cred > 0 ? `ACTING CRED ${Math.round(cred)}` : undefined}>
        Outside Music
      </SectionTitle>

      {offers.length > 0 ? (
        <ListGroup>
          {offers.map((o) => (
            <View key={o.id} style={styles.offer}>
              <View style={styles.row}>
                <Tile3D icon={ICON[o.kind]} color={COLOR[o.kind]} size={36} />
                <View style={styles.flex}>
                  <Text variant="subheading" numberOfLines={2}>
                    {title(o)}
                  </Text>
                  <Text variant="caption" muted>
                    {detail(o, week)}
                  </Text>
                </View>
              </View>
              <View style={styles.buttons}>
                <View style={styles.flex}>
                  <Button label="Pass" variant="ghost" fullWidth onPress={() => declineOffer(o.id)} />
                </View>
                <View style={styles.flex}>
                  <Button
                    label="Accept"
                    variant="gold"
                    fullWidth
                    onPress={() => {
                      const r = acceptOffer(o.id);
                      setMsg(r.ok ? null : r.reason);
                    }}
                  />
                </View>
              </View>
            </View>
          ))}
        </ListGroup>
      ) : null}
      {msg ? (
        <Text variant="caption" color={COLORS.warning} center style={styles.gap}>
          {msg}
        </Text>
      ) : null}

      {active.length > 0 || filming ? (
        <ListGroup>
          {active.map((d) => {
            const b = BRANDS.find((x) => x.id === d.brandId);
            return (
              <View key={d.id} style={styles.row}>
                <Ionicons name="pricetag" size={15} color={COLORS.gold} />
                <View style={styles.flex}>
                  <Text variant="body" weight="semibold">{`The face of ${b?.name ?? 'a brand'}`}</Text>
                  <Text variant="caption" muted>{`${d.endWeek - week} month${d.endWeek - week === 1 ? '' : 's'} left · ${formatMoney(d.weeklyFee)}/mo`}</Text>
                </View>
              </View>
            );
          })}
          {filming ? (
            <View style={styles.row}>
              <Ionicons name="film" size={15} color={COLORS.accent} />
              <View style={styles.flex}>
                <Text variant="body" weight="semibold" numberOfLines={1}>{`Filming ${filming.project}`}</Text>
                <Text variant="caption" muted>
                  {filming.wrapWeek - week <= 0 ? 'Wraps this month. Reviews follow.' : `Wraps in ${filming.wrapWeek - week} months · it costs energy every month`}
                </Text>
              </View>
            </View>
          ) : null}
        </ListGroup>
      ) : null}

      {credits.length > 0 ? (
        <View style={styles.credits}>
          <StatBar label="Acting credibility" value={cred} color={COLORS.accent} />
          {credits.slice(0, 3).map((c) => (
            <Text key={`${c.week}-${c.project}`} variant="caption" muted numberOfLines={1}>
              {`${ROLE_TIERS.find((t) => t.tier === c.tier)?.label ?? c.tier} · ${c.project} · reviews ${c.review}/100`}
            </Text>
          ))}
        </View>
      ) : null}

      {nothing ? (
        <Text variant="caption" muted center style={styles.gap}>
          {hasAgent ? 'Your agent is working the phones.' : 'Brands and casting directors are starting to notice. An agent would bring more offers.'}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
  offer: { paddingVertical: SPACING.sm, gap: SPACING.sm },
  buttons: { flexDirection: 'row', gap: SPACING.sm },
  credits: { gap: 4, marginTop: SPACING.sm },
  gap: { marginTop: SPACING.sm },
});
