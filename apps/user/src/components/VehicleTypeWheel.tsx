import React, { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, themedStyles, VEHICLE_TYPES, VehicleIcon3D } from '@ongarage/shared';

const STEP = 92;
const BIG = 100;
// A real circle: the vehicles ride on an arc of radius R, each tilting with the curve, so a thumb sweeping across turns it like a dial.
const R = 900; // a gentle curve: the arc is felt in the tilt more than in the drop
const IDX = Array.from({ length: 25 }, (_, i) => -3 + i * 0.25);
const ANGLE = IDX.map((d) => (d * STEP) / R);
const ARC_X = ANGLE.map((a) => R * Math.sin(a));
const ARC_Y = ANGLE.map((a) => R * (1 - Math.cos(a)));

const curve = (f: (d: number) => number) => IDX.map(f);
// The chosen vehicle is clearly the largest (1.25x); the rest fall away to about a third.
const focus = (d: number) => { const a = Math.min(3, Math.abs(d)); return a <= 1 ? 0.52 + 0.73 * Math.pow(1 - a, 2) : 0.52 - 0.18 * ((a - 1) / 2); };
// Visual weight: a motorbike or three-wheeler fills its picture, a bus or sedan is long and low, so each is scaled to look as heavy as the rest.
const FILL: Record<string, number> = { Sedan: 0.462, Hatchback: 0.533, SUV: 0.554, Van: 0.597, Pickup: 0.46, Motorbike: 0.873, 'Three-wheeler': 0.872, Bus: 0.434, Lorry: 0.521 };
const weightOf = (type: string) => Math.min(1.2, Math.max(0.78, Math.pow(0.55 / (FILL[type] ?? 0.55), 0.5)));

/**
 * The vehicle types on an arc: the chosen one large in the middle, the others smaller and fading along the curve at each side.
 * Drag sideways to turn it (it springs into place); tap a neighbour to bring it forward.
 */
