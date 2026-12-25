import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, navy, softFill, themedStyles } from '@ongarage/shared';
import { Sheet } from '../Sheet';
import { RANGE_CHOICES, VEHICLE_CHIPS } from './sosVehicles';

/** What the garage takes on SOS: how far, and which vehicles ("all" is chosen while none is picked). Changed rarely, so it sits in a sheet; every tap applies at once. */
export const SosSettingsSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  coverageKm: number;
  onRange: (km: number) => void;
  vehicleIds: string[];
  onToggleVehicle: (id: string) => void;
  onAllVehicles: () => void;
}> = ({ visible, onClose, coverageKm, onRange, vehicleIds, onToggleVehicle, onAllVehicles }) => {
  const all = vehicleIds.length === 0;
  return (
    <Sheet visible={visible} title="SOS සැකසුම්" onClose={onClose}>
      <View style={styles.body}>
        <Text style={styles.label}>දුර</Text>
        <View style={styles.chips}>
          {RANGE_CHOICES.map((km) => {
            const on = coverageKm === km;
            return (
              <Pressable key={km} accessibilityRole="radio" accessibilityLabel={`Range ${km} km`} accessibilityState={{ selected: on }} onPress={() => onRange(km)} style={[styles.chip, styles.equal, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{`${km} km`}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.label, styles.next]}>වාහන වර්ග</Text>
        <View style={styles.chips}>
          <Pressable accessibilityRole="checkbox" accessibilityLabel="All vehicles" accessibilityState={{ checked: all }} onPress={onAllVehicles} style={[styles.chip, all && styles.chipOn]}>
            <Text style={[styles.chipText, all && styles.chipTextOn]}>සියල්ල</Text>
          </Pressable>
          {VEHICLE_CHIPS.map((chip) => {
            const on = vehicleIds.includes(chip.id);
            return (
              <Pressable key={chip.id} accessibilityRole="checkbox" accessibilityLabel={`Vehicle filter ${chip.label}`} accessibilityState={{ checked: on }} onPress={() => onToggleVehicle(chip.id)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{chip.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Sheet>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      body: { gap: 8, paddingBottom: 16 },
      label: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      next: { marginTop: 8 },
      chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
      chip: { minHeight: 44, minWidth: 64, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
      equal: { flex: 1, paddingHorizontal: 4 },
      chipOn: { backgroundColor: navy() },
      chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      chipTextOn: { color: '#ffffff' },
    }),
  { exactType: true }
);
