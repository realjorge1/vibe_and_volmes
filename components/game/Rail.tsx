import React from 'react';
import { View, ScrollView, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { StockPhoto } from '../../data/photos/photoPack';
import { COLORS, FONTS, RADIUS, SPACING, titleCase } from '../../constants/theme';
import { Photo } from '../visuals/Photo';
import { Text } from '../ui/Typography';

/** Screen side padding; a rail bleeds past it so cards scroll off the edge. */
const BLEED = SPACING.base;

/**
 * A console row: a plain heading, then cards that scroll sideways off the
 * edge of the screen. One heading and one row is all a section needs; the
 * footer is whatever opens under the row (the card you picked).
 */
export function Rail({ title, meta, footer, children }: { title: string; meta?: string; footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={styles.rail}>
      <View style={styles.head}>
        <Text style={styles.title}>{titleCase(title)}</Text>
        {meta ? (
          <Text variant="label" color={COLORS.textMuted} style={styles.meta}>
            {meta}
          </Text>
        ) : null}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.row}
      >
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

interface CardProps {
  photo: StockPhoto;
  title: string;
  /** One small line under the title (a cost, a status). */
  sub?: string;
  /** Out of reach: darker, with a lock over the art. */
  locked?: boolean;
  /** Can't be done right now: darker, no lock. */
  dim?: boolean;
  /** This is the one you have (white frame). */
  selected?: boolean;
  width?: number;
  height?: number;
  onPress: () => void;
}

/** A card in a rail: nothing but the picture and its name. */
export function PhotoCard({ photo, title, sub, locked, dim, selected, width = 136, height = 176, onPress }: CardProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={sub ? `${title}, ${sub}` : title}>
      {({ pressed }) => (
        <View style={[styles.card, { width, height }, selected && styles.cardSelected, pressed && styles.cardPressed]}>
          <Photo photo={photo} style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(18,14,36,0)', 'rgba(18,14,36,0.9)']}
            locations={[0.4, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {locked || dim ? <View style={[StyleSheet.absoluteFill, styles.dim]} /> : null}
          {locked ? (
            <View style={styles.lock}>
              <Ionicons name="lock-closed" size={16} color={COLORS.textSecondary} />
            </View>
          ) : null}
          <View style={styles.cardText}>
            <Text numberOfLines={2} style={[styles.cardTitle, (locked || dim) && styles.cardTitleOff]}>
              {title}
            </Text>
            {sub ? (
              <Text variant="caption" color={COLORS.textSecondary} numberOfLines={1} style={styles.cardSub}>
                {sub}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rail: { marginBottom: SPACING.xl },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: SPACING.md },
  title: { color: COLORS.text, fontFamily: FONTS.families.body['700'], fontSize: 18, lineHeight: 23, letterSpacing: -0.35 },
  meta: { fontSize: 12, letterSpacing: 0.2 },
  scroll: { marginHorizontal: -BLEED },
  row: { paddingHorizontal: BLEED, gap: SPACING.md },
  card: { borderRadius: RADIUS.lg, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: COLORS.surfaceSolid },
  cardSelected: { borderWidth: 2, borderColor: COLORS.primaryLight },
  cardPressed: { opacity: 0.8 },
  dim: { backgroundColor: 'rgba(18,14,36,0.62)' },
  lock: { position: 'absolute', top: SPACING.md, right: SPACING.md },
  cardText: { padding: SPACING.md },
  cardTitle: { color: '#FFFFFF', fontFamily: FONTS.families.body['700'], fontSize: 15, lineHeight: 19, letterSpacing: -0.2 },
  cardTitleOff: { color: COLORS.textSecondary },
  cardSub: { marginTop: 2, fontSize: 12, lineHeight: 16 },
});
