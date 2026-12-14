import React, { useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { pickPhoto } from '../../systems/visuals/photoIndex';
import { COLORS, FONTS, GRADIENTS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { GradientText } from '../fx/GradientText';
import { Photo } from '../visuals/Photo';
import { FighterArt } from './FighterArt';

interface Props {
  faceKey: string | null;
  look: string | null;
  color: string;
  artistName: string;
  /** "Indie Dreamer · Pop · Atlanta" */
  line: string;
  /** "AGE 21 · WEEK 01" */
  round: string;
  onStart: () => void;
  onBack: () => void;
}

/**
 * The versus screen before the first week: the artist on top in their
 * outfit, the industry underneath (a stage waiting to be won), VS across the
 * seam. One tap starts the career.
 */
export function VsSplash({ faceKey, look, color, artistName, line, round, onStart, onBack }: Props) {
  const { width, height } = useWindowDimensions();
  const stage = useMemo(() => pickPhoto(['stadium', 'crowd', 'stage'], `vs:${artistName}`, { orientation: 'landscape' }), [artistName]);
  // Two halves share what the buttons leave.
  const half = Math.round(Math.max(170, Math.min(300, (height - 280) / 2)));

  return (
    <View style={styles.root}>
      {/* YOU */}
      <View style={[styles.half, { height: half }]}>
        <FighterArt faceKey={faceKey} look={look} width={width} height={half} fill={0.36} />
        <LinearGradient
          colors={['rgba(18,14,36,0.1)', 'rgba(18,14,36,0.05)', 'rgba(18,14,36,0.9)']}
          locations={[0, 0.45, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.3, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.youText}>
          <Text variant="label" color={color}>
            PLAYER 1
          </Text>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.big}>
            {artistName.toUpperCase()}
          </Text>
          <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1}>
            {line}
          </Text>
        </View>
      </View>

      {/* VS on the seam */}
      <View style={styles.seam}>
        <View style={styles.band}>
          <Text variant="label" color={COLORS.textSecondary} style={styles.round}>
            {round}
          </Text>
          <GradientText text="VS" size={64} weight="900" colors={GRADIENTS.gold} align="center" />
          <Text variant="label" color={COLORS.textSecondary} style={styles.round}>
            ROUND 1
          </Text>
        </View>
      </View>

      {/* THE INDUSTRY */}
      <View style={[styles.half, { height: half }]}>
        <Photo photo={stage} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={['rgba(18,14,36,0.9)', 'rgba(18,14,36,0.5)', 'rgba(18,14,36,0.75)']}
          locations={[0, 0.5, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.industryText}>
          <Text variant="label" color={COLORS.negative}>
            THE OPPONENT
          </Text>
          <Text style={[styles.big, styles.right]}>THE INDUSTRY</Text>
          <Text variant="caption" color={COLORS.textSecondary} style={styles.right}>
            Labels. Critics. Rivals. The charts.
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Button label="Start career" icon="play" variant="brand" size="lg" onPress={onStart} fullWidth />
        <Button label="Back to customize" variant="ghost" onPress={onBack} fullWidth />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  half: { overflow: 'hidden', justifyContent: 'flex-end' },
  youText: { paddingHorizontal: SPACING.lg - 4, paddingBottom: SPACING.xl },
  industryText: { paddingHorizontal: SPACING.lg - 4, paddingBottom: SPACING.lg, alignItems: 'flex-end' },
  big: {
    color: '#FFFFFF',
    fontFamily: FONTS.families.body['800'],
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1,
    marginTop: 2,
  },
  right: { textAlign: 'right' },
  seam: { height: 0, zIndex: 2, justifyContent: 'center' },
  band: {
    position: 'absolute',
    left: -20,
    right: -20,
    height: 74,
    top: -37,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    backgroundColor: COLORS.bg,
    transform: [{ rotate: '-4deg' }],
  },
  round: { fontSize: 10, letterSpacing: 0.8, width: 92, textAlign: 'center' },
  footer: { flex: 1, justifyContent: 'flex-end', gap: SPACING.xs, paddingHorizontal: SPACING.lg - 4, paddingBottom: SPACING.sm },
});
