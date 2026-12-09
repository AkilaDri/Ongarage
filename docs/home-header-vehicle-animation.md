# Home header: vehicle swipe and arrival animation

Hand-off for making variations. Written for a Claude Code session that will build several variants of this animation.

## What the owner sees
- The sky-blue Home header holds a greeting ("Hi <name>,"), the chosen vehicle's name and plate on the left, and the vehicle photo standing on the right.
- Swipe sideways on the header (or tap the ‹ › arrows or a dot) to change vehicle. A swipe left brings the next vehicle in from the right, a swipe right brings the previous one in from the left.
- There is no outgoing vehicle. The new one drives in from the swipe side, with a motion trail and speed lines, brakes with a small nose dip and a headlight blink (only when coming from the right), then stops. The name and plate fade in only after it has stopped (they rise 8 px while fading).
- Under it: ‹ arrow, dots (up to 6; above that "3 / 10"), › arrow, and a "swipe" hint that goes after the first swipe. Arrows grey out at the ends.
- The same animation runs on the Account tab's vehicle card (`ProfileScreen.tsx` through `VehicleArrival`), so both share one engine.

## How it is built
- One clock, `t` (seconds), is a single `Animated.Value` run linearly from 0 to `END` once, by `useDrive(play)`. Every moving part is an interpolation of `t` (`between`, `glide`), so a variant is mostly a change of the keyframes.
- Timing constants (in `VehicleArrival.tsx`): `ENTER` 1.5 s drive-in, `DIP` 2.2 deg nose dip, `LINES` 0.7 line opacity, `SHADOW` 0.5, `TEXT_FROM` = `ENTER * 1.05` (when the text starts), `END` = `ENTER * 1.7`.
- Drive-in is an ease-out cubic written as a 21-point table, because the native driver does not support `easing` in `interpolate`.
- Native-driver limits that bit before: no interpolation `easing`; an `Animated.Value` stops its animation when every node attached to it unmounts, so key by stable roles, not per-vehicle ids; the `t` clock here uses `useNativeDriver: false`.
- Each vehicle is a keyed `Standing` component (`key={vehicle.id}`), so a change remounts it and replays the arrival. The first vehicle on screen does not play (`play` is false until the first change).
- Size compensation: the photos are 4:3 canvases with different amounts of the picture filled, so a bike is tall and a bus is flat. `widthFor(type)` gives each type a width of `REF_W * sqrt(REF_FILL / HEIGHT_FILL[type])` so every vehicle has about the same visual area. All vehicles stand on one ground line (`GROUND`).
- Reduced motion: `useDrive` jumps straight to `END` when the OS asks for reduced motion.
- Gesture: a `PanResponder` that captures a clearly horizontal drag (|dx| > 10 and 1.4 times |dy|), releases at dx beyond 50 or velocity beyond 0.5, and refuses to give the gesture back. On the web a `touchAction: 'pan-y'` style keeps the browser from taking the drag.
- Theming and fonts: `FONTS` from `@ongarage/shared`; the header colours here are fixed white and amber `#facc15` because the header is a fixed sky-blue / navy band. Photos come from `VEHICLE_PHOTOS` in `@ongarage/shared`, keyed by vehicle type (`Sedan`, `Hatchback`, `SUV`, `Van`, `Pickup`, `Motorbike`, `Three-wheeler`, `Bus`, `Lorry`).
- Repo rules to keep: UI text is Sinhala except proper nouns; never `Alert.alert`; run `npm run typecheck` from the repo root; check at 412 x 915.

## Ideas for variants (all just different keyframes on `t`)
- Slide and settle with overshoot (spring) instead of drive-and-brake.
- Parallax: name and plate slide the other way as the vehicle arrives.
- Wheel-roll: rotate the wheels by distance travelled (needs separate wheel art).
- Crossfade with scale (no travel), for reduced-motion users.
- Carousel: keep the previous vehicle visible, sliding out opposite.
- Garage-door reveal: a shutter rises to show the vehicle.

## Files
- `apps/user/src/components/home/VehicleSwitch.tsx` (the Home header stage, below)
- `apps/user/src/components/VehicleArrival.tsx` (the animation engine, below)
- used by `apps/user/src/components/home/HomeHeader.tsx` as `<VehicleSwitch name={fullName} vehicles={vehicles} activeId={vehicleId} onSelect={...} />`

