import { Redirect } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CharacterImage } from '../components/look/CharacterImage';
import { CHARACTER_CANVASES } from '../data/characters/rigs';
import type { ResolvedCharacterAppearance } from '../types/character';

function MalePilotPreview() {
  const canvas = CHARACTER_CANVASES['full-body'];
  const appearance: ResolvedCharacterAppearance = {
    kind: 'layers',
    view: 'full-body',
    canvas,
    renderKey: 'dev-male-01-pilot-v1',
    layers: [{
      id: 'pilot-composite',
      pass: 'body',
      assetId: 'male-01-pilot-composite',
      source: require('../assets/characters/rigs/male/pilot/male-01-neutral-full-body-composite.png.png'),
      bounds: { x: 0, y: 0, ...canvas },
    }],
  };
  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.heading}>Male rig pilot</Text>
        <Text style={styles.text}>One full-body composite · 1024 × 1536</Text>
        <View style={styles.row}>
          <Sample appearance={appearance} label="Light · contain" backgroundColor="#F3F4F6" />
          <Sample appearance={appearance} label="Dark · contain" backgroundColor="#131822" />
        </View>
        <Text style={styles.text}>Square frames show letterboxing and intentional cropping.</Text>
        <View style={styles.row}>
          <Sample appearance={appearance} label="Square · contain" backgroundColor="#F3F4F6" square />
          <Sample appearance={appearance} label="Square · cover" backgroundColor="#F3F4F6" square fit="cover" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Sample({ appearance, label, backgroundColor, square, fit }: {
  appearance: ResolvedCharacterAppearance;
  label: string;
  backgroundColor: string;
  square?: boolean;
  fit?: 'cover';
}) {
  return (
    <View style={styles.sample}>
      <Text style={styles.text}>{label}</Text>
      <CharacterImage appearance={appearance} width={144} height={square ? 144 : 216}
        fit={fit} radius={8} style={{ backgroundColor }}
        accessibilityLabel={label + ' male pilot illustration'}
        fallback={<Text style={styles.error}>Pilot image failed to load.</Text>} />
    </View>
  );
}

export default function DevMaleCharacterPreview() {
  if (__DEV__) return <MalePilotPreview />;
  return <Redirect href="/" />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#202632' },
  content: { alignItems: 'center', padding: 16, gap: 12 },
  heading: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  text: { color: '#E7EAF0', textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  sample: { alignItems: 'center', gap: 4 },
  error: { color: '#B42318', backgroundColor: '#FFFFFF', padding: 8 },
});
