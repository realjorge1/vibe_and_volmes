import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { VibeifySong } from '../../../../systems/vibeify/catalog';
import { getCover } from '../../../../data/coverArt';
import { hashOf } from '../../kit';
import { T } from '../../T';

/**
 * Vibeify's own pieces: covers, song rows, the shelves the home screen is
 * made of, and the two things no other app in the game has — a bar chart of
 * the months and an arrow that says whether a number went up or down.
 *
 * The palette is the game's violet on a near-black canvas. A dark streaming
 * app is a platform convention; the accent is `COLORS.vibestream`, not any
 * real service's brand color (docs/ship-readiness/lookalike-review.md).
 */
export const V = {
  bg: '#0B0A12',
  raise: '#17141F',
  raise2: '#231D32',
  line: 'rgba(255,255,255,0.08)',
  text: '#FFFFFF',
  sub: '#B3AEC4',
  muted: '#7C7690',
  accent: '#A08BFF',
  accentDeep: '#6A3BF2',
  up: '#3DDC84',
  down: '#FF5470',
  nav: '#0D0B15',
} as const;

/** Plays, the way a streaming app prints them: 1,204 / 48,120 / 2,431,907. */
export function plays(n: number): string {
  return Math.max(0, Math.round(n)).toLocaleString('en-US');
}

/** The compact form, for tight rows: 1,204 / 48.1K / 2.4M / 1.2B. */
export function playsShort(n: number): string {
  const v = Math.max(0, Math.round(n));
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 10_000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return v.toLocaleString('en-US');
}

export function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ── Covers ─────────────────────────────────────────────────────────────────

const WORLD_COVERS: readonly (readonly [string, string])[] = [
  ['#5B6BFF', '#1A1F4D'],
  ['#FF7A59', '#4D1F15'],
  ['#2FE6D2', '#0E3D3A'],
  ['#FF5FA2', '#4A1030'],
  ['#FFC53D', '#4A3400'],
  ['#8B6CFF', '#241347'],
  ['#64D86B', '#123A1A'],
  ['#C7B2FF', '#2C1E55'],
];

function initialsOf(title: string): string {
  return (
    title
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || '♪'
  );
}

interface CoverProps {
  title: string;
  /** The artist's own song: its cover art id. */
  coverArtId?: string | null;
  /** Anything else: a stable gradient from this seed. */
  seed?: string;
  colors?: readonly [string, string];
  size: number;
  radius?: number;
  /** A ring of initials rather than a square (the artist page's own art). */
  round?: boolean;
}

/** A square of album art. Real cover art when the song has one. */
export function Cover({ title, coverArtId, seed, colors, size, radius, round }: CoverProps) {
  const art = coverArtId ? getCover(coverArtId) : null;
  const stops: readonly [string, string] = art
    ? [art.top, art.bottom]
    : colors ?? WORLD_COVERS[hashOf(seed ?? title) % WORLD_COVERS.length];
  const r = round ? size / 2 : (radius ?? Math.max(3, Math.round(size * 0.035)));
  return (
    <View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden', backgroundColor: V.raise2 }}>
      <LinearGradient colors={stops} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.center}>
        <T size={Math.max(10, size * 0.26)} weight="800" color="rgba(255,255,255,0.92)" lh={Math.max(12, size * 0.3)}>
          {initialsOf(title)}
        </T>
      </View>
    </View>
  );
}

// ── Rows ───────────────────────────────────────────────────────────────────

interface SongRowProps {
  song: VibeifySong;
  /** A number down the left (a chart or a playlist that counts). */
  index?: number;
  /** Plays under the title instead of the artist name, when there are any. */
  showPlays?: boolean;
  /** Playing right now: the title turns violet. */
  active?: boolean;
  liked?: boolean;
  onPress: () => void;
  onLike?: () => void;
  right?: React.ReactNode;
}

