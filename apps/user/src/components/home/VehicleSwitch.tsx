import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { FONTS } from '@ongarage/shared';
import type { Vehicle } from '@ongarage/shared';
import { ARRIVED, DRIVE_END, DrivingVehicle, useDrive, visualScale } from '../VehicleArrival';

const REF_W = 168;
// Every type is drawn at the width that gives it the same visual weight (measured on the photos, see `visualScale`).
const widthFor = (type: string) => Math.round(REF_W * visualScale(type));
const IMG_W = Math.max(...['Sedan', 'Hatchback', 'SUV', 'Van', 'Pickup', 'Motorbike', 'Three-wheeler', 'Bus', 'Lorry'].map(widthFor)); // the widest a vehicle gets: the text keeps clear of it
const STAGE_H = 78;
const GROUND = 22; // where the vehicles' wheels touch, from the stage's bottom
const MAX_DOTS = 6;

const between = (t: Animated.Value, inputRange: number[], outputRange: number[]) => t.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

/** One vehicle standing in the header. When `play` it drives in first (the Account tab's arrival), and its name and plate come once it has stopped. */
const Standing: React.FC<{ vehicle: Vehicle; play: boolean; from: 1 | -1 }> = ({ vehicle, play, from }) => {
  const t = useDrive(play);
  const w = widthFor(vehicle.type);
  const h = w * 0.75;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.text, { opacity: between(t, [ARRIVED, ARRIVED + 0.4], [0, 1]), transform: [{ translateY: between(t, [ARRIVED, ARRIVED + 0.4], [8, 0]) }] }]}>
        <Text style={styles.name} numberOfLines={1}>{vehicle.name}</Text>
        <Text style={styles.plate}>{vehicle.plate}</Text>
      </Animated.View>
      {/* Every vehicle stands on the same ground line. */}
      <View style={[styles.car, { width: w, height: h, bottom: GROUND - h * 0.023 }]}>
        <DrivingVehicle type={vehicle.type} width={w} t={t} play={play} from={from} />
      </View>
    </View>
  );
};

/** The vehicle that was standing, leaving as the new one comes in (the carousel): it drives off the side the swipe pushed it toward, and its name and plate go with it. */
const Leaving: React.FC<{ vehicle: Vehicle; from: 1 | -1; onDone: () => void }> = ({ vehicle, from, onDone }) => {
  const reach = useWindowDimensions().width;
  const v = useRef(new Animated.Value(0)).current;
  const still = useRef(new Animated.Value(DRIVE_END)).current;
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    // Accelerating away (ease in), quicker than the arrival so the way is clear for the new one.
    const run = Animated.timing(v, { toValue: 1, duration: 650, easing: Easing.in(Easing.cubic), useNativeDriver: true });
    run.start(({ finished }) => finished && done.current());
    return () => run.stop();
  }, [v]);
  const w = widthFor(vehicle.type);
  const h = w * 0.75;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.text, { opacity: v.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -from * 60] }) }] }]}>
        <Text style={styles.name} numberOfLines={1}>{vehicle.name}</Text>
        <Text style={styles.plate}>{vehicle.plate}</Text>
      </Animated.View>
      <Animated.View style={[styles.car, { width: w, height: h, bottom: GROUND - h * 0.023, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -from * reach] }) }] }]}>
        <DrivingVehicle type={vehicle.type} width={w} t={still} play={false} from={from} />
      </Animated.View>
    </View>
  );
};

/**
 * Home's vehicle chooser: the vehicle stands in the header, and a swipe sideways brings the next one in, with the same arrival as the Account tab (it drives in from
 * the side of the swipe, brakes, and then its name and plate appear). It replaces the drop-down: the dots (or "3 / 10" when there are many) and the ‹ › arrows say there
 * are others and also work with a tap.
 */
