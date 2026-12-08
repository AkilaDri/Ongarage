import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS } from '@ongarage/shared';
import { ACTIVE_STAGES, useMart } from '../../context/MartContext';
import { orderKeyOf } from '../mart/OrderPickupCard';
import { orderStatus } from '../mart/orderStatus';

/** A part on its way, in Home's notice place (between the actions and the search): the order that needs the owner first, else the newest. */
export const OrderStrip: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  const { purchases } = useMart();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const active = purchases.filter((p) => ACTIVE_STAGES.includes(p.stage)).map((p) => ({ p, ...orderStatus(p, now) }));
  if (!active.length) return null;
  const first = active.find((a) => a.yours) ?? active[0];
  const more = new Set(active.map((a) => orderKeyOf(a.p))).size - 1;
  return (
    <Pressable style={[styles.card, first.yours && styles.yours]} onPress={onPress} accessibilityRole="button" accessibilityLabel="Your part order">
      <View style={styles.flex1}>
        <Text style={styles.title} numberOfLines={1}>{first.p.brief.name} · {first.p.offer.shop.name}</Text>
        <Text style={[styles.text, first.yours && styles.yoursText]} numberOfLines={2} accessibilityLiveRegion="polite">{first.text}</Text>
        {more > 0 && <Text style={styles.text}>තවත් ඇණවුම් {more}ක්</Text>}
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
};

// Plain styles, as the rest of Home's top.
const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0, gap: 2 },
  card: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: '#bfdbfe', backgroundColor: '#eff6ff' },
  yours: { borderColor: '#fbbf24', backgroundColor: '#fffbeb' },
  title: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: '#111827' },
  text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#4b5563' },
  yoursText: { fontFamily: FONTS.bodySemiBold, color: '#b45309' },
  chevron: { fontSize: 24, color: '#1e3a8a' },
});
