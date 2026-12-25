import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, softCard, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { firstName, memberNow, type MemberNow } from '../../utils/today';

const WORD: Record<MemberNow, string> = { free: 'නිදහස්', work: 'වැඩක', sos: 'SOS' };

/** Who is free, for a garage that gives whole jobs to others. A tap opens the team page. */
export const TeamBlock: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const { team, bookings, crew } = useGarage();
  if (!team.length) return null;
  const people = team.map((m) => ({ m, now: memberNow(m, bookings, crew.onJobIds) }));
  return (
    <View style={styles.zone}>
      <View style={styles.head}>
        <Text style={styles.headText} accessibilityRole="header">කණ්ඩායම</Text>
        <Text style={styles.headText}>{people.filter((p) => p.now === 'free').length} නිදහස්</Text>
      </View>
      <Pressable style={styles.card} onPress={onOpen} accessibilityRole="button" accessibilityLabel="Open the team page">
        {people.map(({ m, now }) => (
          <View key={m.id} style={styles.person}>
            <View style={styles.face}><Text style={styles.faceText}>{m.name.slice(0, 1)}</Text></View>
            <Text style={styles.name} numberOfLines={1}>{firstName(m)}</Text>
            <Text style={[styles.state, now !== 'free' && styles.busy]}>{WORD[now]}</Text>
          </View>
        ))}
      </Pressable>
    </View>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      zone: { marginBottom: 16 },
      head: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 8 },
      headText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
      card: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 22, paddingVertical: 8, rowGap: 12, ...softCard() },
      person: { width: '33.33%', alignItems: 'center', paddingHorizontal: 4 },
      face: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e6eefb', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
      faceText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
      name: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      state: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#166534' },
      busy: { color: '#a85b00' },
    }),
  { exactType: true }
);
