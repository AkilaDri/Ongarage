import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, countdown, directionsUrl, FONTS, formatDate, getThemeMode, martShop, money, PurchaseCode, themedStyles } from '@ongarage/shared';
import { ago } from '../../utils/format';
import { useMart, type MartPurchase, type PurchaseStage } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { DetailFrame, SubjectCard, TimeChip, useDetailFade } from '../DetailFrame';
import { FlowButton } from '../FlowButton';
import { TxnTag } from '../TxnTag';
import { ChatBubbleButton } from './OrderPickupCard';
import { requestStyles } from './SingleRequestCard';

const PICKUP: { id: PurchaseStage; label: string }[] = [
  { id: 'reserved', label: 'වෙළඳසැල සූදානම් කරයි' },
  { id: 'ready', label: 'කවුන්ටරයේ සූදානම්' },
  { id: 'bought', label: 'මිලදී ගත්තා' },
];
const DELIVERY: { id: PurchaseStage; label: string }[] = [
  { id: 'reserved', label: 'වෙළඳසැල සූදානම් කරයි' },
  { id: 'dispatched', label: 'මගදී' },
  { id: 'arrived', label: 'දොරකඩ' },
  { id: 'bought', label: 'මිලදී ගත්තා' },
];

/**
 * Everything about one of the owner's part orders, laid out as the job's details: what was ordered and for which vehicle, where it stands (the real hold time, the steps),
 * the code to show at the counter, the shop's contact, then what protects a bought part (warranty, the return day) and what ended one. The next action sits in the footer.
 */
