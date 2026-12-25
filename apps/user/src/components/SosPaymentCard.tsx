import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Colors, dayText, FONTS, softCard, themedStyles, type JobPayment } from '@ongarage/shared';
import { money } from '../utils/format';

/** What the garage says it received for an SOS, for the owner to agree with or not. On the SOS screen and on its Activity record. */
export const SosPaymentCard: React.FC<{ payment: JobPayment; answer: 'yes' | 'no' | null | undefined; onAnswer: (a: 'yes' | 'no') => void }> = ({ payment, answer, onAnswer }) => (
  <View style={[styles.card, payment.balance > 0 && styles.owing]}>
    <Text style={styles.title}>{payment.corrected ? 'ගරාජය නිවැරදි කළ සටහන' : 'ගෙවීම'}</Text>
    <Row label={payment.balance > 0 ? 'ගෙවූ මුදල' : 'ගරාජය ලැබුණු බව'} value={money(payment.received)} />
    {payment.balance > 0 && <Row label="ඉතිරිය" value={money(payment.balance)} />}
    {payment.balance > 0 && <Text style={styles.caption}>{dayText(payment.promisedAt ?? payment.recordedAt)} දිනට ගෙවිය යුතුයි</Text>}
    {answer ? (
      <Text style={styles.caption}>{answer === 'yes' ? '✓ ඔබ මෙම සටහන තහවුරු කළා' : 'මෙය වැරදි බව ගරාජයට දැනුම් දුන්නා'}</Text>
    ) : (
      <View style={styles.buttons}>
        <View style={styles.no}>
          <ActionButton label="වැරදියි" variant="ghost" onPress={() => onAnswer('no')} />
        </View>
        <View style={styles.yes}>
          <ActionButton label="හරි" icon="✓" variant="primary" onPress={() => onAnswer('yes')} />
        </View>
      </View>
    )}
  </View>
);

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { ...softCard(), gap: 8, padding: 16, borderRadius: 22 },
    owing: { borderWidth: 1, borderColor: Colors.warning },
    title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    label: { flexShrink: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    value: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    caption: { fontSize: 13, lineHeight: 20, textAlign: 'center', fontFamily: FONTS.bodyMedium, color: Colors.textMain },
    buttons: { flexDirection: 'row', gap: 8 },
    no: { flex: 1 },
    yes: { flex: 2 },
  })
);
