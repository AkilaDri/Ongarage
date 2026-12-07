import React, { useRef, useState } from 'react';
import { GestureResponderEvent, PanResponder, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, themedStyles } from '@ongarage/shared';
import { martSwap } from '../../utils/martInk';

export type RangeStop = { key: string; label: string; /** What the stop reaches, shown under its label: the fact the owner decides by. */ count?: string };

/**
 * A slider with a few fixed stops (OnMart's search range): the thumb snaps to the nearest stop while it is dragged, and a touch on a stop or its label jumps
 * to it. Every stop is named and shows what it reaches, so no option is hidden until the thumb moves. Stops are evenly spaced because they are an order, not distances.
 */
export const RangeSlider: React.FC<{ stops: RangeStop[]; index: number; onChange: (index: number) => void }> = ({ stops, index, onChange }) => {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const indexRef = useRef(index);
  indexRef.current = index;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const n = stops.length;

  const pick = (e: GestureResponderEvent) => {
    const cell = widthRef.current / n;
    if (!cell) return;
    const i = Math.min(n - 1, Math.max(0, Math.floor(e.nativeEvent.locationX / cell)));
    if (i !== indexRef.current) onChangeRef.current(i);
  };
  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: pick,
      onPanResponderMove: pick,
    })
  ).current;

  const cell = width / n;
  const x = (i: number) => (i + 0.5) * cell;
  return (
    <View
      style={styles.wrap}
      onLayout={(e) => {
        widthRef.current = e.nativeEvent.layout.width;
        setWidth(e.nativeEvent.layout.width);
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Search range"
      accessibilityValue={{ text: [stops[index].label, stops[index].count].filter(Boolean).join(' · ') }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(Math.min(n - 1, Math.max(0, index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
      {...responder.panHandlers}
    >
      <View style={styles.trackBox} pointerEvents="none">
        <View style={[styles.track, { left: x(0), width: x(n - 1) - x(0) }]} />
        <View style={[styles.fill, { left: x(0), width: x(index) - x(0) }]} />
        {stops.map((s, i) => (
          <View key={s.key} style={[styles.dot, { left: x(i) - 5 }, i <= index && styles.dotOn]} />
        ))}
        <View style={[styles.thumb, { left: x(index) - THUMB / 2 }]} />
      </View>
      <View style={styles.labels} pointerEvents="none">
        {stops.map((s, i) => (
          <View key={s.key} style={styles.cell}>
            <Text style={[styles.label, i === index && styles.labelOn]} numberOfLines={1}>
              {s.label}
            </Text>
            {!!s.count && (
              <Text style={styles.count} numberOfLines={1}>
                {s.count}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
};

const THUMB = 28;

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { paddingTop: 4 },
    trackBox: { height: 44, justifyContent: 'center' },
    track: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: Colors.subtleBorder },
    fill: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: martSwap('#1a73e8') },
    dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.subtleBorder },
    dotOn: { backgroundColor: martSwap('#1a73e8') },
    thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: martSwap('#1a73e8'), borderWidth: 3, borderColor: '#ffffff', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
    labels: { flexDirection: 'row' },
    cell: { flex: 1, alignItems: 'center', gap: 2, paddingBottom: 4 },
    label: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    labelOn: { color: martSwap('#1a73e8'), fontFamily: FONTS.bodyBold },
    count: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  })
);
