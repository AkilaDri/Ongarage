import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { VEHICLE_PHOTOS } from '@ongarage/shared';

/*
 * A newly chosen vehicle arriving in its own card: it drives in from the right, brakes (nose dip, dust, a blink of the headlight), stops at
 * the left, and only then do its name and plate appear. "1 · Drive in & stop" from the OnGarage Animation Lab, with the owner's settings.
 */
const ENTER = 1.5;
const DIP = 2.2;
const LINES = 0.7;
const DUST = 0.6;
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
};

/** The vehicle with its details beside it. It stands still when the page opens; choosing another vehicle drives that one in. */
export const VehicleArrival: React.FC<Props> = (props) => {
  const [first] = useState(props.vehicleId);
  const [switched, setSwitched] = useState(false);
  // Set while rendering, so the new vehicle is never seen at rest before it drives in.
  if (!switched && props.vehicleId !== first) setSwitched(true);
  return <Row key={props.vehicleId} {...props} play={switched} />;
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
export const DrivingVehicle: React.FC<{ type: string; width: number; t: Animated.Value; play: boolean; from?: 1 | -1 }> = ({ type, width: w, t, play, from = 1 }) => {
  const h = w * 0.75;
  // It starts beyond the screen's edge.
  const reach = useWindowDimensions().width;
  const at = (inputRange: number[], outputRange: number[]) => between(t, inputRange, outputRange);
  const photo = VEHICLE_PHOTOS[type] ?? VEHICLE_PHOTOS.Sedan;
  const size = { width: w, height: h };
  const x = glide(t, from * reach, 0, 0, ENTER);
  const dip = at([ENTER * 0.9, ENTER * 1.12, ENTER * 1.35], [0, -DIP, 0]).interpolate({ inputRange: [-DIP, 0], outputRange: [`${-DIP * from}deg`, '0deg'] });
  // Fast: faded copies trail behind and read as motion blur.
  const trail = at([0, ENTER * 0.15, ENTER * 0.6], [0.35, 0.3, 0]);
  /** A point behind the vehicle, measured from the slot's left edge. */
  const behind = (offset: number) => (from > 0 ? w * 0.8 + offset : w * 0.2 - 18 - offset);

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
            <Image source={photo} style={size} resizeMode="contain" />
          </Animated.View>
        ))}
      <Animated.View style={{ transform: [{ translateX: x }, { rotate: dip }] }}>
        <Image source={photo} style={size} resizeMode="contain" />
      </Animated.View>
      {play && (
        <>
          {[0, 1, 2, 3].map((i) => {
            const a = ENTER * 0.85;
            const b = ENTER * 1.5 + i * 0.08;
            return (
              <Animated.View
                key={i}
                style={[styles.dust, { opacity: at([a, a + 0.02, b], [0, DUST, 0]), transform: [{ translateX: at([a, b], [behind(i * 10), behind(36 + i * 10)]) }, { translateY: at([a, b], [0, -(16 + i * 6)]) }, { scale: at([a, b], [0.5, 1.9]) }] }]}
              />
            );
          })}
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

const Row: React.FC<Props & { play: boolean }> = ({ type, children, onPressVehicle, play }) => {
  const t = useDrive(play);
  return (
    <View style={styles.row}>
      <Pressable style={styles.slot} onPress={onPressVehicle} disabled={!onPressVehicle} accessibilityLabel="Vehicle photo">
        <DrivingVehicle type={type} width={W} t={t} play={play} />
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
  dust: { position: 'absolute', left: 0, bottom: 6, width: 18, height: 14, borderRadius: 9, backgroundColor: 'rgba(148, 163, 184, 0.55)' },
  bloom: { position: 'absolute', left: -14 },
  info: { flexShrink: 1 },
});