export const VehicleTypeWheel: React.FC<{ value: string; onChange: (id: string) => void; /** A smaller wheel, for a sticky header. */ compact?: boolean; /** Shown to the right of the chosen vehicle (its name and plate); the vehicle then stands left of centre. */ side?: React.ReactNode; /** The side block is wanted: the vehicle then slides left to make room. */ showSide?: boolean; /** Called with true when a drag starts turning the wheel, false once it is let go. */ onTurn?: (turning: boolean) => void; /** A straight row instead of the arc (once details have been typed, changing the type is a plain sideways slide). */ flat?: boolean }> = ({ value, onChange, compact, side, showSide, onTurn, flat }) => {
  const arc = useRef(new Animated.Value(flat ? 0 : 1)).current;
  useEffect(() => {
    Animated.spring(arc, { toValue: flat ? 0 : 1, stiffness: 80, damping: 14, useNativeDriver: true }).start();
  }, [flat, arc]);
  const turn = useRef(onTurn);
  turn.current = onTurn;
  const shift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(shift, { toValue: side && showSide ? 1 : 0, stiffness: 60, damping: 12, useNativeDriver: true }).start();
  }, [side, showSide, shift]);
  const k = compact ? 0.8 : 1;
  const [turned, setTurned] = useState(false);
  const index = Math.max(0, VEHICLE_TYPES.findIndex((t) => t.id === value));
  const pos = useRef(new Animated.Value(index)).current;
  const at = useRef(index);
  const start = useRef(index);
  const [width, setWidth] = useState(0);
  const change = useRef(onChange);
  change.current = onChange;

  const go = (to: number, velocity = 0) => {
    turn.current?.(false);
    const next = Math.min(VEHICLE_TYPES.length - 1, Math.max(0, to));
    Animated.spring(pos, { toValue: next, velocity, stiffness: 60, damping: 11, mass: 1, useNativeDriver: true }).start();
    if (next !== at.current) {
      at.current = next;
      setTurned(true);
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
      // Only a clearly sideways drag turns the wheel; a downward one is left to the sheet, which closes on it.
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        turn.current?.(true);
        pos.stopAnimation((v) => (start.current = v));
      },
      onPanResponderMove: (_, g) => pos.setValue(Math.min(VEHICLE_TYPES.length - 1, Math.max(0, start.current - g.dx / STEP))),
      onPanResponderRelease: (_, g) => go(Math.round(start.current - (g.dx + g.vx * 90) / STEP)),
      onPanResponderTerminate: () => go(at.current),
    })
  ).current;

  // The name and the dots follow the wheel as it turns, not only once it has been let go.
  const [live, setLive] = useState(index);
  useEffect(() => {
    const id = pos.addListener(({ value: v }) => setLive((was) => { const n = Math.min(VEHICLE_TYPES.length - 1, Math.max(0, Math.round(v))); return n === was ? was : n; }));
    return () => pos.removeListener(id);
  }, [pos]);
  const current = VEHICLE_TYPES[live];
  return (
    <View>
      <View style={[styles.stage, compact && styles.stageCompact, webTouch]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} {...pan.panHandlers} accessibilityLabel="Vehicle type, drag sideways">
        {width > 0 &&
          VEHICLE_TYPES.map((t, i) => {
            const d = Animated.subtract(i, pos);
            const x = d.interpolate({ inputRange: IDX, outputRange: ARC_X.map((v) => v * k), extrapolate: 'clamp' });
            const y = Animated.multiply(d.interpolate({ inputRange: IDX, outputRange: ARC_Y.map((v) => v * k), extrapolate: 'clamp' }), arc);
            const rotate = Animated.multiply(d.interpolate({ inputRange: IDX, outputRange: ANGLE, extrapolate: 'clamp' }), arc).interpolate({ inputRange: [-1, 1], outputRange: ['-57.3deg', '57.3deg'], extrapolate: 'clamp' });
            const scale = d.interpolate({ inputRange: IDX, outputRange: curve((v) => focus(v) * weightOf(t.id) * k), extrapolate: 'clamp' });
            const opacity = d.interpolate({ inputRange: IDX, outputRange: curve((v) => Math.max(0, 1 - Math.pow(Math.abs(v) / 2.6, 1.2) * 0.9 - (Math.abs(v) > 0.5 ? 0.12 : 0))), extrapolate: 'clamp' });
            // Once details are being filled in, only the chosen vehicle stays: the others fade right out and it grows a little.
            const opacityShown = i !== index ? Animated.multiply(opacity, shift.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })) : opacity;
            return (
              <Animated.View
                key={t.id}
                pointerEvents={Math.abs(i - index) > 2 || (side && showSide && i !== index) ? 'none' : 'auto'}
                style={[styles.item, { left: width / 2 - BIG / 2, opacity: opacityShown, transform: [{ translateX: Animated.add(x, Animated.multiply(shift, -width * 0.2)) }, { translateY: y }, { rotate }, { scale: i === index ? Animated.multiply(scale, shift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] })) : scale }] }]}
              >
                <Pressable onPress={() => go(i)} accessibilityRole="button" accessibilityLabel={`Vehicle type ${t.label}`} accessibilityState={{ selected: i === index }}>
                  <VehicleIcon3D type={t.id} size={BIG} />
                </Pressable>
              </Animated.View>
            );
          })}
        {side && width > 0 && (
          <View style={[styles.side, { left: width * 0.5 }]} pointerEvents="none">
            {side}
          </View>
        )}
      </View>
      <Text style={styles.label}>{current.label}</Text>
      {/* The steps, with a hint that they turn: it goes once the wheel has been turned. */}
      <View style={styles.dots}>
        <Text style={[styles.hint, live === 0 && styles.hintOff]}>‹</Text>
        {VEHICLE_TYPES.map((t, i) => (
          <View key={t.id} style={[styles.dot, i === live && styles.dotOn]} />
        ))}
        <Text style={[styles.hint, live === VEHICLE_TYPES.length - 1 && styles.hintOff]}>›</Text>
        {!turned && <Text style={styles.hintWord}>swipe</Text>}
      </View>
    </View>
  );
};

const webTouch = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none' } : null) as object | null;

const styles = themedStyles(() =>
  StyleSheet.create({
    stage: { height: 156, overflow: 'hidden' },
    side: { position: 'absolute', top: 0, bottom: 0, right: 6, justifyContent: 'center', gap: 6, alignItems: 'flex-start' },
    stageCompact: { height: 128 },
    hint: { fontSize: 18, lineHeight: 12, color: Colors.primary, fontFamily: FONTS.bodyBold },
    hintOff: { opacity: 0.25 },
    hintWord: { fontSize: 12, color: Colors.textMuted, fontFamily: FONTS.bodyRegular, marginLeft: 4 },
    item: { position: 'absolute', top: 10, width: BIG },
    label: { textAlign: 'center', fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.primary },
    dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 4 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.subtleBorder },
    dotOn: { width: 18, backgroundColor: Colors.primary },
  })
);
