import React, { useMemo } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import type { MoveId, MoveSnapshot, NextMove } from '../../systems/home/nextMoves';
import type { PhotoTag } from '../../systems/visuals/photoIndex';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { Photo } from '../visuals/Photo';
import { Text } from '../ui/Typography';
import { GlossIcon } from '../kit/Icon';
import { Surface } from '../kit/Surface';
import { COLORS, FONTS, GAME, RADIUS, SPACING, withAlpha } from '../../constants/theme';

/**
 * THE NEXT-MOVE GRID.
 *
 * Six tiles, two by three, each a photograph of the thing with its name and
 * one live line under it. The photo tells you what the tile is before you
 * read it; the line tells you why you might want it this month.
 *
 * The tile the month is about is lifted one step up the card ladder and
 * framed in gold, with a small NOW on its photo. Nothing moves to make the
 * point — the grid is in the same order every time you look at it.
 */

const ART: Record<MoveId, { tags: readonly PhotoTag[]; icon: string; color: string }> = {
  talk: { tags: ['friends', 'coffee'], icon: 'chatbubbles', color: COLORS.secondary },
  music: { tags: ['studio', 'mic'], icon: 'mic', color: COLORS.primaryLight },
  money: { tags: ['money', 'contract'], icon: 'mci:cash-multiple', color: COLORS.positive },
  rival: { tags: ['paparazzi', 'press'], icon: 'mci:sword-cross', color: COLORS.negative },
  self: { tags: ['fit', 'home'], icon: 'mci:spa', color: COLORS.accent },
  nightlife: { tags: ['nightlife', 'party'], icon: 'mci:glass-cocktail', color: COLORS.gold },
};

/** The stage gets its own photo when there's a show tonight. */
const STAGE_TAGS: readonly PhotoTag[] = ['stage', 'crowd'];

function Tile({ move, stage, onPress }: { move: NextMove; stage: boolean; onPress: () => void }) {
  const art = ART[move.id];
  const photo = useMemo(
    () => pickPhoto(stage ? STAGE_TAGS : art.tags, `move:${move.id}${stage ? ':stage' : ''}`, { orientation: 'landscape' }),
    [art.tags, move.id, stage]
  );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${move.title}. ${move.status}${move.now ? '. This is the one this month.' : ''}`}
      style={styles.wrap}
    >
      {({ pressed }) => (
        <Surface
          tone={move.now ? 'raised' : 'flat'}
          focus={move.now ? COLORS.gold : undefined}
          pressed={pressed}
          radius={RADIUS.lg}
          style={[styles.tile, move.dim && styles.dim]}
        >
          <View style={styles.photoBox}>
            <Photo photo={photo} style={StyleSheet.absoluteFill} />
            <LinearGradient
              colors={['rgba(18,14,36,0)', withAlpha(art.color, 0.28), 'rgba(18,14,36,0.85)']}
              locations={[0, 0.55, 1]}
              style={StyleSheet.absoluteFill}
            />
            <GlossIcon name={art.icon} size={30} color={art.color} pad={0.12} style={styles.glyph} />
            {move.now ? (
              <View style={styles.now}>
                <Text style={styles.nowText}>NOW</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.body}>
            <Text numberOfLines={1} style={styles.title}>
              {move.title}
            </Text>
            <Text numberOfLines={2} style={[styles.status, move.now && styles.statusNow]}>
              {move.status}
            </Text>
          </View>
        </Surface>
      )}
    </Pressable>
  );
}

export function NextMoveGrid({ moves, snapshot }: { moves: NextMove[]; snapshot: MoveSnapshot | null }) {
  const router = useRouter();
  if (moves.length === 0 || !snapshot) return null;

  const go = (m: NextMove) => {
    switch (m.id) {
      case 'talk': {
        const o = snapshot.overdue;
        if (o?.scriptId) router.push({ pathname: '/talk', params: { person: o.personId, script: o.scriptId } });
        else router.push('/relationships');
        return;
      }
      case 'music':
        if (snapshot.showTonight) router.push({ pathname: '/show-modal', params: { key: snapshot.showTonight.key } });
        else router.push('/(game)/studio');
        return;
      case 'money':
        router.push({ pathname: '/activities', params: { focus: 'money' } });
        return;
      case 'rival':
        if (snapshot.rival) router.push({ pathname: '/activities', params: { focus: 'beef' } });
        else router.push('/billboard');
        return;
      case 'self':
        router.push({ pathname: '/activities', params: { focus: 'mind-body' } });
        return;
      case 'nightlife':
        router.push({ pathname: '/activities', params: { focus: 'nightlife' } });
        return;
    }
  };

  return (
    <View style={styles.grid}>
      {moves.map((m) => (
        <Tile key={m.id} move={m} stage={m.id === 'music' && !!snapshot.showTonight} onPress={() => go(m)} />
      ))}
    </View>
  );
}

const GAP = 10;

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  // Two to a row: a basis under half plus grow, so the gap fits between them.
  wrap: { flexGrow: 1, flexBasis: '40%' },
  tile: { flex: 1 },
  dim: { opacity: 0.5 },
  photoBox: { height: 84, overflow: 'hidden' },
  glyph: { position: 'absolute', left: SPACING.sm, bottom: SPACING.xs },
  now: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.gold,
  },
  nowText: { color: '#2A1E05', fontFamily: FONTS.families.body['900'], fontSize: 9.5, lineHeight: 13, letterSpacing: 1 },
  body: { paddingHorizontal: SPACING.md, paddingTop: SPACING.sm, paddingBottom: SPACING.md, minHeight: 68 },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 14.5, lineHeight: 19 },
  status: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 12, lineHeight: 16, marginTop: 3 },
  statusNow: { color: COLORS.gold, fontFamily: FONTS.families.body['600'], ...GAME.textShadow, textShadowRadius: 0 },
});
