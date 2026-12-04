import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS, Icon } from '@ongarage/shared';
import { MART_TABS, type MartNavId } from '../../constants/tabs';
import { MOCK_USER } from '../../constants/mockData';
import { useVehicles } from '../../context/VehiclesContext';
import { VehiclePicker } from '../Header';
import { useOwnerCounts } from '../OwnerNav';
import { OnMartLogo } from './OnMartLogo';

export type MartSectionId = Exclude<MartNavId, 'ongarage'>;

/**
 * The head of OnMart, a space inside OnGarage (not another home screen): the way back to OnGarage, the OnMart mark and the vehicle the parts must fit,
 * then OnMart's own sections as underlined tabs. No greeting. The place is shown under the tabs (the Shops section chooses shops by it).
 * The band keeps Home's colour and the room under it for the action card that overlaps it.
 */
export const MartSpaceHeader: React.FC<{
  section: MartSectionId;
  onSection: (next: MartSectionId) => void;
  /** Leave OnMart for OnGarage. */
  onLeave: () => void;
  vehicleId: string;
  onSelectVehicle: (id: string) => void;
}> = ({ section, onSection, onLeave, vehicleId, onSelectVehicle }) => {
  const { findVehicle } = useVehicles();
  const vehicle = findVehicle(vehicleId);
  const counts = useOwnerCounts();
  const news: Partial<Record<MartSectionId, number>> = { mine: counts.mart.requests, wall: counts.mart.wall, orders: counts.mart.orders };
  const anchor = useRef<View>(null);
  const [picking, setPicking] = useState(false);
  const sections = MART_TABS.filter((t) => t.id !== 'ongarage') as { id: MartSectionId; label: string }[];

  return (
    <View style={s.band}>
      <View style={s.row}>
        <Pressable style={s.back} onPress={onLeave} hitSlop={6} accessibilityRole="button" accessibilityLabel="Back to OnGarage">
          <Icon name="arrow-left" size={22} color="#ffffff" />
        </Pressable>
        <OnMartLogo />
        <View style={s.flex1} />
        {!!vehicle && (
          <Pressable ref={anchor} style={s.vehicle} onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel="Choose another vehicle">
            <View style={s.vehicleText}>
              <Text style={s.vehicleName} numberOfLines={1}>
                {vehicle.name}
              </Text>
              <Text style={s.plate} numberOfLines={1}>
                {vehicle.plate}
              </Text>
            </View>
            <Text style={s.caret}>⌄</Text>
          </Pressable>
        )}
      </View>

      <View style={s.tabs} accessibilityRole="tablist">
        {sections.map((t) => {
          const on = section === t.id;
          const n = news[t.id] ?? 0;
          return (
            <Pressable key={t.id} style={s.tab} onPress={() => onSection(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`OnMart section ${t.id}`}>
              <View style={s.tabWord}>
                <Text style={[s.tabText, on && s.tabTextOn]} numberOfLines={1}>
                  {t.label}
                </Text>
                {n > 0 && (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>{n > 9 ? '9+' : n}</Text>
                  </View>
                )}
              </View>
              <View style={[s.line, on && s.lineOn]} />
            </Pressable>
          );
        })}
      </View>

      <View style={s.place} accessibilityLabel={`Place ${MOCK_USER.city}`}>
        <Text style={s.pin}>📍</Text>
        <Text style={s.placeText}>{MOCK_USER.city}</Text>
      </View>

      <VehiclePicker visible={picking} activeVehicle={vehicleId} anchorRef={anchor} onSelect={onSelectVehicle} onClose={() => setPicking(false)} />
    </View>
  );
};

// Home's band (components/home/HomeHeader): the same blue, rounded foot and 72px left under the content for the overlapping card.
const s = StyleSheet.create({
  band: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 72, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden', backgroundColor: '#1e3a8a' },
  flex1: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  back: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  vehicle: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(255, 255, 255, 0.15)' },
  vehicleText: { flexShrink: 1, alignItems: 'flex-end' },
  vehicleName: { fontSize: 13, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#facc15' },
  plate: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  caret: { fontSize: 20, lineHeight: 20, marginTop: -8, color: '#facc15' },
  tabs: { flexDirection: 'row', marginTop: 2 },
  tab: { flex: 1, minHeight: 44, justifyContent: 'flex-end', alignItems: 'center', gap: 6 },
  tabWord: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tabText: { fontSize: 14, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: 'rgba(255, 255, 255, 0.68)' },
  tabTextOn: { color: '#ffffff' },
  badge: { minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#facc15' },
  badgeText: { fontSize: 10.5, fontFamily: FONTS.bodyBold, color: '#111827' },
  line: { alignSelf: 'stretch', marginHorizontal: 10, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  lineOn: { backgroundColor: '#facc15' },
  place: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, backgroundColor: 'rgba(255, 255, 255, 0.15)' },
  pin: { fontSize: 13, color: '#facc15' },
  placeText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
});
