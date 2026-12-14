import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { ARTIST_PRESETS, illustratedPhoto, SILVER_FRAMES_LEVEL } from '../../systems/look/illustrated';
import { studioPortrait, STUDIO_FACE } from '../../systems/look/studioPortrait';
import { BOTTOMS, SHOES, TOPS } from '../../systems/look/wardrobe';
import type { ArtistAppearance } from '../../types/appearance';
import type { StockPhoto } from '../../data/photos/photoPack';
import { Text } from '../ui/Typography';
import { PortraitImage } from './ArtistPortrait';
import { AppearanceLayers } from './AppearanceLayers';

const HAIR = [{ id: 'fade', label: 'Short' }, { id: 'locs', label: 'Shoulder length' }] as const;
const EYEWEAR = [{ id: null, label: 'None' }, { id: 'shades', label: 'Shades' }, { id: 'silver', label: 'Silver frames' }] as const;
const WARDROBE_CATEGORIES = [
  { id: 'outfit', label: 'Tops', options: TOPS },
  { id: 'pants', label: 'Bottoms', options: BOTTOMS },
  { id: 'shoes', label: 'Shoes', options: SHOES },
] as const;
const TABS = [
  { id: 'preset', label: 'Presets' },
  { id: 'tone', label: 'Skin tone' },
  { id: 'hair', label: 'Hair' },
  { id: 'outfit', label: 'Wardrobe' },
  { id: 'eyewear', label: 'Eyewear' },
] as const;

const GARMENT_CROP = {
  outfit: { size: 128, offset: 25 },
  pants: { size: 136, offset: 51 },
  shoes: { size: 170, offset: 126 },
} as const;

function FullBody({ photo, size }: { photo: StockPhoto; size: number }) {
  return (
    <View style={{ width: size, height: size }} accessible={false}>
      <Image source={photo.src} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
      <AppearanceLayers photoKey={photo.key} width={size} height={size} />
    </View>
  );
}

function GarmentPreview({ photo, category }: { photo: StockPhoto; category: keyof typeof GARMENT_CROP }) {
  const { size, offset } = GARMENT_CROP[category];
  return (
    <View style={styles.garmentPreview} accessible={false}>
      <View style={{ position: 'absolute', left: (82 - size) / 2, top: -offset }}>
        <FullBody photo={photo} size={size} />
      </View>
    </View>
  );
}