export function SongRow({ song, index, showPlays, active, liked, onPress, onLike, right }: SongRowProps) {
  return (
    <Pressable onPress={onPress} style={styles.row} accessibilityRole="button" accessibilityLabel={`${song.title}, ${song.artist}`}>
      {index !== undefined ? (
        <T size={15} color={V.muted} style={styles.index}>
          {index}
        </T>
      ) : null}
      <Cover title={song.title} coverArtId={song.coverArtId} seed={song.id} size={48} />
      <View style={styles.rowText}>
        <T size={15.5} weight="500" color={active ? V.accent : V.text} numberOfLines={1}>
          {song.title}
        </T>
        <View style={styles.sub}>
          {song.explicit ? (
            <View style={styles.explicit}>
              <T size={8.5} weight="700" color={V.bg} lh={10}>
                E
              </T>
            </View>
          ) : null}
          <T size={13} color={V.muted} numberOfLines={1} style={styles.flex}>
            {showPlays && song.plays > 0 ? `${playsShort(song.plays)} plays` : song.artist}
          </T>
        </View>
      </View>
      {right}
      {onLike ? (
        <Pressable onPress={onLike} hitSlop={10} accessibilityRole="button" accessibilityLabel={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? V.accent : V.muted} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

// ── Shelves ────────────────────────────────────────────────────────────────

export function Shelf({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.shelf}>
      <View style={styles.shelfHead}>
        <T size={21} weight="700" color={V.text} style={styles.flex} numberOfLines={1}>
          {title}
        </T>
        {action ? (
          <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
            <T size={12} weight="700" color={V.muted}>
              {action.toUpperCase()}
            </T>
          </Pressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelfRow}>
        {children}
      </ScrollView>
    </View>
  );
}

/** One card in a shelf: cover, a line, and a smaller line under it. */
export function Tile({
  title,
  sub,
  coverArtId,
  seed,
  colors,
  size = 148,
  round,
  onPress,
}: {
  title: string;
  sub?: string;
  coverArtId?: string | null;
  seed?: string;
  colors?: readonly [string, string];
  size?: number;
  round?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={{ width: size }} accessibilityRole="button" accessibilityLabel={title}>
      <Cover title={title} coverArtId={coverArtId} seed={seed} colors={colors} size={size} round={round} />
      <T size={14} weight="600" color={V.text} numberOfLines={2} style={[styles.tileTitle, round && styles.centerText]}>
        {title}
      </T>
      {sub ? (
        <T size={12} color={V.muted} numberOfLines={2} style={round ? styles.centerText : undefined}>
          {sub}
        </T>
      ) : null}
    </Pressable>
  );
}

/** The two-up tiles at the top of Home: a cover beside a short name. */
export function QuickTile({
  title,
  coverArtId,
  seed,
  colors,
  width,
  onPress,
}: {
  title: string;
  coverArtId?: string | null;
  seed?: string;
  colors?: readonly [string, string];
  width: number;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.quick, { width }]} accessibilityRole="button" accessibilityLabel={title}>
      <Cover title={title} coverArtId={coverArtId} seed={seed} colors={colors} size={56} radius={4} />
      <T size={13.5} weight="700" color={V.text} numberOfLines={2} style={styles.quickText}>
        {title}
      </T>
    </Pressable>
  );
}

// ── Numbers ────────────────────────────────────────────────────────────────

/**
 * Up or down against last month. `null` is a month with nothing to compare
 * against, which the app says plainly rather than calling it growth.
 */
export function Delta({ value, size = 13 }: { value: number | null; size?: number }) {
  if (value === null) {
    return (
      <T size={size} weight="600" color={V.muted}>
        new
      </T>
    );
  }
  const flat = Math.abs(value) < 0.005;
  const color = flat ? V.muted : value > 0 ? V.up : V.down;
  const glyph = flat ? '–' : value > 0 ? '▲' : '▼';
  return (
    <T size={size} weight="700" color={color}>
      {`${glyph} ${Math.abs(Math.round(value * 1000) / 10)}%`}
    </T>
  );
}

/** A headline number with its label and its change. */
export function BigStat({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: string;
  delta?: number | null;
  hint?: string;
}) {
  return (
    <View style={styles.big}>
      <T size={12} weight="700" color={V.muted} style={styles.caps}>
        {label.toUpperCase()}
      </T>
      <View style={styles.bigRow}>
        <T size={30} weight="800" color={V.text} lh={36} numberOfLines={1} style={styles.flex}>
          {value}
        </T>
        {delta !== undefined ? <Delta value={delta} size={14} /> : null}
      </View>
      {hint ? (
        <T size={12} color={V.muted} lh={16}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

/**
 * The months, as bars. The last bar is this month and is drawn in the accent;
 * everything before it is the record. A falling career looks like one.
 */
export function Bars({
  values,
  labels,
  height = 104,
  color = V.accent,
}: {
  values: readonly number[];
  labels?: readonly string[];
  height?: number;
  color?: string;
}) {
  const max = Math.max(1, ...values);
  return (
    <View>
      <View style={[styles.bars, { height }]}>
        {values.map((v, i) => {
          const h = Math.max(2, Math.round((v / max) * height));
          const last = i === values.length - 1;
          return (
            <View key={i} style={styles.barCol}>
              <View
                style={{
                  height: h,
                  borderTopLeftRadius: 3,
                  borderTopRightRadius: 3,
                  backgroundColor: last ? color : 'rgba(160,139,255,0.34)',
                }}
              />
            </View>
          );
        })}
      </View>
      {labels ? (
        <View style={styles.barLabels}>
          {labels.map((l, i) => (
            <T key={i} size={9} color={V.muted} center style={styles.flex} numberOfLines={1}>
              {l}
            </T>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** A filter pill (the library's Playlists / Artists / Podcasts row). */
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, on ? styles.chipOn : null]}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
    >
      <T size={13.5} weight="600" color={on ? V.bg : V.text}>
        {label}
      </T>
    </Pressable>
  );
}

/** The big round play button that sits on a page header. */
export function PlayFab({ playing, onPress, size = 56 }: { playing: boolean; onPress: () => void; size?: number }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.fab, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityRole="button"
      accessibilityLabel={playing ? 'Pause' : 'Play'}
    >
      <Ionicons
        name={playing ? 'pause' : 'play'}
        size={Math.round(size * 0.48)}
        color={V.bg}
        style={playing ? undefined : { marginLeft: Math.round(size * 0.04) }}
      />
    </Pressable>
  );
}

/** A plain section heading inside a page. */
export function Head({ children, style }: { children: React.ReactNode; style?: object }) {
  return (
    <T size={18} weight="700" color={V.text} style={[styles.head, style]}>
      {children}
    </T>
  );
}

/** A row of label / value, the way the stats pages list things. */
export function StatLine({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.statLine}>
      <T size={14} color={V.sub} numberOfLines={1} style={styles.flex}>
        {label}
      </T>
      <T size={14} weight="700" color={color ?? V.text}>
        {value}
      </T>
    </View>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name="musical-notes-outline" size={34} color={V.muted} />
      <T size={16} weight="700" color={V.text} center>
        {title}
      </T>
      <T size={13.5} color={V.muted} center lh={19}>
        {body}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 7 },
  index: { width: 22, textAlign: 'center' },
  rowText: { flex: 1, gap: 2 },
  sub: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  explicit: { width: 13, height: 13, borderRadius: 2.5, backgroundColor: V.muted, alignItems: 'center', justifyContent: 'center' },
  shelf: { marginTop: 22 },
  shelfHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginBottom: 12 },
  shelfRow: { paddingHorizontal: 16, gap: 14 },
  tileTitle: { marginTop: 8 },
  quick: { flexDirection: 'row', alignItems: 'center', borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' },
  quickText: { flex: 1, paddingHorizontal: 9 },
  big: { gap: 2, paddingVertical: 6 },
  bigRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  caps: { letterSpacing: 0.7 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  barCol: { flex: 1, justifyContent: 'flex-end' },
  barLabels: { flexDirection: 'row', gap: 4, marginTop: 5 },
  chip: { paddingHorizontal: 14, height: 33, borderRadius: 17, backgroundColor: V.raise2, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: V.accent },
  fab: { backgroundColor: V.accent, alignItems: 'center', justifyContent: 'center' },
  head: { paddingHorizontal: 16, marginTop: 22, marginBottom: 8 },
  statLine: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: V.line },
  empty: { alignItems: 'center', gap: 8, paddingHorizontal: 34, paddingVertical: 36 },
});
