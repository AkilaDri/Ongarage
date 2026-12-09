import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';
import { VehiclePicker } from './Header';
import { martSwap } from '../utils/martInk';

/**
 * Which vehicle a spending card adds up: quiet words on the card that open the app's own vehicle list over it. The choice is the card's only
 * (the app's active vehicle does not change); an empty `value` is every vehicle.
 */
export const SpendVehiclePick: React.FC<{ value: string; onChange: (vehicleId: string) => void }> = ({ value, onChange }) => {
  const { findVehicle } = useVehicles();
  const vehicle = value ? findVehicle(value) : undefined;
  const label = vehicle ? `${vehicle.name} · ${vehicle.plate}` : 'සියලු වාහන';
  const anchor = useRef<View>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable ref={anchor} style={styles.pick} onPress={() => setOpen(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Spending for ${label}. Choose a vehicle`}>
        <Text style={[styles.text, { color: martSwap('#0e2a5c') }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.arrow, { color: martSwap('#0e2a5c') }]}>▾</Text>
      </Pressable>
      <VehiclePicker
        visible={open}
        activeVehicle={value}
        anchorRef={anchor}
        allRow={{ checked: !value, onPress: () => onChange(''), subtitle: 'ඔබගේ සියලු වාහනවල වියදම්' }}
        onSelect={onChange}
        onClose={() => setOpen(false)}
      />
    </>
  );
};

// The card is light blue in both themes, so the ink is fixed.
const styles = StyleSheet.create({
  pick: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 28 },
  text: { flexShrink: 1, fontSize: 12, fontFamily: FONTS.bodyRegular, color: martSwap('#0e2a5c') },
  arrow: { fontSize: 11, color: martSwap('#0e2a5c') },
});
