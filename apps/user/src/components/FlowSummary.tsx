import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, themedStyles } from '@ongarage/shared';
import { martSwap } from '../utils/martInk';

type Item = { text: string; /** At the right of the line (a quantity). */ right?: string; /** A muted line under it. */ sub?: string };
type Row = { label: string; value?: string; /** A list instead of one value: one line per item. */ items?: Item[]; /** Shows "වෙනස් කරන්න ›" at the right of the label, which opens what the row sums up. */ onEdit?: () => void; editLabel?: string; /** Show at most this many lines of the value (the rest is cut off). */ lines?: number; /** Two short items side by side: this row and the next `half` row share one line. */ half?: boolean };

/** "Your request at a glance": the last look before a flow sends it. The Bids card's look (26px corners, a light edge, a soft blue shadow); the title, then each item as a label above its value with a hairline between items. Rows marked `half` sit side by side in pairs. */
export const FlowSummary: React.FC<{ title: string; rows: Row[]; /** Something that belongs to the request but is set here (shown under the rows, over a hairline). */ children?: React.ReactNode; /** More air: taller sections, change links as small pills, each list item on two lines. */ roomy?: boolean; /** Each item on one line, the label at the left and the value at the right (for short values). */ compact?: boolean }> = ({ title, rows, children, roomy, compact }) => {
  const lines: Row[][] = [];
  rows.forEach((r) => {
    const last = lines[lines.length - 1];
    if (r.half && last && last.length === 1 && last[0].half) last.push(r);
    else lines.push([r]);
  });
  return (
    <View style={[styles.card, roomy && styles.cardRoomy]} accessibilityLabel="Summary">
      <Text style={styles.title}>{title}</Text>
      {lines.map((line, i) => (
        <View key={`${line[0].label}-${i}`} style={[styles.line, compact && styles.lineCompact, roomy && styles.lineRoomy, i < lines.length - 1 && styles.rowLine]}>
          {line.map((r) => (
            <View key={r.label} style={[styles.cell, line.length > 1 && styles.cellHalf, compact && styles.cellCompact, roomy && styles.cellRoomy]}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, styles.flex1]}>{r.label}</Text>
                {!!r.onEdit && (
                  <Pressable onPress={r.onEdit} hitSlop={roomy ? 6 : 10} accessibilityRole="button" accessibilityLabel={`Change ${r.label}`}>
                    <Text style={[styles.edit, roomy && styles.editPill]}>{r.editLabel ?? (roomy ? 'වෙනස් කරන්න' : 'වෙනස් කරන්න ›')}</Text>
                  </Pressable>
                )}
              </View>
              {r.items ? (
                r.items.map((it, k) => (
                  <View key={`${it.text}-${k}`} style={styles.item}>
                    <View style={styles.itemLine}>
                      <Text style={[styles.value, styles.flex1]} numberOfLines={2}>{it.text}</Text>
                      {!!it.right && <Text style={styles.value}>{it.right}</Text>}
                    </View>
                    {!!it.sub && <Text style={styles.itemSub}>{it.sub}</Text>}
                  </View>
                ))
              ) : (
                <Text style={[styles.value, compact && styles.valueCompact]} numberOfLines={r.lines}>{r.value}</Text>
              )}
            </View>
          ))}
        </View>
      ))}
      {!!children && <View style={styles.extra}>{children}</View>}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { paddingHorizontal: 20, paddingVertical: 16, borderRadius: 26, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#f3f4f6', backgroundColor: getThemeMode() === 'dark' ? Colors.bgCard : '#ffffff', shadowColor: martSwap('#0e2a5c'), shadowOffset: { width: 0, height: 10 }, shadowOpacity: getThemeMode() === 'dark' ? 0.6 : 0.16, shadowRadius: 22, elevation: 6 },
    title: { fontSize: 15, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? '#8db1ff' : martSwap('#0e2a5c'), paddingBottom: 6 },
    line: { flexDirection: 'row', gap: 14, paddingVertical: 14 },
    rowLine: { borderBottomWidth: 1, borderBottomColor: getThemeMode() === 'dark' ? Colors.borderColor : '#eef2f8' },
    lineCompact: { paddingVertical: 11 },
    cellCompact: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    valueCompact: { flexShrink: 1, textAlign: 'right' },
    flex1: { flex: 1 },
    cardRoomy: { paddingHorizontal: 22, paddingVertical: 20 },
    lineRoomy: { paddingVertical: 22 },
    cellRoomy: { gap: 10 },
    editPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, overflow: 'hidden', backgroundColor: getThemeMode() === 'dark' ? Colors.bgCardHover : martSwap('#dde9fc') },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    edit: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: martSwap('#1c69d4') },
    item: { gap: 3 },
    itemLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    itemSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    extra: { gap: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#eef2f8' },
    cell: { flex: 1, gap: 3 },
    cellHalf: { flexBasis: 0 },
    label: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    value: { fontSize: 14.5, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  })
);
