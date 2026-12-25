import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, softCard, themedStyles } from '@ongarage/shared';
import { BreakdownArt } from '../BreakdownArt';
import type { Dispatch } from '../../types';

/** A job whose estimate is with the customer: the garage waits for the answer. */
export const SosEstimateSentCard: React.FC<{ jobs: Dispatch[]; onOpen: (id: string) => void }> = ({ jobs, onOpen }) => {
  const waiting = jobs.filter((d) => d.stage === 'awaitingCustomer');
  if (!waiting.length) return null;
  return (
    <View style={styles.wrap}>
      {waiting.map((d) => (
        <Pressable
          key={d.id}
          accessibilityRole="button"
          accessibilityLabel={`Open estimate sent to ${d.request.customer.name}`}
          onPress={() => onOpen(d.id)}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        >
          <BreakdownArt id={d.request.breakdownId} size={44} />
          <View style={styles.text}>
            <Text style={styles.title} numberOfLines={1}>ඇස්තමේන්තුව යවා ඇත</Text>
            <Text style={styles.sub} numberOfLines={1}>
              {breakdownInfo(d.request.breakdownId).label} · පිළිතුර බලාපොරොත්තුවෙන්
            </Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>ඉදිරියට ›</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 12 },
    card: { ...softCard(), flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 16, borderRadius: 22 },
    pressed: { opacity: 0.85 },
    text: { flex: 1, gap: 2 },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    pill: { minHeight: 36, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 18, backgroundColor: Colors.success },
    pillText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#fff' },
  }),
  { exactType: true }
);
