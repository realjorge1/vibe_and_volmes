import { useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMusicStore } from '../../store/musicStore';
import { useShowStore } from '../../store/showStore';
import { useGameStore } from '../../store/gameStore';
import { useLabelStore } from '../../store/labelStore';
import { useIdentityStore } from '../../store/identityStore';
import { usePlayerStore } from '../../store/playerStore';
import { getLabel } from '../../data/industry/labels';
import { bookGig, canBookGig, showsTonight } from '../../systems/show/showActions';
import { announceComeback, canAnnounceComeback } from '../../systems/career/comeback';
import { buyBackMasters, canRerecord, rerecord } from '../../systems/music/mastersActions';
import { buybackPrice, heldMasters, trackRoyalty, weeklyRoyalties } from '../../systems/music/royalties';
import { canStartEra } from '../../systems/identity/eraActions';
import { REMIX_MIN_FAME, canDeluxe, canRemix, deluxe, deluxeEras, remix, remixPartner, remixable } from '../../systems/music/catalogMoves';
import { getFameLevelNumber, formatStreams } from '../../utils/statHelpers';
import { saveProgress } from '../../systems/persistence';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { ListGroup } from '../ui/ListGroup';
import { formatMoney } from '../../utils/formatters';
import { GlossIcon } from '../kit/Icon';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { isEnabled } from '../../constants/featureFlags';

/** One move: a round key and its name. Why it's unavailable comes up when you tap it. */
function MoveKey({ icon, color, label, dim, onPress }: { icon: string; color: string; label: string; dim?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.moveCell} accessibilityRole="button" accessibilityLabel={label}>
      {({ pressed }) => (
        <>
          <View style={[styles.moveKey, pressed && styles.moveKeyPressed]}>
            <GlossIcon name={icon} size={26} color={dim ? '#8F89AD' : color} pad={0.12} />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.moveLabel, dim && styles.moveLabelDim]}>
              {label}
            </Text>
          </View>
        </>
      )}
    </Pressable>
  );
}

/** Everything else you can do with your music, in one row: live, the chart, a new era, a comeback. */
export function StudioMoves({ inJail }: { inJail: boolean }) {
  const router = useRouter();
  useShowStore((s) => s.gig);
  useGameStore((s) => s.week);
  useIdentityStore((s) => s.eras);
  const comeback = useIdentityStore((s) => s.comeback);
  usePlayerStore((s) => s.player?.money);
  const [message, setMessage] = useState<string | null>(null);

  const tonight = showsTonight();
  const gigCheck = canBookGig();
  const comebackCheck = canAnnounceComeback();
  const eraCheck = canStartEra();

  const live = () => {
    setMessage(null);
    // The live-show mini-game is a build switch; with it off there is no door.
    if (!isEnabled('liveShows')) return;
    if (tonight.length > 0) {
      router.push({ pathname: '/show-modal', params: { key: tonight[0].key } });
      return;
    }
    const r = bookGig();
    if (!r.ok) {
      setMessage(r.reason);
      return;
    }
    const booked = useShowStore.getState().gig;
    if (booked) router.push({ pathname: '/show-modal', params: { key: `gig:${booked.week}` } });
  };

  const comebackPress = () => {
    if (comeback) {
      setMessage(`Comeback hype: ${Math.round(comeback.hype)}%. Your next release is the one.`);
      return;
    }
    if (!comebackCheck.ok) {
      setMessage(comebackCheck.reason);
      return;
    }
    if (announceComeback()) {
      saveProgress();
      setMessage('Announced. Every month you wait, the hype builds.');
    }
  };

  return (
    <View style={styles.moves}>
      <View style={styles.moveRow}>
        <MoveKey
          icon="mic"
          color={COLORS.accent}
          label={tonight.length > 0 ? 'Play tonight' : 'Book a gig'}
          dim={tonight.length === 0 && !gigCheck.ok}
          onPress={live}
        />
        <MoveKey icon="stats-chart" color={COLORS.primary} label="Charts" onPress={() => router.push('/chart-modal')} />
        <MoveKey icon="color-palette" color={COLORS.secondary} label="New era" dim={!eraCheck.ok} onPress={() => router.push('/era-modal')} />
        <MoveKey
          icon="refresh-circle"
          color={COLORS.positive}
          label="Comeback"
          dim={!comeback && !comebackCheck.ok}
          onPress={comebackPress}
        />
      </View>
      {message ? (
        <Text variant="caption" color={COLORS.warning} center style={styles.message}>
          {message}
        </Text>
      ) : null}
      {inJail ? (
        <Text variant="caption" color={COLORS.textMuted} center style={styles.message}>
          Inside, the only studio is a prison phone (More · Life).
        </Text>
      ) : null}
    </View>
  );
}

/**
 * The business of the songs, folded away behind one row that shows what they
 * paid this week: remixes and deluxes, who owns what, and taking it back.
 */