## `VehicleSwitch.tsx`
```tsx
import React, { useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS } from '@ongarage/shared';
import type { Vehicle } from '@ongarage/shared';
import { ARRIVED, DrivingVehicle, useDrive } from '../VehicleArrival';

// The photos are 4:3 canvases that all span the full width and stand on one ground line, so a bike or a three-wheeler is tall and a bus or a sedan is flat.
// What fills the eye is the area, so each type gets the width that gives every vehicle about the same footprint: flat ones wider, tall ones narrower.
const HEIGHT_FILL: Record<string, number> = { Sedan: 0.462, Hatchback: 0.533, SUV: 0.554, Van: 0.597, Pickup: 0.46, Motorbike: 0.873, 'Three-wheeler': 0.872, Bus: 0.434, Lorry: 0.521 };
const REF_FILL = 0.462;
const REF_W = 168;
const widthFor = (type: string) => Math.round(REF_W * Math.sqrt(REF_FILL / (HEIGHT_FILL[type] ?? REF_FILL)));
const IMG_W = widthFor('Bus'); // the widest a vehicle gets: the text keeps clear of it
const STAGE_H = 96;
const GROUND = 30; // where the vehicles' wheels touch, from the stage's bottom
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
  const from = useRef<1 | -1>(1);
  if (idx !== lastIdx.current) {
    from.current = idx > lastIdx.current ? 1 : -1;
    lastIdx.current = idx;
  }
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
        {!!vehicles[idx] && <Standing key={vehicles[idx].id} vehicle={vehicles[idx]} play={switched} from={from.current} />}
        {count > 1 && (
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
  label: { fontSize: 13, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: '#facc15' },
  name: { fontSize: 25, lineHeight: 31, fontFamily: FONTS.titleBold, color: '#ffffff' },
  plate: { fontSize: 13.5, lineHeight: 19, fontFamily: FONTS.bodySemiBold, letterSpacing: 1.2, color: 'rgba(255, 255, 255, 0.72)' },
  car: { position: 'absolute', right: 0 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 24, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255, 255, 255, 0.4)' },
  dotOn: { width: 18, backgroundColor: '#facc15' },
  count: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: 'rgba(255, 255, 255, 0.8)' },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hintText: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: 'rgba(255, 255, 255, 0.7)' },
  arrow: { fontSize: 22, lineHeight: 24, color: 'rgba(255, 255, 255, 0.9)', paddingHorizontal: 2 },
  arrowOff: { opacity: 0.3 },
});
```

