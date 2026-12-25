import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, navy, softFill, themedStyles } from '@ongarage/shared';
import { Sheet } from '../Sheet';
import { RANGE_CHOICES, VEHICLE_CHIPS } from './sosVehicles';

/** What the garage takes on SOS: how far, and which vehicles (none ticked = every vehicle). Changed rarely, so it sits in a sheet. */
export const SosSettingsSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  coverageKm: number;
  onRange: (km: number) => void;
  vehicleIds: string[];
  onToggleVehicle: (id: string) => void;
}> = ({ visible, onClose, coverageKm, onRange, vehicleIds, onToggleVehicle }) => (
  <Sheet
    visible={visible}
    title="SOS සැකසුම්"
    onClose={onClose}
    footer={
      <Pressable style={styles.done} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close SOS settings">
        <Text style={styles.doneText}>හරි</Text>
      </Pressable>
    }
  >
    <View style={styles.body}>
      <Text style={styles.label}>කොපමණ දුරක්?</Text>
      <View style={styles.chips}>
        {RANGE_CHOICES.map((km) => {
          const on = coverageKm === km;
          return (
            <Pressable key={km} accessibilityRole="button" accessibilityLabel={`Range ${km} km`} accessibilityState={{ selected: on }} onPress={() => onRange(km)} style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{`${km} km`}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.label}>වාහන වර්ග (කිසිවක් නොතේරූ විට සියල්ල)</Text>
      {VEHICLE_CHIPS.map((chip) => {
        const on = vehicleIds.includes(chip.id);
        return (
          <Pressable key={chip.id} accessibilityRole="checkbox" accessibilityLabel={`Vehicle filter ${chip.label}`} accessibilityState={{ checked: on }} onPress={() => onToggleVehicle(chip.id)} style={styles.option}>
            <Text style={styles.optionText}>{chip.label}</Text>
            <View style={[styles.box, on && styles.boxOn]}>{on && <Text style={styles.tick}>✓</Text>}</View>
          </Pressable>
        );
      })}
    </View>
  </Sheet>
);

const styles = themedStyles(
  () =>
    StyleSheet.create({
      body: { gap: 8, paddingBottom: 8 },
      label: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
      chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: softFill() },
      chipOn: { backgroundColor: navy() },
      chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      chipTextOn: { color: '#ffffff' },
      option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderRadius: 12, backgroundColor: softFill() },
      optionText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      box: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
      boxOn: { backgroundColor: navy(), borderColor: navy() },
      tick: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fff' },
      done: { minHeight: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary },
      doneText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#fff' },
    }),
  { exactType: true }
);
