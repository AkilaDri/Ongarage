import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Colors, dayText, daysOverdue, FONTS, getThemeMode, Sheet, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { money } from '../../utils/format';
import { Toast } from '../Toast';
import type { Booking } from '../../types';

const REASONS = ['දැනටමත් කල් දුන්නා', 'දිනය ඉතා දුරයි', 'ගෙවීමක් අවශ්‍යයි'];

/** A late customer asked for a new payment date: the amount overdue and the day asked for, what accepting does, and accept / refuse (a refusal with a short reason). */
export const NewDateSheet: React.FC<{ booking: Booking; visible: boolean; onClose: () => void }> = ({ booking: b, visible, onClose }) => {
  const { answerPaymentNewDate } = useGarage();
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState('');
  const pay = b.progress?.payment;
  if (!pay) return null;
  const done = (ok: boolean) => {
    answerPaymentNewDate(b.id, ok, ok ? undefined : reason);
    setRefusing(false);
    setReason('');
    onClose();
  };
  const late = daysOverdue(pay);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      overlay={<Toast topOffset={40} />}
      title={`${b.customer.name} · නව ගෙවීම් දිනය`}
      footer={
        refusing ? (
          <View style={styles.row}>
            <View style={styles.flex1}>
              <ActionButton label="ආපසු" variant="ghost" onPress={() => setRefusing(false)} />
            </View>
            <View style={styles.flex1}>
              <ActionButton label="ප්‍රතික්ෂේප කරන්න" variant="sos" onPress={() => done(false)} />
            </View>
          </View>
        ) : (
          <View style={styles.row}>
            <View style={styles.flex1}>
              <ActionButton label="ප්‍රතික්ෂේප කරන්න" variant="ghost" onPress={() => setRefusing(true)} />
            </View>
            <View style={styles.flex1}>
              <ActionButton label="පිළිගන්න" variant="primary" onPress={() => done(true)} />
            </View>
          </View>
        )
      }
    >
      <View style={styles.card} accessibilityLabel="New date request">
        <View style={styles.flex1}>
          <Text style={styles.mut}>හිඟ මුදල</Text>
          <Text style={styles.big}>{money(pay.balance)}</Text>
          {late > 0 && <Text style={styles.mut}>දින {late}ක් පරක්කුයි</Text>}
        </View>
        <View style={styles.right}>
          <Text style={styles.mut}>ඉල්ලන දිනය</Text>
          <Text style={styles.big}>{dayText(pay.promisedAt ?? pay.recordedAt)}</Text>
        </View>
      </View>
      <View style={styles.info}>
        <Text style={styles.infoText}>
          පිළිගත්තොත්: ඔහුට <Text style={styles.bold}>ඔබේ ගරාජයට පමණක්</Text> එතෙක් Booking කළ හැක. වෙනත් ගරාජ, quotes සහ bids තවමත් අවහිරයි. SOS විවෘතව පවතී. දිනය ඉක්මවා නොගෙවූ විට මෙම ඉඩ අවසන් වේ.
        </Text>
      </View>
      {refusing && (
        <View style={styles.reasons}>
          <Text style={styles.mut}>හේතුව (අවශ්‍ය නම්)</Text>
          <View style={styles.chips}>
            {REASONS.map((r) => (
              <Pressable key={r} accessibilityRole="button" accessibilityLabel={`Reason: ${r}`} onPress={() => setReason(reason === r ? '' : r)} style={[styles.chip, reason === r && styles.chipOn]}>
                <Text style={[styles.chipText, reason === r && styles.chipTextOn]}>{r}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    row: { flexDirection: 'row', gap: 8 },
    right: { alignItems: 'flex-end' },
    card: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 16, backgroundColor: Colors.bgCard },
    mut: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    big: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain },
    info: { padding: 12, borderRadius: 16, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.12)' : '#e6eefb' },
    infoText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    bold: { fontFamily: FONTS.bodyBold },
    reasons: { gap: 8 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center', backgroundColor: Colors.bgCard },
    chipOn: { backgroundColor: '#0e2a5c' },
    chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#ffffff' },
  })
);
