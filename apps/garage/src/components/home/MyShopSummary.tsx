import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, GlassIcon, softCard, themedStyles } from '@ongarage/shared';
import { useNotice } from '../../context/NoticeContext';

/** Counts the My Shop summary shows. The shop side (requests, pickups, stock) lives in the OnMart Shop app, which is not built yet, so the page passes zeros. */
export type MyShopCounts = { requests: number; pickups: number; lowStock: number };

const COUNT_ROWS: { key: keyof MyShopCounts; emoji: string; label: string }[] = [
  { key: 'requests', emoji: '📨', label: 'නව ඉල්ලීම්' },
  { key: 'pickups', emoji: '🏪', label: 'කවුන්ටරයෙන් රැගෙන යාමට' },
  { key: 'lowStock', emoji: '⚠️', label: 'තොගය අඩු කොටස්' },
];

/** A short summary of the garage's own parts shop, with one link to the shop app (dimmed until it exists). */
export const MyShopSummary: React.FC<{ counts: MyShopCounts }> = ({ counts }) => {
  const { notify } = useNotice();
  const allZero = COUNT_ROWS.every((r) => counts[r.key] === 0);
  const openShopApp = () => notify({ icon: '🏪', title: 'OnMart Shop', body: 'OnMart Shop app ඉක්මනින් එනවා', tone: 'primary' });
  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Text style={styles.title}>අද වෙළඳසැල</Text>
        <View style={styles.counts}>
          {COUNT_ROWS.map((r) => (
            <View key={r.key} style={styles.count}>
              <Text style={styles.countEmoji}>{r.emoji}</Text>
              <Text style={styles.countNum}>{counts[r.key]}</Text>
              <Text style={styles.countLabel}>{r.label}</Text>
            </View>
          ))}
        </View>
        {allZero && <Text style={styles.empty}>OnMart Shop app තවම සම්බන්ධ වී නැත. ඒ නිසා ගණන් 0 ලෙස පෙන්වයි.</Text>}
      </View>
      <Pressable style={[styles.card, styles.action, styles.soon]} onPress={openShopApp} accessibilityRole="button" accessibilityLabel="Open the OnMart Shop app (coming soon)">
        <GlassIcon emoji="🏪" small />
        <View style={styles.actionBody}>
          <Text style={styles.actionTitle}>OnMart Shop app ඇරින්න</Text>
          <Text style={styles.soonText}>ඉක්මනින්</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 12, padding: 16 },
    card: { borderRadius: 20, padding: 16, ...softCard() },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain, marginBottom: 12 },
    counts: { flexDirection: 'row', gap: 8 },
    count: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 14, backgroundColor: Colors.bgBody },
    countEmoji: { fontSize: 18, lineHeight: 26 },
    countNum: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    countLabel: { fontSize: 11, lineHeight: 16, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    empty: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 12 },
    action: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
    soon: { opacity: 0.5 },
    actionBody: { flex: 1 },
    actionTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    soonText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    chevron: { fontSize: 22, lineHeight: 28, color: Colors.textMuted },
  })
);
