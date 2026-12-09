import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, PanResponder, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { FONTS, VehicleIcon3D } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';

const ALL = '__all__';
const STEP = 24; // degrees between neighbours (the animation lab's "step")
let R = 250; // the arc's radius from the chip (0.62 of the screen's width)
// The dial is centred on the bottom-right corner, where the thumb pivots: the arc sweeps from the bottom (180°) to the right edge (270°), and the chosen vehicle rests
// about two thirds of the way up it.
const HOME = 235;
// Dragging along the arc (towards the bottom-left, the later vehicles) as a direction.
const TANGENT = { x: Math.sin((HOME * Math.PI) / 180), y: -Math.cos((HOME * Math.PI) / 180) };
const BIG = 96;
const TICK = STEP / 3; // degrees between the dial's ticks
const PX = 100; // one step along the arc, in px (about)
const IDX = Array.from({ length: 21 }, (_, i) => -2.5 + i * 0.25);
const pt = (d: number) => { const a = ((HOME - d * STEP) * Math.PI) / 180; return { x: R * Math.cos(a), y: R * Math.sin(a) }; };

type Item = { id: string; label: string; plate: string; type?: string; all?: boolean };

/**
 * Bids / Activity vehicle chooser: the owner's vehicles ride on an arc that fans out from the chip at the top right. The chosen one rests diagonally below-left of the
 * chip, the others curve away on either side; drag along the arc (or tap a neighbour) to turn it. The first stop is "every vehicle". Tap the chosen one, or outside, to close.
 */
