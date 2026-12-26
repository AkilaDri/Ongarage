import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { CloseCode, Colors, directionsUrl, FONTS,  money, stopFee, themedStyles } from '@ongarage/shared';
import { useWorkshops } from '../../context/WorkshopContext';
import { useUserLocation } from '../../context/LocationContext';
import { Sheet } from '../Sheet';
import { awaitingCollection } from '../../utils/ownerNeed';
import { FlowButton } from '../FlowButton';

/** Under a job the owner stopped at the report, while the vehicle is still at the garage: where it is, what to pay, and the way to take it back. */
export const StoppedPickup: React.FC<{ id: string; phone?: string; coords?: { latitude: number; longitude: number } }> = ({ id, phone, coords }) => {
  const { workshops, collectStopped } = useWorkshops();
  const user = useUserLocation();
  const [open, setOpen] = useState(false);
  const w = workshops[id];
  // A job from an SOS says this on its own page.
  if (!w || w.progress.sosFees || !awaitingCollection(w)) return null;
  return (
    <View style={styles.box} accessibilityLabel="Collect the vehicle">
      <Text style={styles.text}>
        වාහනය {w.garageName} හි ඇත — {money(stopFee(w.progress))} ගෙවා රැගෙන යන්න.
      </Text>
      <View style={styles.links}>
        {!!phone && (
          <Pressable style={styles.link} onPress={() => Linking.openURL(`tel:${phone.replace(/\s/g, '')}`)} accessibilityRole="button" accessibilityLabel="Call the garage">
            <Text style={styles.linkText}>📞 අමතන්න</Text>
          </Pressable>
        )}
        {!!coords && (
          <Pressable style={styles.link} onPress={() => Linking.openURL(directionsUrl(coords, user.coords))} accessibilityRole="button" accessibilityLabel="Directions to the garage">
            <Text style={styles.linkText}>🗺️ දිශාවන්</Text>
          </Pressable>
        )}
      </View>
      <FlowButton label="වාහනය රැගෙන ගැනීම" icon="🔑" variant="primary" onPress={() => setOpen(true)} />
      <Sheet visible={open} title="වාහනය රැගෙන ගැනීම" subtitle={w.garageName} onClose={() => setOpen(false)}>
        <CloseCode code={w.progress.closeCode} title="මෙම කේතය ගරාජයට පෙන්වන්න" caption={`${w.progress.sosFees ? 'SOS ගාස්තු' : 'පරීක්ෂා ගාස්තුව'} ${money(stopFee(w.progress))} ගරාජයට ගෙවන්න.`} />
        <FlowButton
          label="රැගෙන ගත්තා"
          icon="✓"
          variant="success"
          onPress={() => {
            collectStopped(id);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { gap: 8, paddingHorizontal: 8, paddingVertical: 8 },
    text: { fontSize: 13.5, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    links: { flexDirection: 'row', gap: 16 },
    link: { minHeight: 44, justifyContent: 'center' },
    linkText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  })
);
