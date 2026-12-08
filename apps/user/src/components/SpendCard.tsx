import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { martSwap } from '../utils/martInk';
import { Colors, FONTS, Gradient, money, MoneyIcon, themedStyles, MoneyText } from '@ongarage/shared';

const spendGradient = () => [
  { offset: '0', color: martSwap('#e0edff') },
  { offset: '0.55', color: martSwap('#cfe2ff') },
  { offset: '1', color: martSwap('#bcd5fd') },
];

export type SpendRow = { label: string; count: number; amount: number; color: string };

/** The total spent, with its parts as one bar and a column each: at the head of Activity's completed list and of OnMart's bought orders. */
export const SpendCard: React.FC<{ total: number; rows: SpendRow[]; /** At the right of the caption (OnMart: which vehicle). */ control?: React.ReactNode; /** Of the total, what is not paid yet. */ owed?: number }> = ({ total, rows, control, owed }) => (
  <View style={styles.spendCard} accessibilityLabel="Total spending detail">
    <Gradient stops={spendGradient()} />
    <View style={styles.spendGlow} pointerEvents="none" />
    <View style={styles.spendHead}>
      <Text style={styles.spendCaption}>මුළු වියදම</Text>
      {control}
    </View>
    <View style={styles.spendTotalRow}>
      <MoneyText icon style={styles.spendTotal}>{money(total)}</MoneyText>
      {/* The money icon sits a little further right of the total. */}
      <View style={{ marginTop: -8 }}>
        <MoneyIcon size={30} />
      </View>
    </View>
    {owed !== undefined && total > 0 && (
      <Text style={styles.spendCaption}>{owed > 0 ? `ගෙවා ඇත ${money(total - owed)} · තවම ගෙවිය යුතු ${money(owed)}` : '✓ සියල්ල ගෙවා ඇත'}</Text>
    )}
    <View style={styles.spendBar}>
      {total > 0 ? (
        rows.filter((r) => r.amount > 0).map((r) => <View key={r.label} style={{ flex: r.amount, backgroundColor: r.color, borderRadius: 4 }} />)
      ) : (
        <View style={{ flex: 1, backgroundColor: Colors.subtleBorder }} />
      )}
    </View>
    <View style={styles.spendCols}>
      {rows.map((r) => (
        <View key={r.label} style={styles.spendCol}>
          <View style={styles.spendLabelRow}>
            <View style={[styles.spendDot, { backgroundColor: r.color }]} />
            <Text style={styles.spendLabel} numberOfLines={1}>
              {r.label}
            </Text>
          </View>
          <Text style={styles.spendAmount} numberOfLines={1} adjustsFontSizeToFit>
            {money(r.amount)}
          </Text>
          <Text style={styles.spendCount}>{r.count > 0 ? `${r.count} ක්` : '—'}</Text>
        </View>
      ))}
    </View>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    spendCard: { padding: 16, borderRadius: 26, borderWidth: 1.5, borderColor: '#facc15', gap: 4, overflow: 'hidden', backgroundColor: martSwap('#cfe2ff'), shadowColor: martSwap('#93c5fd'), shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 3 },
    spendGlow: { position: 'absolute', top: -60, right: -40, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255, 255, 255, 0.12)' },
    spendCaption: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: '#000000' },
    spendHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    spendTotalRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    spendTotal: { fontSize: 24, fontFamily: FONTS.titleBold, color: '#000000' },
    spendBar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 3, marginTop: 8, marginBottom: 10 },
    spendCols: { flexDirection: 'row', gap: 12 },
    spendCol: { flex: 1, gap: 2 },
    spendLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    spendDot: { width: 9, height: 9, borderRadius: 5 },
    spendLabel: { flex: 1, fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: '#000000' },
    spendAmount: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: '#000000' },
    spendCount: { fontSize: 10, fontFamily: FONTS.bodyRegular, color: '#000000' },
  })
);
