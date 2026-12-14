import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import type { ArtistAppearance } from '../../types/appearance';
import { Button } from '../ui/Button';
import { Text } from '../ui/Typography';
import { FighterArt } from './FighterArt';
import { SelectTopBar } from './SelectTopBar';

interface Props {
  appearance: ArtistAppearance;
  artistName: string;
  line: string;
  age: number | null;
  onStart: () => void;
  onBack: () => void;
}

export function CareerLaunch({ appearance, artistName, line, age, onStart, onBack }: Props) {
  const { width, height } = useWindowDimensions();
  const portraitWidth = Math.max(1, Math.min(420, width - 2 * SPACING.lg));
  const portraitHeight = Math.round(Math.min(portraitWidth, Math.max(210, height * 0.41)));
  return (
    <View style={styles.root}>
      <SelectTopBar title="Your artist profile" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { width: portraitWidth }]}>
          <FighterArt appearance={appearance} width={portraitWidth} height={portraitHeight} fill={0.5} />
          <View style={styles.info}>
            <Text variant="title" weight="bold">{artistName}</Text>
            {line ? <Text variant="body" color={COLORS.textSecondary}>{line}</Text> : null}
            {age !== null ? <Text variant="caption" muted>Starting age {age}</Text> : null}
          </View>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Start music career" icon="musical-notes" variant="brand" size="lg" onPress={onStart} fullWidth />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING.md },
  card: { borderRadius: RADIUS.xl, backgroundColor: COLORS.surfaceSolid, overflow: 'hidden' },
  info: { padding: SPACING.lg, gap: SPACING.xs },
  footer: { width: '100%', maxWidth: 460, alignSelf: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm },
});
