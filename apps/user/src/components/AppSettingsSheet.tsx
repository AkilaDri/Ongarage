import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, themedStyles } from '@ongarage/shared';
import { Sheet } from './Sheet';

/** What the app does today about notifications and privacy. Language is chosen on the Account page. */
export const AppSettingsSheet: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => (
  <Sheet visible={visible} title="දැනුම්දීම් සහ පෞද්ගලිකත්වය" subtitle="යෙදුම ඔබේ තොරතුරු භාවිතා කරන ආකාරය" onClose={onClose}>
    <Text style={styles.label}>දැනුම්දීම්</Text>
    <View style={[styles.list, styles.note]}>
      <Text style={styles.title}>දුරකථන දැනුම්දීම් තවම නැත</Text>
      <Text style={styles.sub}>රැකියා සහ ලංසු යාවත්කාලීන දැනට පෙන්වන්නේ යෙදුම විවෘතව ඇති විට පමණි.</Text>
    </View>

    <Text style={styles.label}>පෞද්ගලිකත්වය</Text>
    <View style={[styles.list, styles.note]}>
      <Text style={styles.sub}>ගරාජයකට ඔබේ දුරකථන අංකය පෙනෙන්නේ ලංසුවක් පිළිගත් හෝ වෙන්කිරීමක් තහවුරු වූ පසුවයි.</Text>
      <View style={styles.line} />
      <Text style={styles.sub}>ඔබ එවන විස්තර, ඡායාරූප සහ හඬ සටහන් භාවිතා වන්නේ රැකියාව සඳහා පමණි.</Text>
      <View style={styles.line} />
      <Text style={styles.sub}>AI යෝජනා (උදා: සේවා වර්ගය) යෝජනා පමණි — තීරණය ඔබගේයි.</Text>
    </View>
  </Sheet>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    label: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginTop: 4 },
    list: { backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.borderColor, borderRadius: 22, overflow: 'hidden' },
    note: { padding: 14, gap: 8 },
    line: { height: 1, backgroundColor: Colors.borderColor },
    title: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  })
);