export const VehicleArcPicker: React.FC<{ visible: boolean; onClose: () => void; anchorRef: React.RefObject<View | null>; /** One vehicle only, with no every-vehicle stop. */ single?: boolean }> = ({ visible, onClose, anchorRef, single }) => {
  const { vehicles, activeVehicle, showAllVehicles, setActiveVehicleId, setShowAllVehicles } = useVehicles();
  const { width: screenW, height: screenH } = useWindowDimensions();
  R = Math.min(290, Math.round(screenW * 0.62)); // the lab's "radius" 0.62 of the screen's width
  const items: Item[] = [
    ...(single || vehicles.length < 2 ? [] : [{ id: ALL, label: 'සියලු වාහන', plate: `ඔබගේ වාහන ${vehicles.length}ම`, type: vehicles[0]?.type, all: true }]),
    ...vehicles.map((v) => ({ id: v.id, label: v.name, plate: v.plate, type: v.type })),
  ];
  const current = !single && showAllVehicles && items[0]?.all ? 0 : Math.max(0, items.findIndex((i) => i.id === activeVehicle.id));
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const pos = useRef(new Animated.Value(current)).current;
  const at = useRef(current);
  const start = useRef(current);
  const [live, setLive] = useState(current);
  const count = items.length;
  const pick = useRef<(i: number) => void>(() => {});
  pick.current = (i) => {
    const it = items[i];
    if (!it) return;
    if (it.all) setShowAllVehicles(true);
    else {
      setActiveVehicleId(it.id);
      if (!single) setShowAllVehicles(false);
    }
  };

  useEffect(() => {
    if (!visible) { setOrigin(null); return; }
    at.current = current; pos.setValue(current); setLive(current);
    // The dial's centre: just past the bottom-right corner of the screen.
    setOrigin({ x: screenW + 4, y: screenH - 40 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  useEffect(() => {
    const id = pos.addListener(({ value }) => setLive(Math.min(count - 1, Math.max(0, Math.round(value)))));
    return () => pos.removeListener(id);
  }, [pos, count]);

  const go = (to: number, velocity = 0) => {
    const next = Math.min(count - 1, Math.max(0, to));
    Animated.spring(pos, { toValue: next, velocity, stiffness: 130, damping: 18.2, useNativeDriver: true } /* damping ratio 0.8 of the lab */).start();
    if (next !== at.current) { at.current = next; pick.current(next); }
  };
  const goRef = useRef(go);
  goRef.current = go;
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      // Any drag anywhere on the screen turns the dial, even one that begins on a vehicle; a tap still reaches the vehicle or the backdrop.
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => pos.stopAnimation((v) => (start.current = v)),
      // Along the arc where the chosen vehicle rests, "forward" is down and to the left.
      onPanResponderMove: (_, g) => pos.setValue(Math.min(count - 1, Math.max(0, start.current + (g.dx * TANGENT.x + g.dy * TANGENT.y) / PX))),
      onPanResponderRelease: (_, g) => goRef.current(Math.round(start.current + ((g.dx + g.vx * 90) * TANGENT.x + (g.dy + g.vy * 90) * TANGENT.y) / PX)),
      onPanResponderTerminate: () => goRef.current(at.current),
    })
  ).current;

  const shown = items[live];
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close vehicle chooser" />
      {origin && (
        <View style={[StyleSheet.absoluteFill, webTouch]} pointerEvents="box-none" {...pan.panHandlers}>
          {/* The dial: a ring of ticks that turns with the vehicles (only the quarter in the corner is on the screen). */}
          <Animated.View pointerEvents="none" style={[styles.ring, { left: origin.x, top: origin.y, transform: [{ rotate: pos.interpolate({ inputRange: [0, Math.max(1, count - 1)], outputRange: ['0deg', `${Math.max(1, count - 1) * STEP}deg`] }) }] }]}>
            {Array.from({ length: Math.round(360 / TICK) }, (_, k) => {
              const deg = k * TICK;
              const a = (deg * Math.PI) / 180;
              return <View key={k} style={[styles.tick, { left: R * Math.cos(a) - 7, top: R * Math.sin(a) - 2, transform: [{ rotate: `${deg + 90}deg` }] }]} />;
            })}
          </Animated.View>
          {items.map((it, i) => {
            const d = Animated.subtract(i, pos);
            const x = d.interpolate({ inputRange: IDX, outputRange: IDX.map((v) => pt(v).x), extrapolate: 'clamp' });
            const y = d.interpolate({ inputRange: IDX, outputRange: IDX.map((v) => pt(v).y), extrapolate: 'clamp' });
            const scale = d.interpolate({ inputRange: IDX, outputRange: IDX.map((v) => { const a = Math.abs(v); return a <= 1 ? 0.55 + 0.85 * Math.pow(1 - a, 2) : 0.5 - 0.1 * Math.min(1, a - 1); }), extrapolate: 'clamp' });
            const opacity = d.interpolate({ inputRange: IDX, outputRange: IDX.map((v) => Math.max(0, 1 - Math.pow(Math.abs(v) / 2.4, 1.3))), extrapolate: 'clamp' });
            return (
              <Animated.View key={it.id} pointerEvents={Math.abs(i - live) > 2 ? 'none' : 'auto'} style={[styles.item, { left: origin.x - BIG / 2, top: origin.y - BIG / 2, opacity, transform: [{ translateX: x }, { translateY: y }, { scale }] }]}>
                <Pressable onPress={() => (i === live ? onClose() : go(i))} accessibilityRole="button" accessibilityLabel={`Vehicle ${it.label}`} accessibilityState={{ selected: i === live }}>
                  {it.all ? (
                    <View style={styles.stack}>
                      {vehicles.slice(0, 3).map((v, k) => (
                        <View key={v.id} style={[styles.stackItem, { left: k * 20, zIndex: 3 - k, opacity: 1 - k * 0.2 }]}>
                          <VehicleIcon3D type={v.type} size={62} />
                        </View>
                      ))}
                    </View>
                  ) : (
                    <VehicleIcon3D type={it.type ?? 'Sedan'} size={BIG} />
                  )}
                </Pressable>
              </Animated.View>
            );
          })}
          {/* The chosen vehicle's name and plate, in the corner the arc curves around. */}
          {!!shown && (
            <View style={[styles.label, { top: Math.round(screenH * 0.73), left: 32 }]} pointerEvents="none">
              <Text style={styles.name} numberOfLines={1}>{shown.label}</Text>
              <Text style={styles.plate}>{shown.plate}</Text>
              <Text style={styles.hint}>{live + 1} / {count}</Text>
              <Text style={styles.hint}>වාහනය තෝරන්න ↻</Text>
            </View>
          )}
        </View>
      )}
    </Modal>
  );
};

const webTouch = (Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none' } : null) as object | null;

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(14, 30, 86, 0.95)' },
  ring: { position: 'absolute', width: 0, height: 0 },
  item: { position: 'absolute', width: BIG, height: BIG, alignItems: 'center', justifyContent: 'center' },
  stack: { width: 96, height: 90, alignItems: 'center', justifyContent: 'center' },
  stackItem: { position: 'absolute', top: 16 },
  label: { position: 'absolute', alignItems: 'flex-start', maxWidth: 180 },
  tick: { position: 'absolute', width: 14, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.38)' },
  name: { fontSize: 28, lineHeight: 34, fontFamily: FONTS.titleBold, color: '#ffffff' },
  plate: { fontSize: 13.5, lineHeight: 19, fontFamily: FONTS.bodySemiBold, letterSpacing: 1.2, color: '#facc15' },
  hint: { marginTop: 2, fontSize: 12, lineHeight: 17, fontFamily: FONTS.bodyRegular, color: 'rgba(255,255,255,0.75)' },
});
