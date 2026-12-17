import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, dayText, FONTS, getThemeMode, themedStyles } from '@ongarage/shared';
import { money } from '../../utils/format';
import { NewDateSheet } from './NewDateSheet';
import type { Booking } from '../../types';

/** The late customer's request for a new payment date (tap to answer), or the answer already given. Nothing when there is neither. */
export const NewDateRow: React.FC<{ booking: Booking }> = ({ booking: b }) => {
  const [open, setOpen] = useState(false);
  const pay = b.progress?.payment;
  if (!pay) return null;
  const day = dayText(pay.promisedAt ?? pay.recordedAt);

  if (pay.newDate === 'pending') {
    return (
      <>
        <Pressable accessibilityRole="button" accessibilityLabel="Answer new payment date" onPress={() => setOpen(true)} style={[styles.row, styles.ask]}>
          <View style={styles.flex1}>
            <Text style={styles.title}>{b.customer.name} නව ගෙවීම් දිනයක් ඉල්ලයි</Text>
            <Text style={styles.sub}>{day} · {money(pay.balance)}</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: '#1c69d4' }]}>
            <Text style={styles.pillText}>පිළිතුරු දෙන්න</Text>
          </View>
        </Pressable>
        <NewDateSheet booking={b} visible={open} onClose={() => setOpen(false)} />
      </>
    );
  }
  if (pay.acceptedUntil && pay.balance > 0) {
    return (
      <View style={[styles.row, styles.ok]} accessibilityLabel="New date accepted">
        <View style={styles.flex1}>
          <Text style={styles.title}>නව දිනය {dayText(pay.acceptedUntil)}</Text>
          <Text style={styles.sub}>පිළිගත්තා · ඔහුට ඔබේ ගරාජයට පමණක් Booking කළ හැක</Text>
        </View>
      </View>
    );
  }
  if (pay.newDate === 'refused') {
    return (
      <View style={[styles.row, styles.no]} accessibilityLabel="New date refused">
        <View style={styles.flex1}>
          <Text style={styles.title}>නව දිනය {day}</Text>
          <Text style={styles.sub}>ප්‍රතික්ෂේප කළා{pay.newDateRefusedReason ? ` · ${pay.newDateRefusedReason}` : ''}</Text>
        </View>
      </View>
    );
  }
  return null;
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, padding: 12, borderRadius: 16 },
    ask: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.12)' : '#e6eefb' },
    ok: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(52, 168, 83, 0.14)' : '#dcf5e3' },
    no: { backgroundColor: Colors.bgCard },
    title: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    pill: { minHeight: 32, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' },
    pillText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  })
);
