import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, navy, softFill, themedStyles } from '@ongarage/shared';
import { RANGE_CHOICES, VEHICLE_CHIPS } from './sosVehicles';

/** Range pills from the mock-up: the chosen one is navy with white text. Calls the existing setCoverage. */
export const SosRangeChips: React.FC<{ coverageKm: number; onRange: (km: number) => void }> = ({ coverageKm, onRange }) => (
  <View style={styles.chips}>
    {RANGE_CHOICES.map((km) => {
      const on = coverageKm === km;
      return (
        <Pressable
          key={km}
          accessibilityRole="button"
          accessibilityLabel={`Range ${km} km`}
          accessibilityState={{ selected: on }}
          onPress={() => onRange(km)}
          style={[styles.chip, on && styles.chipOn]}
        >
          <Text style={[styles.chipText, on && styles.chipTextOn]}>{km} km</Text>
        </Pressable>
      );
    })}
  </View>
);

/**
 * Vehicle pills from the mock-up. The profile cannot store which vehicles a
 * garage takes, so these only FILTER the request list (none on = all shown).
 */
export const SosVehicleChips: React.FC<{ selected: string[]; onToggle: (id: string) => void }> = ({ selected, onToggle }) => (
  <View style={styles.chips}>
    {VEHICLE_CHIPS.map((chip) => {
      const on = selected.includes(chip.id);
      return (
        <Pressable
          key={chip.id}
          accessibilityRole="button"
          accessibilityLabel={`Vehicle filter ${chip.label}`}
          accessibilityState={{ selected: on }}
          onPress={() => onToggle(chip.id)}
          style={[styles.chip, on && styles.chipOn]}
        >
          <Text style={[styles.chipText, on && styles.chipTextOn]}>{chip.label}</Text>
        </Pressable>
      );
    })}
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { minWidth: 64, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', borderRadius: 22, backgroundColor: softFill() },
    chipOn: { backgroundColor: navy() },
    chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#fff' },
  })
);
