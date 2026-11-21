import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import type { Beat } from '../../types/audio';

/** The part of FlatList's viewability report this reads. */
interface Viewable {
  index?: number | null;
  isViewable: boolean;
}

const VIEWABILITY = { itemVisiblePercentThreshold: 70, minimumViewTime: 120 };

/**
 * One beat per screen, snapping like a video feed. The beat you settle on is the
 * one you hear, so `onSettle` fires once the swipe has come to rest.
 */
export function BeatPager({
  beats,
  startIndex = 0,
  onSettle,
  renderPage,
}: {
  beats: Beat[];
  /** Where to open, so coming back to the Swipe finds the beat you left on. */
  startIndex?: number;
  onSettle: (index: number) => void;
  renderPage: (beat: Beat, active: boolean) => React.ReactNode;
}) {
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(startIndex);
  const settle = useRef(onSettle);
  useEffect(() => {
    settle.current = onSettle;
  });

  const onLayout = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 0 && h !== height) setHeight(h);
  };

  // FlatList refuses a viewability callback that changes during its life.
  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: Viewable[] }) => {
    const first = viewableItems.find((v) => v.isViewable);
    if (first?.index != null) {
      setIndex(first.index);
      settle.current(first.index);
    }
  });

  const render = useCallback(
    ({ item, index: i }: { item: Beat; index: number }) => (
      <View style={{ height }}>{renderPage(item, i === index)}</View>
    ),
    [renderPage, index, height]
  );

  return (
    <View style={styles.fill} onLayout={onLayout}>
      {height > 0 ? (
        <FlatList
          data={beats}
          keyExtractor={(b) => b.id}
          renderItem={render}
          pagingEnabled
          snapToInterval={height}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
          initialScrollIndex={Math.min(startIndex, Math.max(0, beats.length - 1))}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={VIEWABILITY}
          extraData={index}
          initialNumToRender={2}
          maxToRenderPerBatch={3}
          windowSize={5}
          showsVerticalScrollIndicator={false}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
