import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, themedStyles, MoneyText } from '@ongarage/shared';
import { useVehicles } from '../../context/VehiclesContext';
import { nextServiceOf, useServiceRecords } from '../ServiceRecordsSheet';
import { FlowButton } from '../FlowButton';
import { formatDate, money } from '../../utils/format';

const TONE = { overdue: '#dc2626', due: '#dc2626', soon: '#b45309', ok: '#047857' } as const;
const WORD = { overdue: 'කල් ඉකුත්වී ඇත', due: 'අද', soon: 'ළඟයි', ok: 'සුදානම්' } as const;

/**
 * Home's vehicle card (the spine of the owner app): what this vehicle needs next and what it has cost, in one glance, with the one action that follows: book the service.
 * Three facts only: the next service, the spend this year, and the last service. With no service on record, it says so and offers the booking.
 */
export const HomeVehicleCard: React.FC<{ onBook: () => void }> = ({ onBook }) => {
  const { activeVehicle } = useVehicles();
  const records = useServiceRecords(activeVehicle);
  const next = nextServiceOf(records);
  const year = new Date().getFullYear();
  const spent = records.filter((r) => new Date(r.at).getFullYear() === year).reduce((sum, r) => sum + (r.amount || 0), 0);
  const last = records[0];
  const state = next?.reminder.state;
  const days = next?.reminder.daysLeft;
  const km = next?.reminder.kmLeft;
  const when =
    days !== undefined && days > 0 ? `දින ${days} කින්` : days !== undefined && days < 0 ? `දින ${-days} කට පෙර` : days === 0 ? 'අද' : km !== undefined ? `කි.මී. ${Math.abs(km)} ${km >= 0 ? 'කින්' : 'කට පෙර'}` : '';
  return (
    <View style={styles.card} accessibilityLabel="Vehicle card">
      <View style={styles.head}>
        <Text style={styles.label}>ඊළඟ සර්විස් එක</Text>
        {!!state && (
          <View style={[styles.pill, { backgroundColor: `${TONE[state]}22` }]}>
            <Text style={[styles.pillText, { color: TONE[state] }]}>{WORD[state]}</Text>
          </View>
        )}
      </View>
      {next ? (
        <Text style={[styles.big, { color: TONE[state!] }]}>
          {when}
          {days !== undefined && km !== undefined && km >= 0 ? <Text style={styles.sub}>  ·  කි.මී. {km} ක්</Text> : null}
        </Text>
      ) : (
        <Text style={styles.empty}>මෙම වාහනයේ සර්විස් සටහනක් තවම නැත.</Text>
      )}
      <View style={styles.rule} />
      <View style={styles.facts}>
        <View style={styles.fact}>
          <Text style={styles.label}>මේ වසරේ වියදම</Text>
          <MoneyText icon style={styles.money}>{money(spent)}</MoneyText>
        </View>
        <View style={styles.fact}>
          <Text style={styles.label}>අවසන් සර්විස්</Text>
          <Text style={styles.value} numberOfLines={1}>{last ? formatDate(last.at) : '—'}</Text>
        </View>
      </View>
      <FlowButton label="සර්විස් එක වෙන් කරන්න ›" onPress={onBook} a11y="Book the service" />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { gap: 3, padding: 16, borderRadius: 22, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: '#f3f4f6', shadowColor: '#1e3a8a', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.07, shadowRadius: 14, elevation: 1 },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 },
    label: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    pill: { paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center' },
    pillText: { fontSize: 12.5, fontFamily: FONTS.bodyBold },
    big: { fontSize: 22, lineHeight: 30, fontFamily: FONTS.titleBold },
    sub: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    empty: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    rule: { height: 1, backgroundColor: Colors.subtleBorder, marginTop: 10, marginBottom: 8 },
    facts: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    fact: { flex: 1, gap: 1 },
    money: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    value: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
  })
);
