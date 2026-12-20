import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton, Colors, FONTS, Sheet, categoryInfo, softFill, themedStyles } from '@ongarage/shared';
import { useGarage } from '../context/GarageContext';
import { formatDate, formatTime } from '../utils/format';

/** A booking the garage records itself (a walk-in or a phone call): who, which vehicle, which service and the price, at the hour tapped on the day plan. */
export const NewBookingSheet: React.FC<{ at: number | null; onClose: () => void; prefill?: { name: string; phone: string; plate: string; vehicle: string } | null }> = ({ at, onClose, prefill }) => {
  const { profile, addWalkIn } = useGarage();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [plate, setPlate] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [cat, setCat] = useState(profile.services[0] ?? '');
  const [price, setPrice] = useState('');
  useEffect(() => {
    if (at !== null) {
      setName(prefill?.name ?? '');
      setPhone(prefill?.phone ?? '');
      setPlate(prefill?.plate ?? '');
      setVehicle(prefill?.vehicle ?? '');
      setPrice('');
      setCat(profile.services[0] ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  const ok = name.trim().length > 1 && plate.trim().length > 2 && !!cat;

  return (
    <Sheet
      visible={at !== null}
      title="නව වෙන් කිරීමක්"
      subtitle={at !== null ? `${formatDate(at)} · ${formatTime(at)}` : undefined}
      onClose={onClose}
      footer={
        <ActionButton
          label="වෙන් කිරීම සටහන් කරන්න"
          icon="📅"
          variant="success"
          compact
          disabled={!ok}
          onPress={() => {
            if (at === null) return;
            addWalkIn({ name: name.trim(), phone: phone.trim(), plate: plate.trim().toUpperCase(), vehicleName: vehicle.trim(), categoryId: cat, at, price: Number(price) || 0 });
            onClose();
          }}
        />
      }
    >
      <Field label="පාරිභෝගිකයාගේ නම" value={name} onChange={setName} />
      <Field label="දුරකථන අංකය" value={phone} onChange={(t) => setPhone(t.replace(/[^0-9+]/g, ''))} keyboard="phone-pad" />
      <Field label="වාහන අංකය" value={plate} onChange={setPlate} caps />
      <Field label="වාහනය (නම)" value={vehicle} onChange={setVehicle} />
      <Text style={styles.label}>සේවාව</Text>
      <View style={styles.chips}>
        {profile.services.map((id) => {
          const c = categoryInfo(id);
          const on = cat === id;
          return (
            <Pressable key={id} style={[styles.chip, on && styles.chipOn]} onPress={() => setCat(id)} accessibilityLabel={`Service ${c.name}`}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.icon} {c.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <Field label="ඇස්තමේන්තු මිල (රු.)" value={price} onChange={(t) => setPrice(t.replace(/[^0-9]/g, ''))} keyboard="number-pad" />
    </Sheet>
  );
};

const Field: React.FC<{ label: string; value: string; onChange: (t: string) => void; keyboard?: 'phone-pad' | 'number-pad'; caps?: boolean }> = ({ label, value, onChange, keyboard, caps }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput style={styles.input} value={value} onChangeText={onChange} keyboardType={keyboard} autoCapitalize={caps ? 'characters' : 'words'} accessibilityLabel={label} />
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    field: { gap: 4 },
    label: { fontSize: 12, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    input: { height: 44, paddingHorizontal: 12, borderRadius: 12, fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textMain, backgroundColor: softFill() },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 12, height: 36, justifyContent: 'center', borderRadius: 18, backgroundColor: softFill() },
    chipOn: { backgroundColor: '#0e2a5c' },
    chipText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#ffffff' },
  })
);
