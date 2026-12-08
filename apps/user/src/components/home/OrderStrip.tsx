import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS } from '@ongarage/shared';
import { ACTIVE_STAGES, useMart } from '../../context/MartContext';
import { orderKeyOf } from '../mart/OrderPickupCard';
import { orderNotice, orderStatus } from '../mart/orderStatus';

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
  const { p } = first;
  const more = new Set(active.map((a) => orderKeyOf(a.p))).size - 1;
  const due = active.filter((a) => orderKeyOf(a.p) === orderKeyOf(p)).reduce((t, a) => t + a.p.offer.total + (a.p.delivery?.fee ?? 0), 0);
  const n = orderNotice(p, due, now);
  const yours = !!n.action;
  return (
    <Pressable style={[styles.card, yours && styles.yours]} onPress={onPress} accessibilityRole="button" accessibilityLabel="Your part order">
      <View style={styles.row}>
        <View style={[styles.disc, yours && styles.discYours]}>
          <Text style={styles.icon}>{n.icon}</Text>
        </View>
        <View style={styles.flex1}>
          <Text style={styles.title} numberOfLines={2} accessibilityLiveRegion="polite">{n.title}</Text>
          <Text style={styles.text} numberOfLines={2}>{p.brief.name} ×{p.offer.qty} · {p.offer.shop.name}</Text>
        </View>
        {yours ? (
          <View style={styles.action}>
            <Text style={styles.actionText}>{n.action} ›</Text>
          </View>
        ) : (
          <Text style={styles.chevron}>›</Text>
        )}
      </View>
      <View style={styles.bars} accessibilityLabel={`Order progress ${n.step + 1} of ${n.steps}`}>
        {Array.from({ length: n.steps }, (_, i) => (
          <View key={i} style={[styles.bar, i < n.step && styles.barDone, i === n.step && (yours ? styles.barYours : styles.barNow)]} />
        ))}
      </View>
      {(!!n.hint || more > 0) && (
        <View style={styles.foot}>
          <Text style={[styles.hint, yours && styles.hintYours]} numberOfLines={1}>{n.hint}</Text>
          {more > 0 && <Text style={styles.text}>+{more} ඇණවුම්</Text>}
        </View>
      )}
    </Pressable>
  );
};

// Plain styles, as the rest of Home's top.
const styles = StyleSheet.create({
  card: { marginTop: 14, gap: 10, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: '#bfdbfe', backgroundColor: '#eff6ff' },
  yours: { borderWidth: 1.5, borderColor: '#fbbf24', backgroundColor: '#fffbeb' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  disc: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  discYours: { backgroundColor: '#fef3c7' },
  icon: { fontSize: 19 },
  flex1: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#111827' },
  text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#4b5563' },
  action: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 18, backgroundColor: '#1e3a8a' },
  actionText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  chevron: { fontSize: 24, color: '#1e3a8a' },
  bars: { flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#d7dde8' },
  barDone: { backgroundColor: '#059669' },
  barNow: { backgroundColor: '#1e3a8a' },
  barYours: { backgroundColor: '#d97706' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hint: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#1e3a8a' },
  hintYours: { color: '#b45309' },
});