export function AppearanceEditor({ value, onChange, level = 1, section = 'all' }: {
  value: ArtistAppearance;
  onChange: (value: ArtistAppearance) => void;
  level?: number;
  section?: 'all' | 'avatar' | 'wardrobe';
}) {
  const [selectedTab, setTab] = useState<(typeof TABS)[number]['id']>('preset');
  const tab = section === 'wardrobe' ? 'outfit' : selectedTab;
  const visibleTabs = section === 'avatar' ? TABS.filter(({ id }) => id !== 'outfit') : TABS;
  const [category, setCategory] = useState<(typeof WARDROBE_CATEGORIES)[number]['id']>('outfit');
  const { width, height } = useWindowDimensions();
  const preview = illustratedPhoto(value);
  const alternate = illustratedPhoto({ ...value, tone: 'alternate' });
  const hasAlternate = alternate?.key.split('~')[0].endsWith('-alternate') ?? false;
  const closeUp = tab !== 'outfit';
  const previewWidth = Math.min(520, width - 48);
  const previewHeight = Math.min(332, Math.max(220, Math.round(height * 0.36)));
  const fittingSize = Math.round(Math.min(138, previewWidth * 0.34));
  const studioWidth = previewWidth - fittingSize - SPACING.sm;
  const options = {
    preset: [],
    hair: HAIR.map(({ id, label }) => ({ id, label, appearance: { ...value, hair: id } })),
    tone: (['original', 'alternate'] as const)
      .filter((id) => id === 'original' || hasAlternate)
      .map((id) => ({ id, label: id === 'original' ? 'Tone 1' : 'Tone 2', appearance: { ...value, tone: id } })),
    outfit: [],
    eyewear: EYEWEAR.map(({ id, label }) => ({ id, label, appearance: { ...value, eyewear: id } })),
  }[tab];

  return (
    <View style={styles.editor}>
      <View style={[styles.preview, { height: previewHeight }]} accessible accessibilityLabel={closeUp ? 'Studio portrait' : 'Studio portrait and outfit fitting'}>
        {preview && (closeUp
          ? <PortraitImage photo={studioPortrait(preview)} face={STUDIO_FACE} width={previewWidth} height={previewHeight} radius={RADIUS.lg} />
          : (
            <View style={styles.wardrobePreview}>
              <PortraitImage photo={studioPortrait(preview)} face={STUDIO_FACE} width={studioWidth} height={previewHeight} radius={RADIUS.lg} />
              <View style={styles.fitting}>
                <View style={styles.fittingImage}><FullBody photo={preview} size={fittingSize} /></View>
                <Text variant="caption" muted center>Outfit fitting</Text>
              </View>
            </View>
          ))}
      </View>
      {section !== 'wardrobe' ? <View style={styles.row} accessibilityRole="tablist">
        {visibleTabs.map(({ id, label }) => (
          <Pressable key={id} style={[styles.tab, id === tab && styles.selected]} onPress={() => setTab(id)} accessibilityRole="tab" accessibilityState={{ selected: id === tab }}>
            <Text center variant="caption" weight="semibold">{label}</Text>
          </Pressable>
        ))}
      </View> : null}
      {tab === 'preset' ? (
        <View style={styles.presets}>
          {ARTIST_PRESETS.map(({ id, label, complexion, swatch }) => {
            const selected = (value.preset ?? 'black') === id;
            const photo = illustratedPhoto({ ...value, preset: id, tone: 'original' });
            return (
              <Pressable key={id} accessibilityRole="button" accessibilityLabel={label + ', ' + complexion} accessibilityState={{ selected }} onPress={() => onChange({ ...value, preset: id })} style={[styles.option, styles.preset, selected && styles.selected]}>
                {photo ? <PortraitImage photo={studioPortrait(photo)} face={STUDIO_FACE} width={56} height={56} radius={RADIUS.sm} /> : null}
                <Text center variant="caption" weight="semibold">{label}</Text>
                <View style={styles.complexion}><View style={[styles.swatch, { backgroundColor: swatch }]} /><Text variant="caption" muted>{complexion}</Text></View>
              </Pressable>
            );
          })}
        </View>
      ) : tab === 'outfit' ? (
        <>
          <View style={styles.row} accessibilityRole="tablist">
            {WARDROBE_CATEGORIES.map(({ id, label }) => (
              <Pressable key={id} style={[styles.tab, id === category && styles.selected]} onPress={() => setCategory(id)} accessibilityRole="tab" accessibilityState={{ selected: id === category }}>
                <Text center variant="caption" weight="semibold">{label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.presets}>
            {WARDROBE_CATEGORIES.find(({ id }) => id === category)?.options.map(({ id, label }) => {
              const appearance = { ...value, [category]: id };
              const photo = illustratedPhoto(appearance);
              if (!photo) return null;
              const selected = (value[category] ?? 'original') === id;
              return (
                <Pressable key={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={() => onChange(appearance)} style={[styles.option, styles.garment, selected && styles.selected]}>
                  <GarmentPreview photo={photo} category={category} />
                  <Text center variant="caption" weight="semibold">{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : <View style={styles.row}>
        {options.map(({ id, label, appearance }) => {
          const photo = illustratedPhoto(appearance);
          if (!photo) return null;
          const current = tab === 'tone' ? (hasAlternate ? value.tone ?? 'original' : 'original') : value[tab];
          const selected = (current ?? null) === id;
          const locked = tab === 'eyewear' && id === 'silver' && level < SILVER_FRAMES_LEVEL && !selected;
          const optionLabel = locked ? `${label} · Level ${SILVER_FRAMES_LEVEL}` : label;
          return (
            <Pressable key={id ?? 'none'} accessibilityRole="button" accessibilityLabel={optionLabel} accessibilityState={{ selected, disabled: locked }} disabled={locked} onPress={() => onChange(appearance)} style={[styles.option, selected && styles.selected]}>
              <PortraitImage photo={studioPortrait(photo)} face={STUDIO_FACE} width={64} height={64} radius={RADIUS.sm} />
              <Text center variant="caption" weight="semibold" muted={locked}>{optionLabel}</Text>
            </Pressable>
          );
        })}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: SPACING.sm },
  preview: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#1D1D31', borderRadius: RADIUS.lg },
  wardrobePreview: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  fitting: { alignItems: 'center', gap: SPACING.xs },
  fittingImage: { borderRadius: RADIUS.sm, overflow: 'hidden' },
  garmentPreview: { width: 82, height: 72, overflow: 'hidden', borderRadius: RADIUS.sm },
  row: { flexDirection: 'row', gap: SPACING.sm },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  preset: { flexBasis: '46%' },
  complexion: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  tab: { flex: 1, padding: SPACING.xs, minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, backgroundColor: COLORS.surface },
  option: { flex: 1, gap: SPACING.xs, alignItems: 'center', padding: SPACING.sm, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, backgroundColor: COLORS.surface },
  selected: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceSolid },
  garment: { flexBasis: '30%', flexGrow: 0, minWidth: 96, alignSelf: 'stretch' },
});
