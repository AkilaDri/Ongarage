import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, themedStyles } from '@ongarage/shared';
import { bandInk, onYellowBand } from '../utils/martInk';
import { useVehicles } from '../context/VehiclesContext';
import { VehiclePicker } from './Header';

/**
 * The owner's active vehicle, in every tab header: its name and plate, or "සියලු වාහන" when Bids and Activity show every vehicle.
 * Touching it opens the same picker as the SOS flow, with a row for every vehicle at once. Choosing a vehicle leaves the all-vehicles view.
 */
export const VehicleChip: React.FC<{ onBlue?: boolean; /** One vehicle only, with no every-vehicle view (OnMart searches for one). */ single?: boolean }> = ({ onBlue, single }) => {
  const { activeVehicle, showAllVehicles: everyOne, setActiveVehicleId, setShowAllVehicles } = useVehicles();
  const showAllVehicles = !single && everyOne;
  const anchor = useRef<View>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable ref={anchor} style={({ pressed }) => [styles.chip, onBlue && styles.chipBlue, pressed && styles.pressed]} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={showAllVehicles ? 'Showing every vehicle. Change vehicle' : `Vehicle ${activeVehicle.name}. Change vehicle`}>
        {showAllVehicles ? (
          <Text style={[styles.allText, onBlue && styles.nameBlue, onBlue && onYellowBand() && { color: bandInk() }]} numberOfLines={1}>
            සියලු වාහන
          </Text>
        ) : (
          <Text style={[styles.name, onBlue && styles.nameBlue, onBlue && onYellowBand() && { color: bandInk() }]} numberOfLines={1}>
            {onBlue ? activeVehicle.plate : activeVehicle.name}
          </Text>
        )}
        <Text style={[styles.caret, onBlue && styles.caretBlue, onBlue && onYellowBand() && { color: bandInk() }]}>▾</Text>
      </Pressable>
      <VehiclePicker
        visible={open}
        activeVehicle={showAllVehicles ? '' : activeVehicle.id}
        anchorRef={anchor}
        withAll={!single}
        onSelect={(id) => {
          setActiveVehicleId(id);
          if (!single) setShowAllVehicles(false);
        }}
        onClose={() => setOpen(false)}
      />
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingLeft: 10, paddingRight: 8, minHeight: 44, borderRadius: 22, backgroundColor: Colors.bgCard, flexShrink: 1 },
    pressed: { opacity: 0.7 },
    name: { fontSize: 13, fontFamily: FONTS.bodyBold, color: Colors.textMain, flexShrink: 1 },
    allText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: Colors.primary },
    caret: { fontSize: 11, color: Colors.textMuted },
    chipBlue: { backgroundColor: 'transparent', paddingLeft: 0 },
    caretBlue: { fontSize: 18, color: '#ffffff' },
    nameBlue: { color: '#ffffff', fontSize: 15 },
  })
);
