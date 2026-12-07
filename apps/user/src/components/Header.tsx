import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, Animated, Easing, ScrollView, useWindowDimensions } from 'react-native';
import { Colors, getThemeMode, themedStyles } from '@ongarage/shared';
import { FONTS } from '@ongarage/shared';
import { useProfile } from '../context/ProfileContext';
import { useVehicles } from '../context/VehiclesContext';
import { LkPlate, VehicleIcon3D } from '@ongarage/shared';
import WeatherAnimation, { periodOf, skyInk, useHour } from './WeatherAnimation';
import { MOCK_USER } from '../constants/mockData';
import { AddVehicleSheet } from './AddVehicleSheet';

/** Every page's top band is this tall - the height of Home's greeting band. */
export const HEADER_BAND_H = 100;
// The top bar keeps its emoji as they are (the line-icon patch skips a Text marked this way).
const KEEP_EMOJI = { keepEmoji: true } as object;
const eveningShadow = { textShadowColor: 'rgba(20, 10, 40, 0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 };
const POPOVER_WIDTH = 264;
const EDGE_GAP = 12;

interface VehiclePickerProps {
  /** The "every vehicle" row of a filter that keeps its own choice, in place of `withAll`'s app-wide one. */
  allRow?: { checked: boolean; onPress: () => void; subtitle?: string };
  visible: boolean;
  activeVehicle: string;
  anchorRef: React.RefObject<View | null>;
  onSelect: (vehicleId: string) => void;
  onClose: () => void;
  /** Adds a row that shows every vehicle's jobs and costs in Bids and Activity, instead of only the chosen one's. */
  withAll?: boolean;
}

type Placement = { top: number; left: number; originX: number };

export const VehiclePicker: React.FC<VehiclePickerProps> = ({ visible, activeVehicle, anchorRef, onSelect, onClose, withAll, allRow }) => {
  // Every picker can add a vehicle: the row at the bottom opens the same add form, and the new vehicle is chosen when it is saved.
  const [addOpen, setAddOpen] = useState(false);
  const { width: screenW } = useWindowDimensions();
  const [placement, setPlacement] = useState<Placement | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const { vehicles, showAllVehicles, setShowAllVehicles } = useVehicles();
  const rows = useMemo(() => vehicles.map(() => new Animated.Value(0)), [vehicles.length]);
  const closing = useRef(false);
  // A caller's own "every vehicle" row (a filter) leaves the app-wide all-vehicles view alone.
  const allOn = allRow ? allRow.checked : !!withAll && showAllVehicles;

  useEffect(() => {
    if (!visible) {
      setPlacement(null);
      return;
    }
    closing.current = false;
    const place = (x: number, y: number, w: number, h: number) => {
      const anchorRight = x + w;
      const left = Math.min(Math.max(anchorRight - POPOVER_WIDTH, EDGE_GAP), screenW - POPOVER_WIDTH - EDGE_GAP);
      setPlacement({ top: y + h + 8, left, originX: Math.min(Math.max(anchorRight - left - 24, 24), POPOVER_WIDTH - 24) });
    };
    if (anchorRef.current) anchorRef.current.measureInWindow(place);
    else place(screenW - EDGE_GAP, 56, 0, 0);
  }, [visible, anchorRef, screenW]);

  useEffect(() => {
    if (!placement) return;
    progress.setValue(0);
    rows.forEach((r) => r.setValue(0));
    Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: 280, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true }),
      Animated.stagger(
        45,
        rows.map((r) =>
          Animated.timing(r, { toValue: 1, duration: 240, delay: 60, easing: Easing.out(Easing.cubic), useNativeDriver: true })
        )
      ),
    ]).start();
  }, [placement, progress, rows]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(progress, { toValue: 0, duration: 170, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
      () => onClose()
    );
  };

  const everyRow = (withAll || allRow) && (
    <Pressable
      style={({ pressed }) => [styles.row, allOn && styles.rowActive, pressed && !allOn && styles.rowPressed]}
      onPress={() => {
        if (allRow) allRow.onPress();
        else setShowAllVehicles(!showAllVehicles);
        close();
      }}
      accessibilityRole="checkbox"
      accessibilityLabel="Show every vehicle"
      accessibilityState={{ checked: allOn }}
    >
      <View style={[styles.iconTile, allOn && styles.iconTileActive]}>
        <Text style={{ fontSize: 20 }}>🚗</Text>
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.name, allOn && styles.nameActive]}>සියලු වාහන</Text>
        <Text style={styles.plate}>{allRow?.subtitle ?? 'ඔබගේ සියලු වාහනවල ලංසු සහ වියදම්'}</Text>
      </View>
      {allOn ? (
        <View style={styles.check}>
          <Text style={styles.checkText}>✓</Text>
        </View>
      ) : (
        <View style={styles.radio} />
      )}
    </Pressable>
  );

  return (
    <>
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
      </Animated.View>

      {placement && (
        <Animated.View
          style={[
            styles.popover,
            {
              top: placement.top,
              left: placement.left,
              transformOrigin: `${placement.originX}px 0px`,
              opacity: progress,
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) },
                { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
              ],
            },
          ]}
        >
          <View style={[styles.caret, { left: placement.originX - 6 }]} />

          <View style={styles.titleRow}>
            <Text style={styles.title}>ඔබගේ වාහනයන්</Text>
            <View style={styles.countPill}>
              <Text style={styles.countText}>{vehicles.length}</Text>
            </View>
          </View>

          <ScrollView style={[styles.list, !!everyRow && styles.listWithAll]} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} nestedScrollEnabled>
          {/* Every vehicle at once comes first, where it is easiest to reach. */}
          {everyRow}
          {vehicles.map((vehicle, i) => {
            const active = activeVehicle === vehicle.id;
            return (
              <Animated.View
                key={vehicle.id}
                style={{
                  opacity: rows[i],
                  transform: [{ translateY: rows[i].interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
                }}
              >
                <Pressable
                  hitSlop={{ top: 4, bottom: 4 }}
                  style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && !active && styles.rowPressed]}
                  onPress={() => {
                    onSelect(vehicle.id);
                    close();
                  }}
                >
                  <View style={[styles.iconTile, active && styles.iconTileActive]}>
                    <VehicleIcon3D type={vehicle.type} size={18} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={[styles.name, active && styles.nameActive]} numberOfLines={1}>{vehicle.name}</Text>
                    <Text style={styles.plate} numberOfLines={1}>{vehicle.plate}</Text>
                  </View>
                  {active ? (
                    <View style={styles.check}>
                      <Text style={styles.checkText}>✓</Text>
                    </View>
                  ) : (
                    <View style={styles.radio} />
                  )}
                </Pressable>
              </Animated.View>
            );
          })}
          {(
            <Pressable
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              onPress={() => {
                close();
                setAddOpen(true);
              }}
              accessibilityLabel="Add a new vehicle"
            >
              <View style={styles.iconTile}>
                <Text style={{ fontSize: 22, color: Colors.primary }}>＋</Text>
              </View>
              <View style={styles.rowText}>
                <Text style={styles.name}>Add Vehicle</Text>
              </View>
            </Pressable>
          )}
          </ScrollView>
        </Animated.View>
      )}
    </Modal>
      <AddVehicleSheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        onAdded={(v) => {
          onSelect(v.id);
          setAddOpen(false);
        }}
      />
    </>
  );
};