export const VehicleSwitch: React.FC<{ name: string; vehicles: Vehicle[]; activeId?: string; onSelect: (id: string) => void }> = ({ name, vehicles, activeId, onSelect }) => {
  const count = vehicles.length;
  const idx = Math.max(0, vehicles.findIndex((v) => v.id === activeId));
  const [first] = useState(activeId);
  const [switched, setSwitched] = useState(false);
  // Set while rendering, so the new vehicle is never seen at rest before it drives in.
  if (!switched && activeId !== first) setSwitched(true);
  // The side the new vehicle comes from: the right for a later vehicle, the left for an earlier one.
  const lastIdx = useRef(idx);
  const lastVehicle = useRef(vehicles[idx]);
  const from = useRef<1 | -1>(1);
  // The one that was standing stays on screen while it leaves.
  const [leaving, setLeaving] = useState<{ vehicle: Vehicle; from: 1 | -1 } | null>(null);
  if (idx !== lastIdx.current) {
    from.current = idx > lastIdx.current ? 1 : -1;
    lastIdx.current = idx;
    if (lastVehicle.current && lastVehicle.current.id !== vehicles[idx]?.id) setLeaving({ vehicle: lastVehicle.current, from: from.current });
  }
  lastVehicle.current = vehicles[idx];
  const [swiped, setSwiped] = useState(false);

  const go = (by: number) => {
    const next = vehicles[idx + by];
    if (!next) return;
    setSwiped(true);
    onSelect(next.id);
  };
  const goRef = useRef(go);
  goRef.current = go;

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => goRef.current(g.dx < -50 || g.vx < -0.5 ? 1 : g.dx > 50 || g.vx > 0.5 ? -1 : 0),
    })
  ).current;

  return (
    <View accessibilityLabel={`Your vehicle ${vehicles[idx]?.name ?? ''}, swipe sideways for another`}>
      <View style={[styles.stage, webTouch]} {...pan.panHandlers}>
        <Text style={styles.hi} numberOfLines={1} pointerEvents="none">Hi {name},</Text>
        {!!leaving && <Leaving key={leaving.vehicle.id} vehicle={leaving.vehicle} from={leaving.from} onDone={() => setLeaving(null)} />}
        {!!vehicles[idx] && <Standing key={vehicles[idx].id} vehicle={vehicles[idx]} play={switched} from={from.current} />}
        {count > 1 && (
          // Under the vehicle, as it was beside the name: arrows with the position (dots for a few vehicles, "3 / 10" for many) and the swipe hint.
          <View style={styles.bottom} pointerEvents="box-none">
            <Pressable onPress={() => go(-1)} hitSlop={10} disabled={idx === 0} accessibilityRole="button" accessibilityLabel="Previous vehicle">
              <Text style={[styles.arrow, idx === 0 && styles.arrowOff]}>‹</Text>
            </Pressable>
            <View style={styles.dots}>
              {count <= MAX_DOTS ? (
                vehicles.map((v, i) => (
                  <Pressable key={v.id} onPress={() => onSelect(v.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Show ${v.name}`}>
                    <View style={[styles.dot, i === idx && styles.dotOn]} />
                  </Pressable>
                ))
              ) : (
                <Text style={styles.count}>{idx + 1} / {count}</Text>
              )}
            </View>
            <Pressable onPress={() => go(1)} hitSlop={10} disabled={idx === count - 1} accessibilityRole="button" accessibilityLabel="Next vehicle">
              <Text style={[styles.arrow, idx === count - 1 && styles.arrowOff]}>›</Text>
            </Pressable>
            {/* The hint stays until the owner has swiped once; the arrows also work with a tap. */}
            {!swiped && <Text style={styles.hintText}>swipe</Text>}
          </View>
        )}
      </View>
    </View>
  );
};

// On the web a sideways finger drag belongs to the vehicle, not to the browser.
const webTouch = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none' } : null) as object | null;

const styles = StyleSheet.create({
  hi: { position: 'absolute', left: 0, top: 0, fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodySemiBold, color: 'rgba(255, 255, 255, 0.88)' },
  stage: { height: STAGE_H },
  text: { position: 'absolute', left: 0, top: 26, right: IMG_W + 6 },
  label: { fontSize: 13, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: '#fcd535' },
  name: { fontSize: 25, lineHeight: 31, fontFamily: FONTS.titleBold, color: '#ffffff' },
  plate: { fontSize: 13.5, lineHeight: 19, fontFamily: FONTS.bodySemiBold, letterSpacing: 1.2, color: 'rgba(255, 255, 255, 0.72)' },
  car: { position: 'absolute', right: 0 },
  bottom: { position: 'absolute', right: 0, bottom: 0, width: IMG_W, height: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  side: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 2 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255, 255, 255, 0.4)' },
  dotOn: { width: 18, backgroundColor: '#fcd535' },
  count: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: 'rgba(255, 255, 255, 0.8)' },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hintText: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: 'rgba(255, 255, 255, 0.7)' },
  arrow: { fontSize: 22, lineHeight: 24, color: 'rgba(255, 255, 255, 0.9)', paddingHorizontal: 2 },
  arrowOff: { opacity: 0.3 },
});