export function CatalogPanel({ inJail }: { inJail: boolean }) {
  const discography = useMusicStore((s) => s.discography);
  const contract = useLabelStore((s) => s.contract);
  const fans = usePlayerStore((s) => s.player?.stats.fans ?? 0);
  usePlayerStore((s) => s.player?.money);
  useIdentityStore((s) => s.eras);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (discography.length === 0) return null;

  const statement = weeklyRoyalties(discography);
  const held = heldMasters(discography);
  const price = buybackPrice(discography);
  const signedToOwner = contract && contract.status === 'active' && held.some((t) => t.ownerLabelId === contract.labelId);
  const remixOpen = getFameLevelNumber(fans) >= REMIX_MIN_FAME;
  const songs = remixOpen ? remixable(3) : [];
  const eras = deluxeEras();

  const doRerecord = (id: string) => {
    const r = rerecord(id);
    setMessage(r.ok ? `"${r.title}" is out, and it's yours.` : r.reason);
  };
  const doRemix = (id: string) => {
    const r = remix(id);
    setMessage(r.ok ? `"${r.title}" is out.` : r.reason);
  };
  const doDeluxe = (eraId: string) => {
    const r = deluxe(eraId);
    setMessage(r.ok ? `The deluxe is out, with "${r.title}" on it.` : r.reason);
  };
  const doBuyBack = () => {
    if (buyBackMasters()) {
      saveProgress();
      setMessage('Every master is yours again.');
    } else setMessage(`You need ${formatMoney(price)}.`);
  };

  return (
    <View style={styles.catalog}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel="Catalog and masters">
        {({ pressed }) => (
          <View style={[styles.catalogHead, pressed && styles.catalogHeadPressed]}>
            <View style={styles.flex}>
              <Text style={styles.catalogTitle}>Catalog & Masters</Text>
              <Text variant="caption" color={COLORS.textSecondary}>
                {`Paid you ${formatMoney(statement.total)} this month · ${formatStreams(statement.streams)} streams`}
              </Text>
            </View>
            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textMuted} />
          </View>
        )}
      </Pressable>

      {open ? (
        <View style={styles.catalogBody}>
          {message ? (
            <Text variant="caption" color={COLORS.warning} center style={styles.bodyNote}>
              {message}
            </Text>
          ) : null}
          {statement.withheld > 0 ? (
            <Text variant="caption" color={COLORS.textSecondary} center style={styles.bodyNote}>
              {`${formatMoney(statement.withheld)} went to the owners of your masters.`}
            </Text>
          ) : null}

          {songs.length > 0 || eras.length > 0 ? (
            <ListGroup>
              {songs.map((t) => {
                const check = canRemix(t);
                const partner = remixPartner(t.id);
                return (
                  <View key={t.id} style={styles.row}>
                    <View style={styles.flex}>
                      <Text variant="subheading" numberOfLines={1}>
                        {t.title}
                      </Text>
                      <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>
                        {check.ok
                          ? `Remix${partner ? ` with ${partner.name}` : ''} · ${formatMoney(check.cost)}`
                          : `${formatStreams(t.totalStreams)} streams · ${check.reason}`}
                      </Text>
                    </View>
                    <Button label="Remix" variant="secondary" disabled={!check.ok || inJail} onPress={() => doRemix(t.id)} />
                  </View>
                );
              })}
              {eras.map((e) => {
                const check = canDeluxe(e);
                return (
                  <View key={e.id} style={styles.row}>
                    <View style={styles.flex}>
                      <Text variant="subheading" numberOfLines={1}>
                        {`${e.name} (Deluxe)`}
                      </Text>
                      <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>
                        {check.ok ? `${e.trackIds.length} songs back, one new · ${formatMoney(check.cost)}` : check.reason}
                      </Text>
                    </View>
                    <Button label="Release" variant="secondary" disabled={!check.ok || inJail} onPress={() => doDeluxe(e.id)} />
                  </View>
                );
              })}
            </ListGroup>
          ) : null}

          {held.length > 0 ? (
            <>
              <ListGroup>
                {held.map((t) => {
                  const check = canRerecord(t);
                  const owner = t.owner === 'vault' ? 'Vault Capital' : getLabel(t.ownerLabelId ?? '')?.name ?? 'Your old label';
                  return (
                    <View key={t.id} style={styles.row}>
                      <View style={styles.flex}>
                        <Text variant="subheading" numberOfLines={1}>
                          {t.title}
                        </Text>
                        <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>
                          {`Owned by ${owner} · you keep ${Math.round((t.royaltyShare ?? 0) * 100)}% · ${formatMoney(trackRoyalty(t))}/wk`}
                        </Text>
                      </View>
                      <Button label="Re-record" variant="secondary" disabled={!check.ok || inJail} onPress={() => doRerecord(t.id)} />
                    </View>
                  );
                })}
              </ListGroup>
              <Text variant="caption" color={COLORS.textMuted} center style={styles.bodyNote}>
                {signedToOwner
                  ? 'You can’t re-record songs while you’re still signed to the label that owns them.'
                  : `Re-record a song and fans move to "(Your Version)". Or buy them all back: ${formatMoney(price)}.`}
              </Text>
              {!signedToOwner ? (
                <Button label={`Buy back every master · ${formatMoney(price)}`} icon="key" variant="gold" fullWidth onPress={doBuyBack} />
              ) : null}
            </>
          ) : (
            <Text variant="caption" color={COLORS.textMuted} center>
              You own every song you’ve released.
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  moves: { marginBottom: SPACING.xl },
  moveRow: { flexDirection: 'row', gap: 10 },
  moveCell: { flex: 1 },
  moveKey: {
    height: 84,
    gap: 4,
    paddingHorizontal: 4,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  moveKeyPressed: { backgroundColor: COLORS.surface2, transform: [{ scale: 0.97 }] },
  moveLabel: {
    color: COLORS.text,
    fontFamily: FONTS.families.body['500'],
    fontSize: 12.5,
    lineHeight: 16,
  },
  moveLabelDim: { color: COLORS.textMuted },
  message: { marginTop: SPACING.md },
  catalog: { marginBottom: SPACING.xl },
  catalogHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.base,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  catalogHeadPressed: { backgroundColor: COLORS.surface2 },
  catalogTitle: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  catalogBody: { marginTop: SPACING.md },
  bodyNote: { marginBottom: SPACING.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md },
});
