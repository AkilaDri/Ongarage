import React, { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, themedStyles, VEHICLE_TYPES, VehicleIcon3D } from '@ongarage/shared';

const STEP = 92;
const BIG = 92;
const IDX = [-3, -2, -1, 0, 1, 2, 3];

/**
 * The vehicle types on an arc: the chosen one large in the middle, the others smaller and fading along the curve at each side.
 * Drag sideways to turn it (it springs into place); tap a neighbour to bring it forward.
 */
export const VehicleTypeWheel: React.FC<{ value: string; onChange: (id: string) => void }> = ({ value, onChange }) => {
  const index = Math.max(0, VEHICLE_TYPES.findIndex((t) => t.id === value));
  const pos = useRef(new Animated.Value(index)).current;
  const at = useRef(index);
  const start = useRef(index);
  const [width, setWidth] = useState(0);
  const change = useRef(onChange);
  change.current = onChange;

  const go = (to: number, velocity = 0) => {
    const next = Math.min(VEHICLE_TYPES.length - 1, Math.max(0, to));
    Animated.spring(pos, { toValue: next, velocity, stiffness: 60, damping: 11, mass: 1, useNativeDriver: true }).start();
    if (next !== at.current) {
      at.current = next;
      change.current(VEHICLE_TYPES[next].id);
    }
  };
  // Follows a change made elsewhere.
  useEffect(() => {
    if (index !== at.current) go(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        pos.stopAnimation((v) => (start.current = v));
      },
      onPanResponderMove: (_, g) => pos.setValue(Math.min(VEHICLE_TYPES.length - 1, Math.max(0, start.current - g.dx / STEP))),
      onPanResponderRelease: (_, g) => go(Math.round(start.current - (g.dx + g.vx * 90) / STEP)),
      onPanResponderTerminate: () => go(at.current),
    })
  ).current;

  const current = VEHICLE_TYPES[index];
  return (
    <View>
      <View style={[styles.stage, webTouch]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} {...pan.panHandlers} accessibilityLabel="Vehicle type, drag sideways">
        {width > 0 &&
          VEHICLE_TYPES.map((t, i) => {
            const d = Animated.subtract(i, pos);
            const x = Animated.multiply(d, STEP);
            const y = d.interpolate({ inputRange: IDX, outputRange: [34, 20, 8, 0, 8, 20, 34], extrapolate: 'clamp' });
            const scale = d.interpolate({ inputRange: IDX, outputRange: [0.4, 0.5, 0.64, 1, 0.64, 0.5, 0.4], extrapolate: 'clamp' });
            const opacity = d.interpolate({ inputRange: IDX, outputRange: [0, 0.3, 0.6, 1, 0.6, 0.3, 0], extrapolate: 'clamp' });
            return (
              <Animated.View
                key={t.id}
                pointerEvents={Math.abs(i - index) > 2 ? 'none' : 'auto'}
                style={[styles.item, { left: width / 2 - BIG / 2, opacity, transform: [{ translateX: x }, { translateY: y }, { scale }] }]}
              >
                <Pressable onPress={() => go(i)} accessibilityRole="button" accessibilityLabel={`Vehicle type ${t.label}`} accessibilityState={{ selected: i === index }}>
                  <VehicleIcon3D type={t.id} size={BIG} />
                </Pressable>
              </Animated.View>
            );
          })}
      </View>
      <Text style={styles.label}>{current.label}</Text>
      <View style={styles.dots}>
        {VEHICLE_TYPES.map((t, i) => (
          <View key={t.id} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
};

const webTouch = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none' } : null) as object | null;

const styles = themedStyles(() =>
  StyleSheet.create({
    stage: { height: 120, overflow: 'hidden' },
    item: { position: 'absolute', top: 6, width: BIG },
    label: { textAlign: 'center', fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.primary },
    dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 6 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.subtleBorder },
    dotOn: { width: 18, backgroundColor: Colors.primary },
  })
);
