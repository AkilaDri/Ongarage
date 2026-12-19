import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors, FONTS, Gradient, money, themedStyles } from '@ongarage/shared';
import { MART_FOREST, MART_LIME } from '../martPalette';

export type SpendRow = { label: string; count: number; amount: number; color: string };

// The owner app's donut: small and thin, so it supports the total instead of competing with it.
const R = 36;
const RING = 12;
const BOX = 2 * R + RING + 4;
const AROUND = 2 * Math.PI * R;

/**
 * The total spent on parts, first and largest, with a small donut beside it and its parts as one line each: the owner app's OnMart total card
 * (pale green gradient, lime edge), at the head of the completed Orders. Tapping a slice's line lights that pair.
 */
export const OrdersSpendCard: React.FC<{ total: number; rows: SpendRow[]; control?: React.ReactNode; unit?: string }> = ({ total, rows, control, unit = 'ඇණවුම්' }) => {
  const [picked, setPicked] = useState<number | null>(null);
  const slices = rows.map((r, i) => ({ i, value: Math.max(0, r.amount), color: r.color })).filter((s) => s.value > 0);
  const whole = slices.reduce((s, x) => s + x.value, 0);
  const gap = slices.length > 1 ? 3 : 0;
  let off = 0;
  const arcs = slices.map((s) => {
    const len = (s.value / whole) * AROUND;
    const arc = { ...s, off, len: Math.max(0, len - gap) };
    off += len;
    return arc;
  });
  const jobs = rows.reduce((s, r) => s + r.count, 0);
  const ordered = rows.map((r, i) => ({ ...r, i })).sort((a, b) => b.amount - a.amount);

  return (
    <View style={styles.card} accessibilityLabel="Total spending detail">
      <Gradient stops={[{ offset: '0', color: '#e3f3d3' }, { offset: '0.55', color: '#d3eeb9' }, { offset: '1', color: '#c6e8a6' }]} />
      <View style={styles.glow} pointerEvents="none" />
      {!!control && <View style={styles.control}>{control}</View>}
      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.caption}>මුළු වියදම</Text>
          <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{money(total)}</Text>
          <Text style={styles.sub}>{unit} {jobs}</Text>
        </View>
        <View style={styles.donut} accessibilityLabel="Spending chart">
          <Svg width={BOX} height={BOX}>
            <Circle cx={BOX / 2} cy={BOX / 2} r={R} fill="none" stroke="rgba(15, 23, 42, 0.1)" strokeWidth={RING} />
            {arcs.map((a) => (
              <Circle
                key={a.i}
                cx={BOX / 2}
                cy={BOX / 2}
                r={R}
                fill="none"
                stroke={a.color}
                strokeWidth={picked === a.i ? RING + 4 : RING}
                opacity={picked === null || picked === a.i ? 1 : 0.3}
                strokeDasharray={`${a.len} ${AROUND}`}
                strokeDashoffset={-a.off}
                transform={`rotate(-90 ${BOX / 2} ${BOX / 2})`}
              />
            ))}
          </Svg>
        </View>
      </View>
      <View style={styles.rule} />
      {ordered.map((r) => (
        <Pressable
          key={r.label}
          style={[styles.line, picked === r.i && styles.lineOn, { opacity: picked !== null && picked !== r.i ? 0.3 : r.amount > 0 ? 1 : 0.5 }]}
          onPress={() => setPicked((p) => (p === r.i ? null : r.i))}
          accessibilityRole="button"
          accessibilityLabel={`${r.label} ${money(r.amount)}`}
        >
          <View style={[styles.dot, { backgroundColor: r.color }]} />
          <Text style={styles.label} numberOfLines={1}>
            {r.label}
            {r.count > 0 && <Text style={styles.count}>  {r.count}</Text>}
          </Text>
          <Text style={styles.amount} numberOfLines={1}>{money(r.amount)}</Text>
        </Pressable>
      ))}
    </View>
  );
};

export const spendRowColors = { job: MART_FOREST, own: MART_LIME };

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { padding: 16, borderRadius: 26, borderWidth: 1.5, borderColor: MART_LIME, overflow: 'hidden', backgroundColor: '#d3eeb9', shadowColor: '#a9dc7c', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 3 },
    glow: { position: 'absolute', top: -60, right: -40, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255, 255, 255, 0.12)' },
    control: { alignItems: 'flex-end', marginBottom: 8 },
    hero: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    heroText: { flex: 1 },
    caption: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#000000' },
    total: { fontSize: 34, lineHeight: 48, fontFamily: FONTS.titleBold, color: '#000000' },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#475569' },
    donut: { width: BOX, height: BOX },
    rule: { height: 1, marginVertical: 8, backgroundColor: 'rgba(15, 23, 42, 0.12)' },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: 8 },
    lineOn: { backgroundColor: 'rgba(255, 255, 255, 0.6)' },
    dot: { width: 8, height: 8, borderRadius: 4 },
    label: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#000000' },
    count: { fontSize: 12, color: '#475569' },
    amount: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#000000', textAlign: 'right' },
  })
);
