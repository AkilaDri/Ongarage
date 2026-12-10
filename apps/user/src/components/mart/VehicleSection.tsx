import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, getThemeMode, themedStyles, VEHICLE_TYPES } from '@ongarage/shared';
import { martInk } from '../../utils/martInk';
import { FlowStepCard } from '../FlowStepCard';
import { FlowVehicleCard } from '../FlowVehicleCard';
import { StayToggle } from '../StayToggle';

/** A vehicle that is not one of the owner's own (a friend's or family member's): only what a shop needs to find the part: type, brand, model and year. */
export type OtherCar = { type: string; make: string; model: string; year: string };
export const EMPTY_OTHER: OtherCar = { type: '', make: '', model: '', year: '' };
export const otherOk = (o: OtherCar) => o.type !== '' && o.make.trim().length > 0 && o.model.trim().length > 0 && o.year.length === 4;

/**
 * Which vehicle a part is for, the same on the part order and the On Feed post: the owner's own (the default, with its card) or another one, typed in.
 * `children` is what the screen asks under the owner's own vehicle.
 */
export const VehicleSection: React.FC<{ other: OtherCar | null; vehicleId: string; onChangeVehicle: (id: string) => void; onMine: () => void; onOther: () => void; onEditOther: (change: Partial<OtherCar>) => void; error?: boolean; children?: React.ReactNode }> = ({ other, vehicleId, onChangeVehicle, onMine, onOther, onEditOther, error, children }) => (
  <>
    <StayToggle
      value={!other}
      options={[
        { stays: true, label: 'මගේ වාහනය', about: 'ඔබේ වාහනයක් සඳහා කොටස ඉල්ලන්න.', a11y: 'Vehicle: mine' },
        { stays: false, label: 'වෙනත් වාහනයක්', about: 'මිතුරෙකුගේ හෝ ඥාතියෙකුගේ වාහනයක් සඳහා.', a11y: 'Vehicle: another' },
      ]}
      onChange={(mine) => (mine ? onMine() : onOther())}
    />
    {!other ? (
      <>
        <FlowVehicleCard vehicleId={vehicleId} onChange={onChangeVehicle} />
        {children}
      </>
    ) : (
      <FlowStepCard step={1} title="වෙනත් වාහනයේ විස්තර" done={otherOk(other)}>
        <Text style={styles.eyebrow}>වාහන වර්ගය</Text>
        <View style={styles.wrap}>
          {VEHICLE_TYPES.map((t) => {
            const on = other.type === t.id;
            return (
              <Pressable key={t.id} style={[styles.quick, on && styles.quickOn]} onPress={() => onEditOther({ type: t.id })} accessibilityLabel={`Other vehicle type ${t.id}`} accessibilityState={{ selected: on }}>
                <Text style={[styles.quickText, on && styles.onText]}>{t.icon} {t.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput style={styles.input} value={other.make} onChangeText={(t) => onEditOther({ make: t })} placeholder="Brand · උදා: Toyota" placeholderTextColor={Colors.textMuted} accessibilityLabel="Other vehicle brand" />
        <TextInput style={styles.input} value={other.model} onChangeText={(t) => onEditOther({ model: t })} placeholder="Model · උදා: Aqua" placeholderTextColor={Colors.textMuted} accessibilityLabel="Other vehicle model" />
        <TextInput style={styles.input} value={other.year} onChangeText={(t) => onEditOther({ year: t.replace(/[^0-9]/g, '').slice(0, 4) })} placeholder="වර්ෂය · උදා: 2016" placeholderTextColor={Colors.textMuted} keyboardType="number-pad" accessibilityLabel="Other vehicle year" />
        {error && <Text style={styles.error}>වාහන වර්ගය, brand, model සහ වර්ෂය දෙන්න</Text>}
      </FlowStepCard>
    )}
  </>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    eyebrow: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? Colors.textMuted : '#475569' },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    input: { minHeight: 48, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e5e7eb', backgroundColor: Colors.bgCard, color: Colors.textMain, fontSize: 14, fontFamily: FONTS.bodyRegular },
    quick: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e5e7eb', backgroundColor: Colors.bgCard },
    quickOn: { backgroundColor: martInk(), borderColor: martInk() },
    quickText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    onText: { color: '#ffffff' },
    error: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
  })
);
