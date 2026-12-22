import React, { useEffect, useState } from 'react';
import { pickPhotos } from '../../utils/photos';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, themedStyles } from '../../theme/colors';
import { FONTS } from '../../theme/fonts';
import { ActionButton } from '../Glass';
import { Sheet } from '../Sheet';
import { PhotoStrip } from '../PhotoStrip';

export type CheckInDetails = { mileageKm?: number; fuel?: 'E' | '1/4' | '1/2' | '3/4' | 'F'; stays: boolean };
const FUEL: NonNullable<CheckInDetails['fuel']>[] = ['E', '1/4', '1/2', '3/4', 'F'];

/**
 * Vehicle received (at the garage, or at the owner's door): photos of its condition
 * before any work. They protect both sides if there's a dispute later, and guarantee
 * claims need them.
 */
export const CheckInSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  overlay?: React.ReactNode;
  subject: { title: string; vehicle: string };
  doorstep: boolean;
  /** The photos already sent, opened to change them (the chat's edit chip on the "vehicle received" line). */
  initialPhotos?: string[];
  /** Also ask for the odometer, the fuel level and whether the owner stays (the garage app). Off for the other apps. */
  withDetails?: boolean;
  /** The odometer already known (last visit), used as the starting value. */
  odometerKm?: number;
  onConfirm: (photos: string[], details?: CheckInDetails) => void;
}> = ({ visible, onClose, overlay, subject, doorstep, initialPhotos, withDetails, odometerKm, onConfirm }) => {
  const [photos, setPhotos] = useState<string[]>([]);
  const [odo, setOdo] = useState('');
  const [fuel, setFuel] = useState<CheckInDetails['fuel']>();
  const [stays, setStays] = useState(false);
  useEffect(() => {
    if (visible) {
      setPhotos(initialPhotos ?? []);
      setOdo(odometerKm ? String(odometerKm) : '');
      setFuel(undefined);
      setStays(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <Sheet
      visible={visible}
      title={`${doorstep ? 'අයිතිකරු වෙත පැමිණියා' : 'වාහනය ලැබුණා'}${initialPhotos ? ' · සංස්කරණය' : ''}`}
      subtitle={`${subject.title} · ${subject.vehicle}`}
      onClose={onClose}
      overlay={overlay}
      footer={
        <ActionButton
          label={initialPhotos ? 'වෙනස්කම් සුරකින්න' : 'ලැබුණු බව තහවුරු කර පරීක්ෂාව අරඹන්න'}
          icon="✓"
          variant="primary"
          disabled={photos.length < 2 || (!!withDetails && (!odo || !fuel))}
          onPress={() => {
            onConfirm(photos, withDetails ? { mileageKm: Number(odo) || undefined, fuel, stays } : undefined);
            onClose();
          }}
        />
      }
    >
      <Text style={styles.label}>වාහනයේ තත්ත්වය — අවම ඡායාරූප 2ක් (ඉදිරිපස, පසුපස / හානි)</Text>
      <PhotoStrip photos={photos} height={90} onAdd={photos.length < 6 ? () => void pickPhotos(6 - photos.length).then((ph) => ph.length && setPhotos((p) => [...p, ...ph])) : undefined} addLabel="ඡායාරූපයක්" />
      {withDetails && (
        <View style={styles.block}>
          <Text style={styles.label}>ඔඩෝමීටරය (km)</Text>
          <TextInput
            value={odo}
            onChangeText={(t) => setOdo(t.replace(/[^0-9]/g, '').slice(0, 7))}
            keyboardType="number-pad"
            placeholder="උදා: 84200"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
            accessibilityLabel="Odometer reading"
          />
          <Text style={styles.label}>ඉන්ධන මට්ටම</Text>
          <View style={styles.row}>
            {FUEL.map((f) => (
              <Pressable key={f} onPress={() => setFuel(f)} style={[styles.chip, fuel === f && styles.chipOn]} accessibilityRole="button" accessibilityLabel={`Fuel level ${f}`} accessibilityState={{ selected: fuel === f }}>
                <Text style={[styles.chipText, fuel === f && styles.chipTextOn]}>{f}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.label}>වැඩ කරන අතරතුර අයිතිකරු</Text>
          <View style={styles.row}>
            {[{ v: true, t: 'රැඳී සිටී' }, { v: false, t: 'ඉවත් වේ' }].map((o) => (
              <Pressable key={o.t} onPress={() => setStays(o.v)} style={[styles.chip, styles.chipWide, stays === o.v && styles.chipOn]} accessibilityRole="button" accessibilityLabel={o.v ? 'Owner stays' : 'Owner leaves'} accessibilityState={{ selected: stays === o.v }}>
                <Text style={[styles.chipText, stays === o.v && styles.chipTextOn]}>{o.t}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <Text style={styles.hint}>මෙම ඡායාරූප අයිතිකරුටද පෙනේ. පසුව ගැටලුවක් ඇති වුවහොත් ඔබ දෙපාර්ශ්වයම ආරක්ෂා කරයි, සහ OnGarage Guarantee ඉල්ලීම් සඳහා අවශ්‍යයි.</Text>
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    label: { fontSize: 13.5, fontFamily: FONTS.titleBold, color: Colors.textMain },
    block: { gap: 8 },
    input: { minHeight: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 15, fontFamily: FONTS.bodyMedium, color: Colors.textMain, backgroundColor: Colors.subtleFill },
    row: { flexDirection: 'row', gap: 8 },
    chip: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    chipWide: { flex: 1 },
    chipOn: { backgroundColor: Colors.primary },
    chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    chipTextOn: { color: '#ffffff' },
    hint: { fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 16 },
  })
);
