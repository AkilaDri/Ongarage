import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton, Colors, FONTS, getThemeMode, themedStyles, vehicleIcon, type Vehicle } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';
import { useNotice } from '../context/NoticeContext';
import { outline } from '../utils/material';
import { Sheet } from './Sheet';

/** The details an owner can keep about a vehicle (the progress in Profile counts these). */
export const VEHICLE_DETAIL_FIELDS: { id: 'registrationNo' | 'chassisNo' | 'engineNo' | 'make' | 'model' | 'makeYear' | 'color' | 'insuranceNo'; label: string; placeholder: string }[] = [
  { id: 'registrationNo', label: 'ලියාපදිංචි අංකය (Reg No)', placeholder: 'උදා: CAD-8821' },
  { id: 'chassisNo', label: 'චැසි අංකය (Chassis No)', placeholder: 'උදා: JMBF05090D6226789' },
  { id: 'engineNo', label: 'එන්ජින් අංකය (Engine No)', placeholder: 'උදා: 3AZFE-2235601' },
  { id: 'make', label: 'නිෂ්පාදකයා (Make)', placeholder: 'උදා: Toyota' },
  { id: 'model', label: 'මාදිලිය (Model)', placeholder: 'උදා: Premio' },
  { id: 'makeYear', label: 'නිෂ්පාදිත වර්ෂය (Year)', placeholder: 'උදා: 2012' },
  { id: 'color', label: 'වර්ණය (Color)', placeholder: 'උදා: Silver' },
  { id: 'insuranceNo', label: 'රක්ෂණ අංකය (Insurance No)', placeholder: 'උදා: INS-2024-001' },
];

/** How many of the details a vehicle has filled in. */
export const vehicleDetailsDone = (v: Vehicle) => VEHICLE_DETAIL_FIELDS.filter((f) => !!(v[f.id] ?? '').toString().trim()).length;

/** One form for a vehicle's details: type them in, save, and Profile's progress and the vehicle card update. */
export const VehicleDetailsSheet: React.FC<{ vehicle: Vehicle | null; onClose: () => void }> = ({ vehicle, onClose }) => {
  const { updateVehicle } = useVehicles();
  const { notify } = useNotice();
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!vehicle) return;
    setValues(Object.fromEntries(VEHICLE_DETAIL_FIELDS.map((f) => [f.id, (vehicle[f.id] ?? '').toString()])));
  }, [vehicle]);

  if (!vehicle) return null;
  const save = () => {
    updateVehicle(vehicle.id, Object.fromEntries(VEHICLE_DETAIL_FIELDS.map((f) => [f.id, (values[f.id] ?? '').trim()])));
    notify({ icon: '✓', title: 'වාහන තොරතුරු සුරැකිණි', body: vehicle.name, tone: 'success' });
    onClose();
  };

  const done = VEHICLE_DETAIL_FIELDS.filter((f) => !!(values[f.id] ?? '').trim()).length;
  const changed = VEHICLE_DETAIL_FIELDS.some((f) => (values[f.id] ?? '').trim() !== (vehicle[f.id] ?? '').toString().trim());
  const field = (id: (typeof VEHICLE_DETAIL_FIELDS)[number]['id']) => {
    const f = VEHICLE_DETAIL_FIELDS.find((x) => x.id === id)!;
    return (
      <View key={f.id} style={styles.field}>
        <Text style={styles.label}>{f.label}</Text>
        <TextInput
          style={styles.input}
          value={values[f.id] ?? ''}
          onChangeText={(t) => setValues((v) => ({ ...v, [f.id]: t }))}
          placeholder={f.placeholder}
          placeholderTextColor={Colors.textMuted}
          autoCapitalize={f.id === 'make' || f.id === 'model' || f.id === 'color' ? 'words' : 'characters'}
          keyboardType={f.id === 'makeYear' ? 'number-pad' : 'default'}
          accessibilityLabel={f.label}
        />
      </View>
    );
  };
  const groups: { title: string; hint?: string; ids: (typeof VEHICLE_DETAIL_FIELDS)[number]['id'][] }[] = [
    { title: 'හඳුනාගැනීම', hint: 'ලියාපදිංචි සහතිකයේ (රෙවනිව් ලයිසන්) හෝ වාහන ලියාපදිංචි පොතේ ඇත.', ids: ['registrationNo', 'chassisNo', 'engineNo'] },
    { title: 'වාහනය', ids: ['make', 'model', 'makeYear', 'color'] },
    { title: 'රක්ෂණය', hint: 'රක්ෂණ සහතිකයේ ඇති අංකය.', ids: ['insuranceNo'] },
  ];

  return (
    <Sheet
      visible={!!vehicle}
      title="වාහන තොරතුරු"
      subtitle={`${vehicle.name} · ${vehicle.plate} · ${done} / ${VEHICLE_DETAIL_FIELDS.length}`}
      onClose={onClose}
      footer={<ActionButton label="සුරකින්න" icon="✓" variant="success" disabled={!changed} onPress={save} />}
    >
      {groups.map((gr) => (
        <View key={gr.title} style={styles.group}>
          <Text style={styles.groupTitle}>{gr.title}</Text>
          {!!gr.hint && <Text style={styles.hint}>{gr.hint}</Text>}
          {gr.ids.map(field)}
        </View>
      ))}
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    group: { gap: 8, marginBottom: 14 },
    groupTitle: { fontSize: 15, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    hint: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    field: { gap: 6 },
    label: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    input: { height: 48, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard, color: Colors.textMain, fontSize: 15, fontFamily: FONTS.bodyRegular },
  })
);
