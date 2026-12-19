import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { Colors, FONTS, navy, softFill, themedStyles } from '@ongarage/shared';
import { Sheet } from '../Sheet';
import { RANGE_CHOICES, VEHICLE_CHIPS } from './sosVehicles';


/**
 * The filter line above the SOS requests: the range dropdown and the vehicle dropdown
 * (the open / closed switch lives in the header). Both
 * dropdowns open a bottom sheet. The vehicle choice only FILTERS the request
 * list (none ticked = every request is shown).
 */
export const SosFilterRow: React.FC<{
  /** Shown first on the same line, e.g. the list / map switch. */
  leading?: React.ReactNode;
  coverageKm: number;
  onRange: (km: number) => void;
  vehicleIds: string[];
  onToggleVehicle: (id: string) => void;
}> = ({ leading, coverageKm, onRange, vehicleIds, onToggleVehicle }) => {
  const [sheet, setSheet] = useState<'range' | 'vehicle' | null>(null);
  const [rowWidth, setRowWidth] = useState<number | null>(null);

  const onLayout = (e: LayoutChangeEvent) => setRowWidth(e.nativeEvent.layout.width);
  const pickedNames = VEHICLE_CHIPS.filter((c) => vehicleIds.includes(c.id)).map((c) => c.label);
  const vehicleText = pickedNames.length ? `${pickedNames.join(', ')} ⌄` : 'වාහන ⌄';

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
      {leading}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Range dropdown"
        accessibilityHint="Opens the range choices"
        onPress={() => setSheet('range')}
        style={({ pressed }) => [styles.trigger, styles.rangeTrigger, pressed && styles.pressed]}
      >
        <Text style={styles.triggerText} numberOfLines={1}>{`${coverageKm} km ⌄`}</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Vehicle dropdown"
        accessibilityHint="Opens the vehicle types"
        onPress={() => setSheet('vehicle')}
        style={({ pressed }) => [styles.trigger, styles.vehicleTrigger, pressed && styles.pressed]}
      >
        <Text style={styles.triggerText} numberOfLines={1}>{vehicleText}</Text>
      </Pressable>

      <Sheet visible={sheet === 'range'} title="පරාසය" onClose={() => setSheet(null)}>
        <View style={styles.list}>
          {RANGE_CHOICES.map((km) => {
            const on = coverageKm === km;
            return (
              <Pressable
                key={km}
                accessibilityRole="button"
                accessibilityLabel={`Range ${km} km`}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  onRange(km);
                  setSheet(null);
                }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <Text style={[styles.optionText, on && styles.optionTextOn]}>{`${km} km`}</Text>
                {on && <Text style={styles.tick}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
      </Sheet>

      <Sheet visible={sheet === 'vehicle'} title="ඔබ ලබා ගන්නා වාහන වර්ග" subtitle="කිසිවක් තෝරා නැති විට සියලු ඉල්ලීම් පෙන්වයි" onClose={() => setSheet(null)}>
        <View style={styles.list}>
          {VEHICLE_CHIPS.map((chip) => {
            const on = vehicleIds.includes(chip.id);
            return (
              <Pressable
                key={chip.id}
                accessibilityRole="checkbox"
                accessibilityLabel={`Vehicle filter ${chip.label}`}
                accessibilityState={{ checked: on }}
                onPress={() => onToggleVehicle(chip.id)}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <Text style={[styles.optionText, on && styles.optionTextOn]}>{chip.label}</Text>
                <View style={[styles.box, on && styles.boxOn]}>
                  {on && <Text style={styles.boxTick}>✓</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </ScrollView>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    scroll: { flexGrow: 0 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    pressed: { opacity: 0.85 },
    toggle: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 10, borderRadius: 22, backgroundColor: softFill(), flexShrink: 0 },
    track: { width: 52, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center', backgroundColor: Colors.subtleBorder },
    trackOn: { backgroundColor: navy() },
    thumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', alignSelf: 'flex-start' },
    thumbOn: { alignSelf: 'flex-end' },
    stateText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    trigger: { height: 44, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', borderRadius: 22, backgroundColor: softFill() },
    rangeTrigger: { flexShrink: 0, paddingHorizontal: 12 },
    vehicleTrigger: { flex: 1, minWidth: 0, paddingHorizontal: 12 },
    triggerText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    list: { gap: 4, paddingVertical: 4 },
    option: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderRadius: 12, backgroundColor: softFill() },
    optionText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    optionTextOn: { color: navy() },
    tick: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: navy() },
    box: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
    boxOn: { backgroundColor: navy(), borderColor: navy() },
    boxTick: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fff' },
  })
);
