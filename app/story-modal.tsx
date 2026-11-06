import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { careerYear } from '../systems/calendar/calendar';
import { ageAtWeek } from '../systems/life/age';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { SegmentedControl, type Segment } from '../components/ui/SegmentedControl';
import { Hint } from '../components/ui/Hint';
import { ArtistPortrait } from '../components/look/ArtistPortrait';
import { WeekZoom } from '../components/story/WeekZoom';
import { YearZoom } from '../components/story/YearZoom';
import { CareerZoom } from '../components/story/CareerZoom';
import { BloodlineZoom } from '../components/story/BloodlineZoom';
import { COLORS, SPACING } from '../constants/theme';

export type StoryZoom = 'week' | 'year' | 'career' | 'bloodline';

const ZOOMS: readonly Segment<StoryZoom>[] = [
  { key: 'week', label: 'Week' },
  { key: 'year', label: 'Year' },
  { key: 'career', label: 'Career' },
  { key: 'bloodline', label: 'Bloodline' },
];

const TINT: Record<StoryZoom, string> = {
  week: COLORS.primary,
  year: '#FF8A3D',
  career: COLORS.gold,
  bloodline: COLORS.secondary,
};

const isZoom = (z: unknown): z is StoryZoom => z === 'week' || z === 'year' || z === 'career' || z === 'bloodline';

/**
 * The Story: one place for the artist's story at every scale. Zoom from this
 * week, to this year (the music calendar, trophies, every Wrapped), to the
 * whole career (legacy, moments, biography, documentary), to the bloodline
 * (everything that outlives a life). Wrapped keeps its own full-screen
 * reveal; this is where past ones live.
 */
export default function StoryModal() {
  const { zoom } = useLocalSearchParams<{ zoom?: string }>();
  const player = usePlayerStore((s) => s.player);
  const week = useGameStore((s) => s.week);
  const [z, setZ] = useState<StoryZoom>(isZoom(zoom) ? zoom : 'week');
  useEffect(() => {
    if (isZoom(zoom)) setZ(zoom);
  }, [zoom]);
  if (!player) return null;

  const subtitle: Record<StoryZoom, string> = {
    week: `Week ${week} · Year ${careerYear(week)} · age ${ageAtWeek(player.startAge, week)}`,
    year: 'The music year: the same big nights, every year.',
    career: 'How the world will remember this one.',
    bloodline: 'Everything that outlives a life.',
  };

  return (
    <Screen scroll tint={TINT[z]}>
      <ScreenHeader
        eyebrow="YOUR STORY"
        title={player.artistName}
        subtitle={subtitle[z]}
        accent={TINT[z]}
        right={<ArtistPortrait size={52} color={TINT[z]} />}
      />
      <Hint screen="story" />
      <SegmentedControl segments={ZOOMS} value={z} onChange={setZ} style={styles.zoom} />
      {z === 'week' && <WeekZoom />}
      {z === 'year' && <YearZoom />}
      {z === 'career' && <CareerZoom />}
      {z === 'bloodline' && <BloodlineZoom />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  zoom: { marginBottom: SPACING.sm },
});
