import React, { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Colors, countdown, directionsUrl, FONTS, formatDate, formatDateYear, LkPlate, martShop, money, PurchaseCode, themedStyles, MART_DELIVERY_STEPS, MART_PICKUP_STEPS } from '@ongarage/shared';
import { ACTIVE_STAGES, useMart, type MartPurchase } from '../../../context/MartContext';
import { useGarage } from '../../../context/GarageContext';
import { useUserLocation } from '../../../context/LocationContext';
import { TxnTag } from '../../TxnTag';
import { ago } from '../../../utils/format';
import { pageBg } from '../../../utils/material';
import { MART_FOREST } from '../martPalette';
import { awaitsOwner, preparingText, TransferStep } from './TransferStep';

/**
 * One part order in full, laid out as the owner app's order details: who and what, where it stands (hold time, steps), the code for the counter,
 * the shop's contact, the bill and cover once bought, and what ended it. Full screen; the next action sits in the footer.
 */
export const OrderDetailView: React.FC<{
  order: MartPurchase | null;
  now: number;
  onClose: () => void;
  onInspect: (p: MartPurchase) => void;
  onChat: (p: MartPurchase) => void;
  onCancel: (p: MartPurchase) => void;
  onReturn: (p: MartPurchase) => void;
}> = ({ order, now, onClose, onInspect, onChat, onCancel, onReturn }) => {
  const { rate } = useMart();
  const { coords } = useUserLocation();
  const { bookings } = useGarage();
  const [last, setLast] = useState<MartPurchase | null>(null);
  if (order && order !== last) setLast(order);
  const p = order ?? last;
  if (!order || !p) return null;

  const o = p.offer;
  const shop = martShop(o.shop.id);
  const delivery = p.purchase.fulfilment === 'delivery';
  const steps = delivery ? MART_DELIVERY_STEPS : MART_PICKUP_STEPS;
  const step = Math.max(0, steps.findIndex((x) => x.id === p.stage));
  const active = ACTIVE_STAGES.includes(p.stage);
  const bought = p.stage === 'bought';
  const failed = p.stage === 'rejected' || p.stage === 'released' || p.stage === 'returned';
  const holdLeft = p.purchase.reservedUntil - now;
  const canReturn = bought && (p.purchase.returnBy ?? 0) > now;
  const checkable = p.stage === 'ready' || p.stage === 'arrived';
  const showCode = !delivery && (p.stage === 'reserved' || p.stage === 'ready');
  const fee = p.delivery?.fee ?? 0;
  const total = o.total ? money(o.total + (bought ? fee : 0)) : 'මිල කවුන්ටරයේදී';

  const row = (label: string, value: string, strong?: boolean) => (
    <View style={styles.rowBetween}>
      <Text style={[styles.sub, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.sub, styles.value, strong && styles.strong]}>{value}</Text>
    </View>
  );

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable style={styles.iconBtn} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close order details">
            <Text style={styles.close}>✕</Text>
          </Pressable>
          <Text style={styles.headerTitle}>ඇණවුම් විස්තර</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={styles.head}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{o.shop.name.charAt(0)}</Text>
              </View>
              <View style={styles.flex1}>
                <Text style={styles.name} numberOfLines={2}>{o.shop.name}</Text>
                <Text style={styles.meta}>{bought ? `${formatDate(p.purchase.boughtAt!)} මිලදී ගත්තා` : `${ago(now - p.createdAt)} ඇණවුම් කළා`}</Text>
              </View>
              <Pressable style={styles.iconBtn} onPress={() => onChat(p)} accessibilityRole="button" accessibilityLabel={`Chat with ${o.shop.name}`}>
                <Text style={styles.close}>💬</Text>
              </Pressable>
            </View>
            <View style={styles.softBox}>
              <Text style={styles.title}>{`${p.brief.name} ×${o.qty}`}</Text>
              <Text style={styles.sub}>{`${o.partType}${o.brand ? ` · ${o.brand}` : ''}`}</Text>
              <View style={styles.vehicleRow}>
                <LkPlate plate={p.brief.vehicle.plate} small />
                <Text style={styles.vehicleName}>{p.brief.vehicle.name}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.sub}>{bought ? 'මුළු මුදල' : 'මිල'}</Text>
                <Text style={styles.price}>{total}</Text>
              </View>
            </View>
            <TxnTag kind="ORD" source={p.purchase.id} />
          </View>

          {showCode && (
            <View style={[styles.chip, holdLeft <= 0 && styles.chipRed]} accessibilityLabel="Hold time">
              <Text style={[styles.chipText, holdLeft <= 0 && styles.chipTextRed]}>{holdLeft > 0 ? `🔒 ${countdown(holdLeft)} ඉතිරියි — කවුන්ටරයේ තබා ගනී` : '⌛ තබා ගන්නා කාලය ඉකුත් විය — වෙළඳසැල හා සම්බන්ධ වන්න'}</Text>
            </View>
          )}
          {p.stage === 'arrived' && (
            <View style={styles.chip} accessibilityLabel="Rider arrived">
              <Text style={styles.chipText}>🚪 රියදුරු දොරකඩ — කොටස පරීක්ෂා කර ගෙවන්න{fee ? ` (බෙදාහැරීම ${money(fee)})` : ''}</Text>
            </View>
          )}
          {failed && (
            <View style={[styles.chip, styles.chipRed]}>
              <Text style={[styles.chipText, styles.chipTextRed]}>{p.stage === 'rejected' ? '✕ ප්‍රතික්ෂේප' : p.stage === 'released' ? '✕ අවලංගු' : '↩ ආපසු දුන්නා'}</Text>
            </View>
          )}

          {active && (
            <View accessibilityLabel={`Order progress ${step + 1} of ${steps.length}`}>
              <View style={styles.bars}>
                {steps.map((s, i) => (
                  <View key={s.id} style={[styles.bar, i < step && styles.barDone, i === step && styles.barNow]} />
                ))}
              </View>
              <Text style={styles.sub}>
                පියවර {step + 1}/{steps.length} · <Text style={styles.stepNow}>{steps[step].label}</Text>
              </Text>
            </View>
          )}

          {p.stage === 'reserved' && delivery && <Text style={styles.sub}>{preparingText(p)}</Text>}
          {awaitsOwner(p) && <TransferStep purchase={p} />}

          {showCode && (
            <View style={[styles.card, styles.center]}>
              <PurchaseCode code={p.purchase.code} size={170} />
              {p.stage === 'reserved' && <Text style={styles.sub}>⏳ වෙළඳසැල කොටස ඇසුරුම් කරමින් — සූදානම් වූ විට දැනුම් දෙයි.</Text>}
            </View>
          )}

          {p.stage === 'dispatched' && p.delivery && (
            <View style={styles.card}>
              <Text style={styles.facts}>🛵 {p.delivery.rider.name} · {p.delivery.courier ?? 'වෙළඳසැලේ රියදුරු'} · මිනි. {Math.max(0, Math.round((p.delivery.etaAt - now) / 60000))}කින්</Text>
              {!!p.delivery.rider.phone && (
                <Pressable style={styles.action} onPress={() => Linking.openURL(`tel:${p.delivery!.rider.phone}`)} accessibilityRole="button" accessibilityLabel="Call the rider">
                  <Text style={styles.actionText}>📞 රියදුරු අමතන්න</Text>
                </Pressable>
              )}
            </View>
          )}

          {active && (
            <View style={styles.actions}>
              <Pressable style={styles.action} onPress={() => Linking.openURL(`tel:${o.shop.phone.replace(/\s/g, '')}`)} accessibilityRole="button" accessibilityLabel="Call shop">
                <Text style={styles.actionText}>📞 අමතන්න</Text>
              </Pressable>
              {!!shop && !delivery && (
                <Pressable style={styles.action} onPress={() => Linking.openURL(directionsUrl(shop.coords, coords))} accessibilityRole="button" accessibilityLabel="Directions to shop">
                  <Text style={styles.actionText}>🧭 මාර්ගය</Text>
                </Pressable>
              )}
              <Pressable style={styles.action} onPress={() => onChat(p)} accessibilityRole="button" accessibilityLabel="Message shop">
                <Text style={styles.actionText}>💬 පණිවිඩය</Text>
              </Pressable>
            </View>
          )}

          {!!p.purchase.jobRef && <Text style={styles.ref}>🤝 ජොබ් එකට කොටස — {bookings.find((b) => b.id === p.purchase.jobRef!.bookingId)?.title ?? p.purchase.jobRef.garage.name}</Text>}

          {bought && (
            <>
              <Text style={styles.section}>බිල සහ ගෙවීම</Text>
              <View style={styles.card}>
                {!!o.total && row(`${p.brief.name} ×${o.qty}`, money(o.total))}
                {fee > 0 && row('🛵 බෙදාහැරීම', money(fee))}
                {!!o.total && <View style={styles.line} />}
                {row('මුළු මුදල', total, true)}
              </View>
              <Text style={styles.section}>වගකීම සහ ආපසු දීම</Text>
              <View style={styles.card}>
                {row('🛡️ වගකීම', p.warrantyUntil ? `${formatDateYear(p.warrantyUntil)} දක්වා` : 'නැත')}
                <View style={styles.line} />
                {row('↩️ ආපසු දීම', canReturn ? `${formatDate(p.purchase.returnBy!)} දක්වා` : 'කාලය අවසන්')}
                {!!p.purchase.invoiceNo && <View style={styles.line} />}
                {!!p.purchase.invoiceNo && row('🧾 බිල්පත', String(p.purchase.invoiceNo))}
              </View>
              <Text style={styles.section}>වෙළඳසැලට ශ්‍රේණිගත කිරීම</Text>
              <View style={styles.card}>
                {p.rating ? (
                  <Text style={styles.stars}>{'★'.repeat(p.rating.stars)}{'☆'.repeat(5 - p.rating.stars)}</Text>
                ) : (
                  <View style={styles.starRow}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Pressable key={n} style={styles.starBtn} onPress={() => rate(p.purchase.id, n)} accessibilityRole="button" accessibilityLabel={`Rate ${n} stars`}>
                        <Text style={styles.star}>☆</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            </>
          )}

          {p.stage === 'rejected' && <Text style={styles.fail}>↩️ ප්‍රතික්ෂේප කළා — {p.purchase.rejectedReason}. ඔබ ගෙවූයේ නැත.</Text>}
          {p.stage === 'released' && <Text style={styles.fail}>🔓 වෙන් කිරීම අවසන් විය. ඔබ ගෙවූයේ නැත.</Text>}
          {p.stage === 'returned' && <Text style={styles.fail}>↩️ ආපසු දුන්නා — {p.returnReason}. වෙළඳසැල පරීක්ෂා කර මුදල ආපසු දෙයි.</Text>}

          {active && (!delivery || (p.stage === 'reserved' && !p.delivery?.paidAt)) && (
            <Pressable style={styles.quiet} onPress={() => onCancel(p)} accessibilityRole="button" accessibilityLabel="Cancel reservation">
              <Text style={styles.quietText}>වෙන් කිරීම අවලංගු කරන්න</Text>
            </Pressable>
          )}
          {canReturn && (
            <Pressable style={styles.quiet} onPress={() => onReturn(p)} accessibilityRole="button" accessibilityLabel="Return the part">
              <Text style={styles.quietText}>කොටස ආපසු දෙන්න</Text>
            </Pressable>
          )}
        </ScrollView>
        {checkable && (
          <View style={styles.footer}>
            <ActionButton label="කොටස පරීක්ෂා කරන්න" icon="🔍" variant="success" onPress={() => onInspect(p)} />
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    root: { flex: 1, backgroundColor: pageBg() },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, minHeight: 56, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
    iconBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    close: { fontSize: 20, color: Colors.textMain },
    headerTitle: { flex: 1, fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
    body: { paddingHorizontal: 8, paddingTop: 16, gap: 12, paddingBottom: 32 },
    card: { gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 26, borderWidth: 1, borderColor: '#f3f4f6', backgroundColor: '#ffffff', shadowColor: MART_FOREST, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.16, shadowRadius: 22, elevation: 6 },
    center: { alignItems: 'center' },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_FOREST },
    avatarText: { fontSize: 17, fontFamily: FONTS.titleBold, color: '#ffffff' },
    name: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    meta: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    softBox: { gap: 8, padding: 12, borderRadius: 22, backgroundColor: '#f1f1f2' },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    vehicleName: { fontSize: 13.5, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    price: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    value: { color: Colors.textMain, flexShrink: 1, textAlign: 'right' },
    strong: { fontFamily: FONTS.bodyBold, color: Colors.textMain },
    line: { height: 1, backgroundColor: Colors.subtleBorder },
    facts: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    section: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 6 },
    chip: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    chipRed: { backgroundColor: 'rgba(239, 68, 68, 0.14)' },
    chipText: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    chipTextRed: { color: '#b91c1c' },
    bars: { flexDirection: 'row', gap: 4, marginBottom: 6 },
    bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#dfe3ea' },
    barDone: { backgroundColor: '#059669' },
    barNow: { backgroundColor: '#d97706' },
    stepNow: { fontFamily: FONTS.bodyBold, color: '#b45309' },
    actions: { flexDirection: 'row', gap: 8 },
    action: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 22, backgroundColor: Colors.subtleFill },
    actionText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    ref: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    fail: { fontSize: 13.5, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    stars: { fontSize: 20, lineHeight: 28, color: Colors.warning },
    starRow: { flexDirection: 'row', gap: 4 },
    starBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    star: { fontSize: 26, color: Colors.warning },
    quiet: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
    quietText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    footer: { padding: 12, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  }),
);
