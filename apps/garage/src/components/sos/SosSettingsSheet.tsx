import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, navy, softFill, themedStyles, VehicleIcon3D } from '@ongarage/shared';
import { Sheet } from '../Sheet';
import { RANGE_CHOICES, VEHICLE_CHIPS } from './sosVehicles';

const ALL = VEHICLE_CHIPS.map((c) => c.id);

/**
 * What the garage takes on SOS, as two questions: how far (pick one) and which vehicles (pick any, at least one).
 * Every tap applies at once, and the button says what the choice shows
 * (mock-up: docs/garage-home-variations/garage-sos-settings.html).
 */
export const SosSettingsSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  coverageKm: number;
  onRange: (km: number) => void;
  /** Empty means every group. */
  vehicleIds: string[];
  onVehicles: (ids: string[]) => void;
  /** How many requests the list shows with this choice; null while SOS is off. */
  count: number | null;
}> = ({ visible, onClose, coverageKm, onRange, vehicleIds, onVehicles, count }) => {
  const picked = vehicleIds.length ? vehicleIds : ALL;
  // Said after a tap on the only ticked tile.
  const [lastOne, setLastOne] = useState(false);
  useEffect(() => setLastOne(false), [visible]);
  const toggle = (id: string) => {
    const next = picked.includes(id) ? picked.filter((x) => x !== id) : ALL.filter((x) => x === id || picked.includes(x));
    setLastOne(next.length === 0);
    if (next.length) onVehicles(next.length === ALL.length ? [] : next);
  };
  return (
    <Sheet
      visible={visible}
      title="SOS සැකසුම්"
      onClose={onClose}
      footer={
        <Pressable style={styles.done} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close SOS settings">
          <Text style={styles.doneText}>{count === null ? 'හරි' : count === 0 ? 'හරි · ඉල්ලීම් නැත' : `හරි · ඉල්ලීම් ${count}ක් පෙන්වයි`}</Text>
        </Pressable>
      }
    >
      <View style={styles.body}>
        <Text style={styles.question}>කොපමණ දුරට යනවද?</Text>
        <View style={styles.segments}>
          {RANGE_CHOICES.map((km) => {
            const on = coverageKm === km;
            return (
              <Pressable key={km} accessibilityRole="radio" accessibilityLabel={`Range ${km} km`} accessibilityState={{ selected: on }} onPress={() => onRange(km)} style={[styles.segment, on && styles.segmentOn]}>
                <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{`${km} km`}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.question, styles.next]}>ඔබ හදන්නේ මොන වාහනද?</Text>
        <View style={styles.tiles}>
          {VEHICLE_CHIPS.map((chip) => {
            const on = picked.includes(chip.id);
            return (
              <Pressable key={chip.id} accessibilityRole="checkbox" accessibilityLabel={`Vehicle filter ${chip.label}`} accessibilityState={{ checked: on }} onPress={() => toggle(chip.id)} style={[styles.tile, on && styles.tileOn]}>
                <View style={!on && styles.photoOff}>
                  {chip.image ? <Image source={chip.image} style={styles.picture} resizeMode="contain" /> : <VehicleIcon3D type={chip.photo!} size={64} />}
                </View>
                <Text style={[styles.tileText, !on && styles.tileTextOff]} numberOfLines={2}>{chip.label}</Text>
                <View style={[styles.box, on && styles.boxOn]}>{on && <Text style={styles.tick}>✓</Text>}</View>
              </Pressable>
            );
          })}
        </View>
        {lastOne && <Text style={styles.hint}>අවම වශයෙන් එක වාහන වර්ගයක් තිබිය යුතුයි.</Text>}
        {count === 0 && (
          <View style={styles.warn}>
            <Text style={styles.warnText}>{`මේ තේරීමට දැන් ඉල්ලීම් නැත.${coverageKm < RANGE_CHOICES[RANGE_CHOICES.length - 1] ? ' දුර වැඩි කර බලන්න.' : ''}`}</Text>
          </View>
        )}
      </View>
    </Sheet>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      body: { gap: 8, paddingBottom: 8 },
      question: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      next: { marginTop: 8 },
      segments: { flexDirection: 'row', padding: 4, borderRadius: 26, backgroundColor: softFill() },
      segment: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
      segmentOn: { backgroundColor: navy() },
      segmentText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      segmentTextOn: { color: '#ffffff' },
      tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
      // Three to a row: the basis is under a third so the gaps fit, and each then grows to fill.
      tile: { flexBasis: '30%', flexGrow: 1, height: 104, alignItems: 'center', justifyContent: 'center', padding: 4, borderRadius: 16, borderWidth: 2, borderColor: Colors.subtleBorder, backgroundColor: Colors.bgCard },
      tileOn: { borderColor: navy() },
      photoOff: { opacity: 0.35 },
      picture: { width: 64, height: 48 },
      tileText: { textAlign: 'center', fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      tileTextOff: { color: Colors.textMuted },
      box: { position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 8, borderWidth: 2, borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
      boxOn: { backgroundColor: navy(), borderColor: navy() },
      tick: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodyBold, color: '#fff' },
      hint: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      warn: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff3dc' },
      warnText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#8a4b00' },
      done: { minHeight: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary },
      doneText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#fff' },
    }),
  { exactType: true }
);