export const greetingFor = (hour: number) => {
  if (hour < 12) return 'සුභ උදෑසනක්';
  if (hour < 17) return 'සුභ දහවලක්';
  if (hour < 20) return 'සුභ සන්ධ්‍යාවක්';
  return 'සුභ රාත්‍රියක්';
};

/** The band other tabs show instead of the greeting: just the tab's title, same colour as Home's. */
export const TitleBand: React.FC<{ title: string; action?: { label: string; onPress: () => void } }> = ({ title, action }) => {
  const hour = useHour();
  return (
    <View style={styles.titleBand}>
      <WeatherAnimation hour={hour} />
      <Text style={[styles.titleBandText, { color: skyInk(periodOf(hour)).main }, action && styles.titleWithAction]} accessibilityRole="header">
        {title}
      </Text>
      {action && (
        <Pressable style={styles.titleBandAction} onPress={action.onPress} accessibilityLabel={action.label}>
          <Text style={styles.titleBandActionText}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
};

/** Home's header band. `children` sits under the greeting (the active-vehicle chip). */
export const Header: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { firstName } = useProfile();
  const { activeVehicle } = useVehicles();

  const hour = useHour();
  const period = periodOf(hour);
  const night = period === 'night';
  const evening = period === 'evening';

  return (
    <View style={styles.header}>
      <WeatherAnimation hour={hour} fadeBottom />
      <View style={styles.greetingRow}>
        <View style={styles.greetingText}>
          <Text {...KEEP_EMOJI} style={[styles.city, night ? styles.cityNight : evening ? styles.cityEvening : styles.cityDay]}>📍 {MOCK_USER.city}</Text>
          <Text style={[styles.hi, night ? styles.hiNight : evening ? styles.hiEvening : styles.hiDay]} numberOfLines={1}>
            Hi {firstName},{' '}
            <Text style={[styles.greeting, night ? styles.greetingNight : evening ? styles.greetingEvening : styles.greetingDay]}>{greetingFor(hour)}</Text>
          </Text>
          {children && <View style={styles.headerChild}>{children}</View>}
          {/* The active vehicle's registration number, as a plate tag under the greeting. */}
          {!!activeVehicle?.plate && (
            <View style={styles.plateTag} accessibilityLabel={`Active vehicle ${activeVehicle.plate}`}>
              <LkPlate plate={activeVehicle.plate} small fontSize={12} />
            </View>
          )}
        </View>
      </View>

      <View style={{ width: 66 }} />
    </View>
  );
};

const styles = themedStyles(() => StyleSheet.create({
  // A soft sky-blue band (dark text on light, light text on dark); the screen below overlaps it.
  header: {
    zIndex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 22,
    minHeight: HEADER_BAND_H,
    overflow: 'hidden',
    backgroundColor: getThemeMode() === 'dark' ? '#0e2a3f' : '#bfe4fa',
  },
  // The sky behind the greeting is light by day and dark at night in either theme, so the text colour follows it.
  cityDay: { color: '#2b4a63' },
  hiDay: { color: '#0f2a3d' },
  greetingDay: { color: '#2b4a63' },
  cityNight: { color: '#a9cbe6' },
  hiNight: { color: '#e6f3fc' },
  greetingNight: { color: '#a9cbe6' },
  // The dusk sky is purple at the top and orange below: white with a soft shadow reads on both.
  cityEvening: { color: '#ffffff', ...eveningShadow },
  hiEvening: { color: '#ffffff', ...eveningShadow },
  greetingEvening: { color: '#ffffff', ...eveningShadow },
  // Leaves room at the right for the floating chat icon (52px + its 14px margin), so the button never sits under it.
  titleBandAction: { marginRight: 66, paddingHorizontal: 14, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? '#16415f' : '#0f2f4a' },
  titleBandActionText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  // Leaves room for the sun / moon between the title and the action button.
  titleWithAction: { flexShrink: 1, maxWidth: '44%' },
  titleBand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 34, minHeight: HEADER_BAND_H, overflow: 'hidden', backgroundColor: getThemeMode() === 'dark' ? '#0e2a3f' : '#bfe4fa' },
  titleBandText: { fontSize: 20, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? '#d6eefc' : '#0f2a3d' },
  city: { fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: getThemeMode() === 'dark' ? '#8fc3e3' : '#2b4a63', marginBottom: 2 },
  plateTag: { alignSelf: 'flex-start', marginTop: 6 },
  // Above the sky: the sun, clouds and birds drift behind the greeting, never over it.
  greetingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, position: 'relative' },
  greetingText: { gap: 1, flex: 1 },
  headerChild: { alignSelf: 'flex-start', marginTop: 6 },
  hi: { fontSize: 15, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? '#d6eefc' : '#0f2a3d' },
  greeting: { fontSize: 12.5, fontFamily: FONTS.bodyMedium, color: getThemeMode() === 'dark' ? '#8fc3e3' : '#2b4a63' },
  vehiclePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 12,
    borderRadius: 22,
    // In front of the sky, so the sun / moon never covers the vehicle button.
    zIndex: 3,
    elevation: 3,
    backgroundColor: getThemeMode() === 'dark' ? '#16415f' : '#0f2f4a',
  },
  vehiclePillOpen: { opacity: 0.85 },
  pillCar: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#d6eefc', alignItems: 'center', justifyContent: 'center' },
  pillCarIcon: { fontSize: 16 },
  pillLabel: { fontSize: 12, fontFamily: FONTS.bodyBold, color: '#fff', letterSpacing: 0.5 },
  pillArrow: { fontSize: 10, color: '#bfe4fa' },

  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: Colors.overlay },
  popover: {
    position: 'absolute',
    width: POPOVER_WIDTH,
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderColor,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: getThemeMode() === 'dark' ? 0.55 : 0.1,
    shadowRadius: 32,
    elevation: 18,
  },
  caret: {
    position: 'absolute',
    top: -6,
    width: 12,
    height: 12,
    backgroundColor: Colors.bgCard,
    borderLeftWidth: 1,
    borderTopWidth: 1,
    borderColor: Colors.borderColor,
    transform: [{ rotate: '45deg' }],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
  },
  title: { fontSize: 10, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, letterSpacing: 0.6, textTransform: 'uppercase' },
  countPill: {
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    alignItems: 'center',
  },
  countText: { fontSize: 10, fontWeight: '800', color: Colors.primary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 1,
  },
  // Heights that end part-way down a row, so it is plain that the list goes on.
  list: { maxHeight: 214 },
  listWithAll: { maxHeight: 242 },
  listContent: { paddingBottom: 2 },
  rowActive: { backgroundColor: 'rgba(56, 189, 248, 0.1)', borderColor: 'rgba(56, 189, 248, 0.35)' },
  rowPressed: { backgroundColor: Colors.bgCardHover },
  iconTile: {
    width: 24,
    height: 24,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: Colors.bgDark,
    borderWidth: 1,
    borderColor: Colors.borderColor,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTileActive: { borderWidth: 1.5, borderColor: Colors.primary },
  iconText: { fontSize: 15 },
  rowText: { flex: 1 },
  name: { fontSize: 12.5, lineHeight: 16, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  nameActive: { color: Colors.textMain },
  plate: { fontSize: 10.5, lineHeight: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, letterSpacing: 0.3 },
  check: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { fontSize: 10.5, fontWeight: '900', color: Colors.bgDark },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: Colors.subtleBorder },
}));
