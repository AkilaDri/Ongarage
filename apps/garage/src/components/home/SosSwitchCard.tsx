import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, softCard, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';

const UNDO_MS = 6000;

/** Taking SOS or not, apart from the workshop being open. Only the owner turns it. */
export const SosSwitchCard: React.FC = () => {
  const { profile, sosOn, setSosOn } = useGarage();
  // The last tap here, offered back for a few seconds: what it set, and how to put it back.
  const [last, setLast] = useState<{ to: boolean; undo: () => void } | null>(null);
  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), UNDO_MS);
    return () => clearTimeout(t);
  }, [last]);
  // Only the switch changes SOS: the badge and the words are labels, so a stray tap on the card does nothing.
  return (
    <View style={styles.card}>
      <View style={styles.main}>
      <View style={[styles.tag, !sosOn && styles.tagOff]}>
        <Text style={[styles.tagText, !sosOn && styles.tagTextOff]}>SOS</Text>
      </View>
      <View style={styles.flex1}>
        <Text style={styles.title} numberOfLines={1}>{sosOn ? 'SOS ගනී' : 'SOS නවතා ඇත'}</Text>
        <Text style={styles.sub}>{!sosOn ? 'ඉල්ලීම් නොලැබේ' : `${profile.coverageKm} km ඇතුළත`}</Text>
      </View>
      {!!last && last.to === sosOn && (
        <Pressable style={styles.undo} onPress={() => { last.undo(); setLast(null); }} accessibilityRole="button" accessibilityLabel="Undo the SOS change">
          <Text style={styles.undoText}>ආපසු</Text>
        </Pressable>
      )}
      <Pressable style={styles.hit} onPress={() => setLast({ to: !sosOn, undo: setSosOn(!sosOn) })} accessibilityRole="switch" accessibilityLabel="Take SOS requests" accessibilityState={{ checked: sosOn }}>
        <View style={[styles.track, sosOn && styles.trackOn]}>
          <View style={styles.thumb} />
        </View>
      </Pressable>
      </View>
    </View>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      card: { borderRadius: 22, paddingHorizontal: 16, paddingVertical: 8, marginBottom: 16, ...softCard() },
      main: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
      flex1: { flex: 1 },
      tag: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#d92d20', alignItems: 'center', justifyContent: 'center' },
      tagOff: { backgroundColor: '#e2e8f0' },
      tagText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      tagTextOff: { color: '#64748b' },
      title: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      hit: { width: 56, minHeight: 48, alignItems: 'flex-end', justifyContent: 'center' },
      undo: { minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
      undoText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#1c69d4' },
      track: { width: 48, height: 24, borderRadius: 12, padding: 4, backgroundColor: '#cbd5e1', alignItems: 'flex-start', justifyContent: 'center' },
      trackOn: { backgroundColor: '#16a34a', alignItems: 'flex-end' },
      thumb: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#ffffff' },
    }),
  { exactType: true }
);