export const OrderDetailView: React.FC<{
  order: MartPurchase | null;
  now: number;
  onClose: () => void;
  onInspect: (p: MartPurchase) => void;
  onChat: (p: MartPurchase) => void;
  onCancel: (p: MartPurchase) => void;
  onReturn: (p: MartPurchase) => void;
  onFit: (p: MartPurchase) => void;
}> = ({ order, now, onClose, onInspect, onChat, onCancel, onReturn, onFit }) => {
  const { rate } = useMart();
  const { coords } = useUserLocation();
  // The last order shown stays while the view fades out.
  const [last, setLast] = useState<MartPurchase | null>(null);
  if (order && order !== last) setLast(order);
  const p = order ?? last;
  const { mounted, fade } = useDetailFade(order ? order.purchase.id : null);
  if (!mounted || !p) return null;

  const o = p.offer;
  const shop = martShop(o.shop.id);
  const delivery = p.purchase.fulfilment === 'delivery';
  const steps = delivery ? DELIVERY : PICKUP;
  const step = Math.max(0, steps.findIndex((x) => x.id === p.stage));
  const active = p.stage === 'reserved' || p.stage === 'ready' || p.stage === 'dispatched' || p.stage === 'arrived';
  const bought = p.stage === 'bought';
  const failed = p.stage === 'rejected' || p.stage === 'released' || p.stage === 'returned';
  const holdLeft = p.purchase.reservedUntil - now;
  const canReturn = bought && (p.purchase.returnBy ?? 0) > now;
  const vehicle = p.brief.vehicle;
  const checkable = p.stage === 'ready' || p.stage === 'arrived';
  const showCode = !delivery && (p.stage === 'reserved' || p.stage === 'ready');

  const footer = checkable ? (
    <FlowButton label="කොටස පරීක්ෂා කරන්න" detail={p.stage === 'ready' ? 'කවුන්ටරයේ සූදානම්' : undefined} icon="🔍" variant="success" onPress={() => onInspect(p)} />
  ) : bought ? (
    <FlowButton label="සවි කිරීමට ගරාජයක් සොයන්න" icon="🔩" variant="primary" onPress={() => onFit(p)} />
  ) : undefined;

  return (
    <DetailFrame fade={fade} title="ඇණවුම් විස්තර" onClose={onClose} footer={footer}>
      <SubjectCard
        photo={
          <View style={requestStyles.avatar}>
            <Text style={requestStyles.avatarText}>{o.shop.name.charAt(0)}</Text>
          </View>
        }
        name={`${p.brief.name} ×${o.qty}`}
        meta={`${o.shop.name} · ${ago(now - p.createdAt)} ඇණවුම් කළා`}
        trailing={<ChatBubbleButton onPress={() => onChat(p)} label={`Chat with ${o.shop.name}`} />}
        text={`${o.partType}${o.brand ? ` · ${o.brand}` : ''} · ${o.total ? money(o.total + (bought ? p.delivery?.fee ?? 0 : 0)) : 'මිල කවුන්ටරයේදී'}`}
        vehicle={{ plate: vehicle.plate, name: vehicle.name }}
        tag={<TxnTag kind="ORD" source={p.purchase.id} />}
      />

      {/* Where it stands: the real hold time first, as the deadline of what the owner must do. */}
      {showCode && <TimeChip label="Hold time" urgent={holdLeft <= 0} text={holdLeft > 0 ? `🔒 ${countdown(holdLeft)} ඉතිරියි — කවුන්ටරයේ තබා ගනී` : '⌛ තබා ගන්නා කාලය ඉකුත් විය — වෙළඳසැල හා සම්බන්ධ වන්න'} />}
      {p.stage === 'arrived' && <TimeChip label="Rider arrived" text="🚪 රියදුරු දොරකඩ — පරීක්ෂා කර ගෙවන්න" />}
      {bought && (
        <View style={[styles.badge, styles.badgeDone]}>
          <Text style={[styles.badgeText, { color: Colors.successText }]}>✓ මිලදී ගත්තා</Text>
        </View>
      )}
      {failed && (
        <View style={[styles.badge, styles.badgeEnded]}>
          <Text style={[styles.badgeText, { color: Colors.errorText }]}>{p.stage === 'rejected' ? '✕ ප්‍රතික්ෂේප' : p.stage === 'released' ? '✕ අවලංගු' : '↩ ආපසු දුන්නා'}</Text>
        </View>
      )}

      {!failed && (
        <View accessibilityLabel={`Order progress ${step + 1} of ${steps.length}`}>
          <View style={styles.bars}>
            {steps.map((s, i) => (
              <View key={s.id} style={[styles.bar, i < step && styles.barDone, i === step && (bought ? styles.barDone : styles.barNow)]} />
            ))}
          </View>
          <Text style={requestStyles.muted}>
            පියවර {step + 1}/{steps.length} · <Text style={styles.stepNow}>{steps[step].label}</Text>
          </Text>
        </View>
      )}

      {showCode && (
        <View style={styles.card}>
          <PurchaseCode code={p.purchase.code} size={170} />
          {p.stage === 'reserved' && <Text style={requestStyles.muted}>⏳ වෙළඳසැල කොටස ඇසුරුම් කරමින් — සූදානම් වූ විට දැනුම් දෙයි.</Text>}
        </View>
      )}

      {p.stage === 'dispatched' && p.delivery && (
        <View style={styles.card}>
          <Text style={requestStyles.facts}>
            🛵 {p.delivery.rider.name} · {p.delivery.courier ?? 'වෙළඳසැලේ රියදුරු'} · මිනි. {Math.max(0, Math.round((p.delivery.etaAt - now) / 60000))}කින්
          </Text>
          <Pressable style={requestStyles.action} onPress={() => Linking.openURL(`tel:${p.delivery!.rider.phone}`)} accessibilityRole="button" accessibilityLabel="Call the rider">
            <Text style={requestStyles.actionText}>📞 රියදුරු අමතන්න</Text>
          </Pressable>
        </View>
      )}

      {!failed && (
        <View style={styles.actions}>
          <Pressable style={requestStyles.action} onPress={() => Linking.openURL(`tel:${o.shop.phone.replace(/\s/g, '')}`)} accessibilityRole="button" accessibilityLabel="Call shop">
            <Text style={requestStyles.actionText}>📞 අමතන්න</Text>
          </Pressable>
          {!!shop && !delivery && (
            <Pressable style={requestStyles.action} onPress={() => Linking.openURL(directionsUrl(shop.coords, coords))} accessibilityRole="button" accessibilityLabel="Directions to shop">
              <Text style={requestStyles.actionText}>🧭 මාර්ගය</Text>
            </Pressable>
          )}
          <Pressable style={requestStyles.action} onPress={() => onChat(p)} accessibilityRole="button" accessibilityLabel="Message shop">
            <Text style={requestStyles.actionText}>💬 පණිවිඩය</Text>
          </Pressable>
        </View>
      )}

      {!!p.purchase.jobRef && <Text style={styles.ref}>🤝 {p.purchase.jobRef.garage.name} නිර්දේශ කළා — ඔබ මිලදී ගත් විට ගරාජයට දැනුම් දෙයි</Text>}

      {bought && (
        <>
          <Text style={styles.heading}>වගකීම සහ ආපසු දීම</Text>
          <View style={styles.card}>
            <Text style={requestStyles.facts}>🛡️ {p.warrantyUntil ? `වගකීම ${formatDate(p.warrantyUntil)} දක්වා` : 'වගකීමක් නැත'}</Text>
            <Text style={requestStyles.muted}>
              බිල්පත {p.purchase.invoiceNo} · මිලදී ගත්තේ {formatDate(p.purchase.boughtAt!)}
            </Text>
            <Text style={requestStyles.muted}>{canReturn ? `↩️ ආපසු දීමට ${formatDate(p.purchase.returnBy!)} දක්වා` : 'ආපසු දීමේ කාලය අවසන්'}</Text>
            <View style={styles.line} />
            {p.rating ? (
              <Text style={styles.stars}>
                ඔබගේ ශ්‍රේණිය: {'★'.repeat(p.rating.stars)}
                {'☆'.repeat(5 - p.rating.stars)}
              </Text>
            ) : (
              <View style={styles.rateRow}>
                <Text style={requestStyles.muted}>වෙළඳසැලට ශ්‍රේණි දෙන්න:</Text>
                <View style={styles.starRow}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Pressable key={n} style={styles.starTap} onPress={() => rate(p.purchase.id, n)} accessibilityRole="button" accessibilityLabel={`Rate ${n} stars`}>
                      <Text style={styles.star}>☆</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>
        </>
      )}

      {p.stage === 'rejected' && <Text style={styles.fail}>↩️ ප්‍රතික්ෂේප කළා — {p.purchase.rejectedReason}. ඔබ ගෙවූයේ නැත.</Text>}
      {p.stage === 'released' && <Text style={styles.fail}>🔓 වෙන් කිරීම අවසන් විය. ඔබ ගෙවූයේ නැත.</Text>}
      {p.stage === 'returned' && <Text style={styles.fail}>↩️ ආපසු දුන්නා — {p.returnReason}. වෙළඳසැල පරීක්ෂා කර මුදල ආපසු දෙයි.</Text>}

      {active && !delivery && (
        <Pressable style={styles.quiet} onPress={() => onCancel(p)} accessibilityRole="button" accessibilityLabel="Cancel reservation">
          <Text style={styles.quietText}>වෙන් කිරීම අවලංගු කරන්න</Text>
        </Pressable>
      )}
      {canReturn && (
        <Pressable style={styles.quiet} onPress={() => onReturn(p)} accessibilityRole="button" accessibilityLabel="Return the part">
          <Text style={styles.quietText}>කොටස ආපසු දෙන්න</Text>
        </Pressable>
      )}
    </DetailFrame>
  );
};

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  return StyleSheet.create({
    badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14 },
    badgeDone: { backgroundColor: 'rgba(16, 185, 129, 0.16)' },
    badgeEnded: { backgroundColor: 'rgba(239, 68, 68, 0.12)' },
    badgeText: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyBold },
    bars: { flexDirection: 'row', gap: 4, marginBottom: 6 },
    bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: dark ? Colors.borderColor : '#dfe3ea' },
    barDone: { backgroundColor: '#059669' },
    barNow: { backgroundColor: '#d97706' },
    stepNow: { fontFamily: FONTS.bodyBold, color: '#b45309' },
    card: { alignItems: 'stretch', gap: 10, padding: 14, borderRadius: 26, borderWidth: 1, borderColor: dark ? Colors.borderColor : '#f3f4f6', backgroundColor: Colors.bgCard, shadowColor: '#1e3a8a', shadowOffset: { width: 0, height: 10 }, shadowOpacity: dark ? 0.6 : 0.16, shadowRadius: 22, elevation: 6 },
    actions: { flexDirection: 'row', gap: 8 },
    heading: { fontSize: 16, fontFamily: FONTS.bodyBold, color: Colors.textMain, marginTop: 12, marginBottom: 2 },
    line: { height: 1, backgroundColor: Colors.borderColor },
    ref: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    starRow: { flexDirection: 'row' },
    starTap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    star: { fontSize: 24, color: Colors.warning },
    stars: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.warning },
    fail: { fontSize: 13.5, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    quiet: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
    quietText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
  });
});
