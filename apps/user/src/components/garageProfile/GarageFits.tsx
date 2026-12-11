import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, softCard, themedStyles, type Vehicle } from '@ongarage/shared';
import { MakeLogo } from '../MakeLogo';
import { Sheet } from '../Sheet';

type Takes = { brands: string[]; vehicleTypes: string[] };

/** The garage's own words for the vehicle types it takes (constants/garageProfile.ts). A motorbike has none listed, so it is always "ask". */
const TYPE_WANTED: Record<string, string> = { Sedan: 'මෝටර් රථ', Hatchback: 'මෝටර් රථ', SUV: 'SUV / ජීප්', Pickup: 'SUV / ජීප්', Van: 'වෑන් / මයික්‍රෝ බස්', Lorry: 'ලොරි / ට්‍රක්', Bus: 'ලොරි / ට්‍රක්', 'Three-wheeler': 'ත්‍රීරෝද රථ' };

const makeOf = (v: Vehicle) => v.make ?? v.name.split(' ')[0];
const listsMake = (garage: Takes, make: string) => garage.brands.some((b) => b.toLowerCase() === make.toLowerCase());

/** Whether the garage lists both this vehicle's make and its type (a hybrid or electric one also needs that listed). Not listed means "ask", not "no". */
export const servesVehicle = (garage: Takes, v: Vehicle) => {
  const wanted = TYPE_WANTED[v.type];
  const electric = v.fuelType === 'Hybrid' || v.fuelType === 'Electric';
  return listsMake(garage, makeOf(v)) && !!wanted && garage.vehicleTypes.includes(wanted) && (!electric || garage.vehicleTypes.includes('හයිබ්‍රිඩ් / EV'));
};

const SHOWN = 4;

/**
 * Under the garage's name, one row answering "can they take my vehicle?": the line about the vehicle chosen on Home, then the makes the garage takes on, the
 * owner's own first and ringed. A tap lists every vehicle of the owner's against the garage, with a way to ask about the ones it does not list.
 */
export const GarageFits: React.FC<{ garage: Takes; vehicles: Vehicle[]; fit: { ok: boolean; text: string } | null; onAsk: () => void }> = ({ garage, vehicles, fit, onAsk }) => {
  const [open, setOpen] = useState(false);
  const mine = garage.brands.filter((b) => vehicles.some((v) => makeOf(v).toLowerCase() === b.toLowerCase() && servesVehicle(garage, v)));
  const makes = [...mine, ...garage.brands.filter((b) => !mine.includes(b))];
  const shown = makes.slice(0, SHOWN);
  const list = [...vehicles].sort((a, b) => Number(servesVehicle(garage, b)) - Number(servesVehicle(garage, a)));
  return (
    <>
      <Pressable style={styles.row} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Which of your vehicles this garage takes">
        <Text style={[styles.fit, fit?.ok && styles.fitOk]} numberOfLines={2} accessibilityLabel="Fits your vehicle">
          {fit ? `${fit.ok ? '✓ ' : ''}${fit.text}` : 'ඔබේ වාහන'}
        </Text>
        {shown.map((m) => (
          <View key={m} style={[styles.disc, mine.includes(m) && styles.discOwn]} accessibilityLabel={`Works on ${m}`}>
            <MakeLogo make={m} size={16} color={mine.includes(m) ? Colors.textMain : Colors.textMuted} />
          </View>
        ))}
        {makes.length > SHOWN && <Text style={styles.more}>+{makes.length - SHOWN}</Text>}
        <Text style={styles.chevron}>›</Text>
      </Pressable>
      <Sheet visible={open} title="ඔබේ වාහන" onClose={() => setOpen(false)}>
        <View style={styles.list}>
          {list.map((v) => {
            const ok = servesVehicle(garage, v);
            return (
              <Pressable
                key={v.id}
                style={styles.vehicle}
                disabled={ok}
                onPress={() => {
                  setOpen(false);
                  onAsk();
                }}
                accessibilityLabel={`${v.name}: ${ok ? 'taken' : 'ask the garage'}`}
              >
                <Text style={[styles.mark, ok && styles.markOk]}>{ok ? '✓' : '?'}</Text>
                <View style={styles.flex1}>
                  <Text style={styles.vName}>{v.name}</Text>
                  <Text style={styles.vSub}>
                    {makeOf(v)} · {v.plate}
                  </Text>
                </View>
                {!ok && <Text style={styles.ask}>ගරාජයෙන් විමසන්න ›</Text>}
              </Pressable>
            );
          })}
          <Text style={styles.vSub}>ගරාජය විශේෂඥ: {garage.brands.join(', ')}</Text>
          <Text style={styles.vSub}>භාරගන්නා වර්ග: {garage.vehicleTypes.join(', ')}</Text>
        </View>
      </Sheet>
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 4 },
    fit: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    fitOk: { color: Colors.success },
    disc: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.borderColor },
    discOwn: { borderWidth: 2, borderColor: Colors.success },
    more: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    chevron: { fontSize: 17, lineHeight: 24, color: Colors.textMuted },
    list: { gap: 8 },
    vehicle: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, padding: 12, borderRadius: 16, ...softCard() },
    mark: { width: 20, textAlign: 'center', fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMuted },
    markOk: { color: Colors.success },
    vName: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    vSub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    ask: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  })
);
