import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, navy, softCard, themedStyles } from '@ongarage/shared';
import { money } from '../../utils/format';
import type { Review } from '../../types';

// The pieces of a finishing SOS job, as drawn in docs/garage-home-variations/sos-full (groups 7 to 9).

/** The one amount this step is about. */
export const SosAmount: React.FC<{ amount: number; label?: string; text?: string }> = ({ amount, label, text }) => (
  <View style={[styles.card, styles.center]}>
    {!!label && <Text style={styles.small}>{label}</Text>}
    <Text style={styles.amount}>{money(amount)}</Text>
    {!!text && <Text style={styles.amountText}>{text}</Text>}
  </View>
);

/** The bill, line by line; a line without a price says why in words. */
export const SosBillCard: React.FC<{ title: string; lines: { label: string; value: number | string }[]; total?: number; note?: string }> = ({ title, lines, total, note }) => (
  <View style={styles.card}>
    <View style={styles.inner}>
      <Text style={styles.strong}>{title}</Text>
      {lines.map((l) => (
        <View key={l.label} style={styles.line}>
          <Text style={styles.lineLabel}>{l.label}</Text>
          <Text style={styles.lineValue}>{typeof l.value === 'number' ? money(l.value) : l.value}</Text>
        </View>
      ))}
      {total !== undefined && (
        <View style={[styles.line, styles.totalLine]}>
          <Text style={[styles.lineLabel, styles.bold]}>පාරිභෝගිකයා ගෙවන මුළු මුදල</Text>
          <Text style={styles.total}>{money(total)}</Text>
        </View>
      )}
      {!!note && <Text style={[styles.small, { color: Colors.successText }]}>{note}</Text>}
    </View>
  </View>
);

/** The customer has not rated yet. */
export const SosRatingWait: React.FC = () => (
  <View style={[styles.card, styles.wait]}>
    <Text style={styles.waitIcon}>⭐</Text>
    <View style={styles.flex1}>
      <Text style={styles.strong}>පාරිභෝගිකයා ශ්‍රේණිගත කරමින්</Text>
      <Text style={styles.small}>ඔබගේ ශ්‍රේණිගත කිරීම මෙහි පෙන්වේ.</Text>
    </View>
  </View>
);

export const SosRating: React.FC<{ review: Review }> = ({ review: r }) => (
  <View style={styles.card}>
    <View style={[styles.inner, styles.center]}>
      <Text style={[styles.strong, styles.middle]}>{`${r.customer} ගේ ශ්‍රේණිගත කිරීම`}</Text>
      <Text style={styles.stars} accessibilityLabel={`${r.rating} of 5 stars`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</Text>
      {!!r.tags?.length && (
        <View style={styles.tags}>
          {r.tags.map((t) => (
            <View key={t} style={[styles.tag, { backgroundColor: navy() }]}>
              <Text style={styles.tagText}>{t}</Text>
            </View>
          ))}
        </View>
      )}
      {!!r.text && <Text style={[styles.small, styles.middle]}>“{r.text}”</Text>}
    </View>
  </View>
);

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex1: { flex: 1, minWidth: 0 },
      card: { ...softCard(), borderRadius: 22, padding: 16 },
      // themedStyles widens the gap of a card itself, so the spacing sits on an inner block.
      inner: { gap: 12 },
      center: { alignItems: 'center' },
      middle: { textAlign: 'center' },
      strong: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      small: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      amount: { fontSize: 40, lineHeight: 56, fontFamily: FONTS.titleBold, color: Colors.textMain },
      amountText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, textAlign: 'center' },
      line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
      lineLabel: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
      lineValue: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      totalLine: { borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? '#374151' : '#e5e7eb', paddingTop: 12 },
      bold: { fontFamily: FONTS.bodyBold },
      total: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.successText },
      wait: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
      waitIcon: { fontSize: 17, lineHeight: 24 },
      stars: { fontSize: 32, lineHeight: 45, color: '#d97706', letterSpacing: 4 },
      tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
      tag: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center' },
      tagText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    }),
  { exactType: true }
);
