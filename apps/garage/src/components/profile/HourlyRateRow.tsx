import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, pickPhotos, softCard, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';

const STEP = 100;
const MIN = 500;
const MAX = 20000;

/** Profile rows for the garage's own photo (the Home avatar) and its hourly labour rate (used by the estimate sheet). */
export const HourlyRateRow: React.FC = () => {
  const { profile, setHourlyRate, setGaragePhoto } = useGarage();
  const rate = profile.hourlyRate ?? 3000;
  const choose = () => void pickPhotos(1).then((ph) => ph[0] && setGaragePhoto(ph[0]));
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Pressable style={styles.photo} onPress={choose} accessibilityRole="button" accessibilityLabel="Choose garage photo">
          {profile.photo ? <Image source={{ uri: profile.photo }} style={styles.img} /> : <Text style={styles.plus}>+</Text>}
        </Pressable>
        <Text style={styles.label}>ගරාජයේ ඡායාරූපය</Text>
      </View>
      <View style={styles.row}>
        <Text style={[styles.label, styles.grow]}>පැයක ගාස්තුව</Text>
        <Pressable style={styles.btn} onPress={() => setHourlyRate(Math.max(MIN, rate - STEP))} accessibilityRole="button" accessibilityLabel="Decrease hourly rate">
          <Text style={styles.btnText}>−</Text>
        </Pressable>
        <Text style={styles.value}>රු. {rate.toLocaleString('en-US')}</Text>
        <Pressable style={styles.btn} onPress={() => setHourlyRate(Math.min(MAX, rate + STEP))} accessibilityRole="button" accessibilityLabel="Increase hourly rate">
          <Text style={styles.btnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 16, gap: 12, ...softCard() },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    grow: { flex: 1 },
    photo: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fcd535', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    img: { width: 56, height: 56 },
    plus: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
    label: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    btn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#e8f0fc', alignItems: 'center', justifyContent: 'center' },
    btnText: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#1c69d4' },
    value: { minWidth: 88, textAlign: 'center', fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  })
);