## `VehicleArrival.tsx`
```tsx
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { VEHICLE_PHOTOS } from '@ongarage/shared';

/*
 * A newly chosen vehicle arriving in its own card: it drives in from the right, brakes (nose dip, a blink of the headlight), stops at
 * the left, and only then do its name and plate appear. "1 · Drive in & stop" from the OnGarage Animation Lab, with the owner's settings.
 */
const ENTER = 1.5;
const DIP = 2.2;
const LINES = 0.7;
const SHADOW = 0.5;
// The name and plate come once the vehicle has settled.
const TEXT_FROM = ENTER * 1.05;
const END = ENTER * 1.7;
/** Seconds until a driven-in vehicle is standing: what comes with it can start then. */
export const ARRIVED = TEXT_FROM;
export const DRIVE_END = END;

// The vehicle's width in its place on the Account card (the photos are 4:3).
const W = 118;

type Props = {
  vehicleId: string;
  type: string;
  /** The name, plate and switch button beside the vehicle. */
  children: React.ReactNode;
  onPressVehicle?: () => void;
  /** The side the new vehicle drives in from: 1 from the right (the default), -1 from the left (a swipe to the right). */
  from?: 1 | -1;
  /** Shows the vehicle as a black silhouette: the empty place at the end of the list, for adding one. */
  ghost?: boolean;
};

/** The vehicle with its details beside it. It stands still when the page opens; choosing another vehicle drives that one in. */
export const VehicleArrival: React.FC<Props> = (props) => {
  const id = props.vehicleId + (props.ghost ? ':add' : '');
  const [first] = useState(id);
  const [switched, setSwitched] = useState(false);
  // Set while rendering, so the new vehicle is never seen at rest before it drives in.
  if (!switched && id !== first) setSwitched(true);
  return <Row key={id} {...props} play={switched} />;
};

/** The animation's clock, in seconds, running once from the moment it is mounted with `play`. */
export const useDrive = (play: boolean) => {
  const t = useRef(new Animated.Value(play ? 0 : END)).current;
  useEffect(() => {
    if (!play) return;
    let live = true;
    const run = Animated.timing(t, { toValue: END, duration: END * 1000, easing: Easing.linear, useNativeDriver: false });
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (!live) return;
      if (still) t.setValue(END);
      else run.start();
    });
    return () => {
      live = false;
      run.stop();
    };
  }, [play, t]);
  return t;
};

const between = (t: Animated.Value, inputRange: number[], outputRange: number[]) => t.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
/** A value that slows into place between two moments (ease out). */
const glide = (t: Animated.Value, from: number, to: number, a: number, b: number) => {
  const steps = Array.from({ length: 21 }, (_, i) => i / 20);
  return between(t, steps.map((u) => a + (b - a) * u), steps.map((u) => from + (to - from) * (1 - Math.pow(1 - u, 3))));
};

/**
 * The vehicle itself, driving into a slot `width` wide. `from` 1 drives in nose first from the right; -1 comes from the left, backing in
 * (the photos all face left), so it has no headlight blink.
 */
export const DrivingVehicle: React.FC<{ type: string; width: number; t: Animated.Value; play: boolean; from?: 1 | -1; ghost?: boolean }> = ({ type, width: w, t, play, from = 1, ghost }) => {
  const h = w * 0.75;
  // It starts beyond the screen's edge.
  const reach = useWindowDimensions().width;
  const at = (inputRange: number[], outputRange: number[]) => between(t, inputRange, outputRange);
  const photo = VEHICLE_PHOTOS[type] ?? VEHICLE_PHOTOS.Sedan;
  const size = { width: w, height: h };
  const ink = ghost ? { tintColor: '#0f172a' } : null;
  const x = glide(t, from * reach, 0, 0, ENTER);
  const dip = at([ENTER * 0.9, ENTER * 1.12, ENTER * 1.35], [0, -DIP, 0]).interpolate({ inputRange: [-DIP, 0], outputRange: [`${-DIP * from}deg`, '0deg'] });
  // Fast: faded copies trail behind and read as motion blur.
  const trail = at([0, ENTER * 0.15, ENTER * 0.6], [0.35, 0.3, 0]);

  return (
    <View style={size}>
      <Animated.View style={[styles.shadow, { opacity: glide(t, 0, SHADOW, 0, ENTER), transform: [{ translateX: x }] }]}>
        <Svg width={w} height={14}>
          <Defs>
            <RadialGradient id="arrive-shadow" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor="#0f172a" stopOpacity={0.9} />
              <Stop offset="1" stopColor="#0f172a" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={w / 2} cy={7} rx={w / 2} ry={7} fill="url(#arrive-shadow)" />
        </Svg>
      </Animated.View>
      {play &&
        [0, 1, 2, 3, 4].map((i) => {
          const length = w * (0.35 + 0.12 * (i % 3));
          const start = from > 0 ? w * (0.82 + i * 0.04) : w * (0.18 - i * 0.04) - length;
          return <Animated.View key={i} style={[styles.line, { top: h * (0.2 + i * 0.14), width: length, opacity: at([0, 0.02, ENTER * 0.7], [0, LINES, 0]), transform: [{ translateX: Animated.add(x, start) }] }]} />;
        })}
      {play &&
        [28, 14].map((gap) => (
          <Animated.View key={gap} style={[styles.car, { opacity: trail, transform: [{ translateX: Animated.add(x, gap * from) }] }]}>
            <Image source={photo} style={[size, ink]} resizeMode="contain" />
          </Animated.View>
        ))}
      <Animated.View style={{ transform: [{ translateX: x }, { rotate: dip }] }}>
        <Image source={photo} style={[size, ink]} resizeMode="contain" />
      </Animated.View>
      {play && (
        <>
          {/* A blink of the headlight as it stops. */}
          {from > 0 && (
            <Animated.View style={[styles.bloom, { top: h * 0.42, opacity: at([ENTER * 0.95, ENTER * 1.32, ENTER * 1.7], [0, 0.9, 0]) }]}>
              <Svg width={44} height={44}>
                <Defs>
                  <RadialGradient id="arrive-lamp" cx="0.5" cy="0.5" r="0.5">
                    <Stop offset="0" stopColor="#fef08a" stopOpacity={1} />
                    <Stop offset="1" stopColor="#fef08a" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Ellipse cx={22} cy={22} rx={22} ry={22} fill="url(#arrive-lamp)" />
              </Svg>
            </Animated.View>
          )}
        </>
      )}
    </View>
  );
};

const Row: React.FC<Props & { play: boolean }> = ({ type, children, onPressVehicle, play, from, ghost }) => {
  const t = useDrive(play);
  return (
    <View style={styles.row}>
      <Pressable style={styles.slot} onPress={onPressVehicle} disabled={!onPressVehicle} accessibilityLabel="Vehicle photo">
        <DrivingVehicle type={type} width={W} t={t} play={play} from={from} ghost={ghost} />
      </Pressable>
      <Animated.View style={[styles.info, { opacity: between(t, [TEXT_FROM, TEXT_FROM + 0.4], [0, 1]), transform: [{ translateY: between(t, [TEXT_FROM, TEXT_FROM + 0.4], [8, 0]) }] }]}>
        {children}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  // Clipped, so the vehicle comes in from the card's edge.
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, paddingHorizontal: 12, paddingTop: 18, paddingBottom: 16, overflow: 'hidden' },
  slot: { width: W, zIndex: 1 },
  car: { position: 'absolute', left: 0, top: 0 },
  shadow: { position: 'absolute', left: 0, bottom: 4 },
  line: { position: 'absolute', left: 0, height: 3, borderRadius: 2, backgroundColor: 'rgba(100, 116, 139, 0.45)' },
  bloom: { position: 'absolute', left: -14 },
  info: { flexShrink: 1 },
});
```
