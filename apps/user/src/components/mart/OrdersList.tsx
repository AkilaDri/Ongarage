import { elevation1, outline } from '../../utils/material';
import { EmptyPage } from '../EmptyPage';
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { TxnTag } from '../TxnTag';
import { openFittingJob } from '../../utils/fittingBridge';
import { ActionButton, ago, getThemeMode, Colors, countdown, directionsUrl, FONTS, formatDate, martShop, money, PurchaseCode, purchaseGroupProgress, themedStyles, softEdge, softFill, softShadow } from '@ongarage/shared';
import { ACTIVE_STAGES, useMart, type MartPurchase, type PurchaseStage } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { CounterSheet } from './CounterSheet';
import { ThreadSheet, type ThreadTarget } from './ThreadSheet';
import { OrderPickupCard, orderKeyOf } from './OrderPickupCard';
import { OrderRecordCard } from './OrderRecordCard';
import { openMartSegment } from '../../utils/martBridge';
import { Sheet } from '../Sheet';

const PICKUP_STEPS: { id: PurchaseStage; label: string }[] = [
  { id: 'reserved', label: 'වෙන් කළා' },
  { id: 'ready', label: 'කවුන්ටරයේ සූදානම්' },
  { id: 'bought', label: 'මිලදී ගත්තා' },
];
const DELIVERY_STEPS: { id: PurchaseStage; label: string }[] = [
  { id: 'reserved', label: 'වෙන් කළා' },
  { id: 'dispatched', label: 'මගදී' },
  { id: 'arrived', label: 'දොරකඩ' },
  { id: 'bought', label: 'මිලදී ගත්තා' },
];
const RETURN_REASONS = ['වැරදි කොටසක්', 'සවි කළ විට නොගැළපේ', 'දෝෂ සහිතයි', 'තවදුරටත් අවශ්‍ය නැත'];

/** The owner's OnMart orders: reserved parts (with the purchase code to show at the counter), deliveries, and what was bought. */
/** The Orders tabs, named as Activity's: still going, bought, and ended without a part (cancelled, turned down or returned). */
export type OrderTab = 'current' | 'done' | 'ended';
export const orderTabOf = (stage: PurchaseStage): OrderTab => (ACTIVE_STAGES.includes(stage) ? 'current' : stage === 'bought' ? 'done' : 'ended');
/** An order for a part a garage asked the owner to buy, or one of the owner's own. */
export type OrderKind = 'job' | 'own';
export const orderKindOf = (p: MartPurchase): OrderKind => (p.purchase.jobRef ? 'job' : 'own');
/** How many cards of current orders these purchases make (parts reserved together are one). */
export const currentOrderCards = (list: MartPurchase[]) => new Set(list.filter((p) => ACTIVE_STAGES.includes(p.stage)).map(orderKeyOf)).size;

export const OrdersList: React.FC<{ compact?: boolean; /** Only these orders are listed (a tab and chip of the Orders page). */ show?: (p: MartPurchase) => boolean; /** Drawn in place of the list when `show` leaves nothing. */ empty?: React.ReactNode; /** Takes the owner to the part's reopened request (OnMart does it in place; elsewhere OnMart is opened). */ onChooseShop?: (enquiryId: string) => void }> = ({ compact, show, empty, onChooseShop }) => {
  const { purchases, enquiries, cancelReservation, returnPart, rate } = useMart();
  // The reservation the owner is about to cancel, and the bought order being rated.
  const [cancelling, setCancelling] = useState<MartPurchase | null>(null);
  const [ratingId, setRatingId] = useState<string | null>(null);
  const { coords } = useUserLocation();
  const [inspect, setInspect] = useState<MartPurchase | null>(null);
  const [thread, setThread] = useState<ThreadTarget | null>(null);
  const [returning, setReturning] = useState<MartPurchase | null>(null);
  const [now, setNow] = useState(Date.now());
  // The order whose full record is open.
  const [open, setOpen] = useState<string | null>(null);
  // The pickup whose code is shown.
  const [codeKey, setCodeKey] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const listed = show ? purchases.filter(show) : purchases;

  // The Orders page keeps this component (and its open windows) while a tab is empty, as an order moves between tabs.
  if (purchases.length === 0 && !show) {
    return compact ? null : <EmptyPage inline icon="🛍️" title="OnMart ඇණවුම් නැත" text="වෙළඳසැලක පිළිතුරක් “වෙන් කර ගන්න” ඔබන විට ඇණවුම මෙහි පෙන්වයි." />;
  }

  // The full record of one order: where it stands, the code to show at the counter, calls and directions, the warranty, rating and return.
  const detailBody = (p: MartPurchase) => {
    const o = p.offer;
    const del = p.purchase.fulfilment === 'delivery';
    const steps = del ? DELIVERY_STEPS : PICKUP_STEPS;
    const step = steps.findIndex((x) => x.id === p.stage);
    const active = ACTIVE_STAGES.includes(p.stage);
    const left = p.purchase.reservedUntil - now;
    const shop = martShop(o.shop.id);
    const failed = p.stage === 'rejected' || p.stage === 'released' || p.stage === 'returned';
    const canReturn = p.stage === 'bought' && (p.purchase.returnBy ?? 0) > now;
    return (
      <>
        <View style={styles.record}>
          <Text style={styles.sub}>වෙළඳසැල: {o.shop.name}</Text>
          <Text style={styles.sub}>
            {o.partType} · ×{o.qty} · {o.total ? money(o.total) : 'මිල කවුන්ටරයේදී'}
          </Text>
          <Text style={styles.sub}>ඇණවුම් කළේ {ago(now - p.createdAt)} · {del ? (p.delivery?.toGarage ? `${p.delivery.toGarage} වෙත බෙදාහැරීම` : 'බෙදාහැරීම') : 'කවුන්ටරයෙන් ගැනීම'}</Text>
          <TxnTag kind="ORD" source={p.purchase.id} />
        </View>
        {!failed && (
          <View style={styles.steps}>
            {steps.map((x, i) => (
              <View key={x.id} style={styles.step}>
                <View style={[styles.dot, i <= step && styles.dotDone]} />
                <Text style={[styles.stepText, i <= step && { color: Colors.textMain }]}>{x.label}</Text>
              </View>
            ))}
          </View>
        )}
        {!!p.purchase.jobRef && (
          <Text style={styles.ref}>🤝 {p.purchase.jobRef.garage.name} නිර්දේශ කළා — ඔබ මිලදී ගත් විට ගරාජයට දැනුම් දෙයි</Text>
        )}

        {(p.stage === 'reserved' || p.stage === 'ready') && !del && (
          <>
            <Text style={[styles.hold, left <= 0 && { color: Colors.errorText }]}>{left > 0 ? `🔒 ${countdown(left)} ඉතිරියි — කවුන්ටරයේ තබා ගනී` : '⌛ තබා ගන්නා කාලය ඉකුත් විය — වෙළඳසැල හා සම්බන්ධ වන්න'}</Text>
            <PurchaseCode code={p.purchase.code} size={150} />
            <View style={styles.actions}>
              <Pressable style={styles.action} onPress={() => Linking.openURL(`tel:${o.shop.phone.replace(/\s/g, '')}`)} accessibilityLabel="Call shop">
                <Text style={styles.actionText}>📞 අමතන්න</Text>
              </Pressable>
              {!!shop && (
                <Pressable style={styles.action} onPress={() => Linking.openURL(directionsUrl(shop.coords, coords))} accessibilityLabel="Directions to shop">
                  <Text style={styles.actionText}>🧭 මාර්ගය</Text>
                </Pressable>
              )}
              <Pressable style={styles.action} onPress={() => setThread({ enquiryId: p.purchase.enquiryId ?? o.enquiryId, shop: o.shop })} accessibilityLabel="Message shop">
                <Text style={styles.actionText}>💬 පණිවිඩය</Text>
              </Pressable>
            </View>
            {p.stage === 'ready' ? (
              <ActionButton label="කවුන්ටරයේ ඇත — කොටස පරීක්ෂා කරන්න" icon="🔍" variant="success" compact onPress={() => setInspect(p)} />
            ) : (
              <Text style={styles.sub}>⏳ වෙළඳසැල කොටස ඇසුරුම් කරමින් — සූදානම් වූ විට දැනුම් දෙයි.</Text>
            )}
            <Pressable
              onPress={() => {
                // Cancelling is asked first: the shop may give the part to someone else.
                setOpen(null);
                setCancelling(p);
              }}
              hitSlop={6}
              accessibilityLabel="Cancel reservation"
            >
              <Text style={styles.cancel}>වෙන් කිරීම අවලංගු කරන්න</Text>
            </Pressable>
          </>
        )}

        {p.stage === 'dispatched' && p.delivery && (
          <View style={styles.rowBetween}>
            <Text style={[styles.sub, styles.flex1]}>
              🛵 {p.delivery.rider.name} · {p.delivery.courier ?? 'වෙළඳසැලේ රියදුරු'} · මිනි. {Math.max(0, Math.round((p.delivery.etaAt - now) / 60000))}කින්
            </Text>
            <Pressable style={styles.action} onPress={() => Linking.openURL(`tel:${p.delivery!.rider.phone}`)}>
              <Text style={styles.actionText}>📞 රියදුරු</Text>
            </Pressable>
          </View>
        )}
        {p.stage === 'arrived' && (
          <>
            <Text style={styles.hold}>🚪 රියදුරු දොරකඩ — කොටස පරීක්ෂා කර ගෙවන්න{p.delivery?.fee ? ` (බෙදාහැරීම LKR ${p.delivery.fee.toLocaleString()})` : ''}</Text>
            <ActionButton label="කොටස පරීක්ෂා කරන්න" icon="🔍" variant="success" compact onPress={() => setInspect(p)} />
          </>
        )}

        {p.stage === 'bought' && (
          <>
            <View style={styles.warranty}>
              <Text style={styles.warrantyTitle}>🛡️ {p.warrantyUntil ? `වගකීම ${formatDate(p.warrantyUntil)} දක්වා` : 'වගකීමක් නැත'}</Text>
              <Text style={styles.sub}>
                බිල්පත {p.purchase.invoiceNo} · මිලදී ගත්තේ {formatDate(p.purchase.boughtAt!)}
                {canReturn ? ` · ආපසු දීමට ${formatDate(p.purchase.returnBy!)} දක්වා` : ''}
              </Text>
            </View>
            <ActionButton label="සවි කිරීමට ගරාජයක් සොයන්න" icon="🔩" variant="ghost" compact onPress={() => openFittingJob(p.brief.name)} />
            {p.rating ? (
              <Text style={styles.stars}>
                ඔබගේ ශ්‍රේණිය: {'★'.repeat(p.rating.stars)}
                {'☆'.repeat(5 - p.rating.stars)}
              </Text>
            ) : (
              <View style={styles.rateRow}>
                <Text style={styles.sub}>වෙළඳසැලට ශ්‍රේණි දෙන්න:</Text>
                <View style={styles.starRow}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Pressable key={n} onPress={() => rate(p.purchase.id, n)} hitSlop={4} accessibilityLabel={`Rate ${n} stars`}>
                      <Text style={styles.star}>☆</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
            {canReturn && (
              <Pressable onPress={() => setReturning(p)} hitSlop={6} accessibilityLabel="Return the part">
                <Text style={styles.cancel}>කොටස ආපසු දෙන්න</Text>
              </Pressable>
            )}
          </>
        )}

        {p.stage === 'rejected' && <Text style={styles.fail}>↩️ ප්‍රතික්ෂේප කළා — {p.purchase.rejectedReason}. ඔබ ගෙවූයේ නැත.</Text>}
        {p.stage === 'released' && <Text style={styles.fail}>🔓 වෙන් කිරීම අවසන් විය</Text>}
        {p.stage === 'returned' && <Text style={styles.fail}>↩️ ආපසු දුන්නා — {p.returnReason}</Text>}
        {active && p.stage === 'dispatched' && <Text style={styles.sub}>දොරකඩදී කොටස පරීක්ෂා කර ගෙවන්න.</Text>}
      </>
    );
  };

  return (
    <>
      {compact && <Text style={styles.heading}>OnMart කොටස් ඇණවුම්</Text>}
      {/* What is still going: one card for each pickup or delivery, with its next action on it. The rest keep their record cards. */}
      {listed.map((p) => {
        if (!ACTIVE_STAGES.includes(p.stage)) {
          const request = enquiries.find((m) => m.enquiry.id === p.purchase.enquiryId)?.enquiry;
          const openAgain = (p.stage === 'released' || p.stage === 'rejected') && request?.status === 'open' && request.quoteUntil > now;
          return (
            <OrderRecordCard
              key={p.purchase.id}
              order={p}
              now={now}
              onDetails={() => setOpen(p.purchase.id)}
              onChat={() => setThread({ enquiryId: p.purchase.enquiryId ?? p.offer.enquiryId, shop: p.offer.shop })}
              onRate={() => setRatingId(p.purchase.id)}
              onFit={() => openFittingJob(p.brief.name)}
              onChooseShop={openAgain ? () => (onChooseShop ? onChooseShop(p.purchase.enquiryId!) : openMartSegment('mine')) : undefined}
            />
          );
        }
        const key = orderKeyOf(p);
        const parts = listed.filter((x) => ACTIVE_STAGES.includes(x.stage) && orderKeyOf(x) === key);
        if (parts[0] !== p) return null;
        return (
          <OrderPickupCard
            key={key}
            parts={[...parts].reverse()}
            now={now}
            onDetails={setOpen}
            onInspect={setInspect}
            onShowCode={() => setCodeKey(key)}
            onChat={(x) => setThread({ enquiryId: x.purchase.enquiryId ?? x.offer.enquiryId, shop: x.offer.shop })}
          />
        );
      })}
      {!!show && listed.length === 0 && empty}
      <Sheet visible={!!open} title={purchases.find((x) => x.purchase.id === open)?.brief.name ?? ''} subtitle={purchases.find((x) => x.purchase.id === open)?.offer.shop.name} onClose={() => setOpen(null)}>
        {(() => {
          const cur = purchases.find((x) => x.purchase.id === open);
          return cur ? detailBody(cur) : null;
        })()}
      </Sheet>
      {(() => {
        // (The list holds the newest first; the parts read in the order they were reserved, as on the card.)
        const parts = codeKey ? purchases.filter((p) => orderKeyOf(p) === codeKey && (p.stage === 'reserved' || p.stage === 'ready')).reverse() : [];
        return (
          <Sheet visible={parts.length > 0} title={parts[0]?.offer.shop.name ?? ''} subtitle="කවුන්ටරයේදී මේ කේතය පෙන්වන්න" onClose={() => setCodeKey(null)}>
            {parts.length > 0 && (
              <View style={styles.codeBox}>
                <PurchaseCode code={parts[0].purchase.code} size={170} />
                {parts.map((p) => (
                  <Text key={p.purchase.id} style={styles.sub}>
                    {p.brief.name} ×{p.offer.qty}
                  </Text>
                ))}
              </View>
            )}
          </Sheet>
        );
      })()}
      <Sheet
        visible={!!cancelling}
        title="වෙන් කිරීම අවලංගු කරන්නද?"
        subtitle={cancelling ? `${cancelling.offer.shop.name} · ${cancelling.brief.name}` : undefined}
        onClose={() => setCancelling(null)}
        footer={
          <View style={styles.sheetButtons}>
            <ActionButton
              label="ඔව්, අවලංගු කරන්න"
              icon="✕"
              variant="sos"
              onPress={() => {
                if (cancelling) cancelReservation(cancelling.purchase.id);
                setCancelling(null);
              }}
            />
            <ActionButton label="තබා ගන්න" variant="ghost" onPress={() => setCancelling(null)} />
          </View>
        }
      >
        <Text style={styles.ask}>
          වෙළඳසැල මේ කොටස වෙනත් කෙනෙකුට දිය හැක. ඔබ කිසිවක් ගෙවා නැත. ඉල්ලීමේ කාලය ඉතිරිව ඇත්නම් එය නැවත විවෘත වේ.
        </Text>
        {!!cancelling && purchases.some((x) => x !== cancelling && ACTIVE_STAGES.includes(x.stage) && orderKeyOf(x) === orderKeyOf(cancelling)) && <Text style={styles.ask}>මේ කේතයේ අනෙක් කොටස් වෙන් කර තිබේ.</Text>}
      </Sheet>
      {(() => {
        const rated = purchases.find((p) => p.purchase.id === ratingId);
        return (
          <Sheet visible={!!rated} title="වෙළඳසැලට ශ්‍රේණි දෙන්න" subtitle={rated ? `${rated.offer.shop.name} · ${rated.brief.name}` : undefined} onClose={() => setRatingId(null)}>
            <View style={styles.starPick}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  style={styles.starTap}
                  onPress={() => {
                    if (rated) rate(rated.purchase.id, n);
                    setRatingId(null);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Rate ${n} stars`}
                >
                  <Text style={styles.bigStar}>☆</Text>
                  <Text style={styles.sub}>{n}</Text>
                </Pressable>
              ))}
            </View>
          </Sheet>
        );
      })()}
      <CounterSheet item={inspect} onClose={() => setInspect(null)} />
      <ThreadSheet target={thread} onClose={() => setThread(null)} />
      <Sheet visible={!!returning} title="කොටස ආපසු දෙන්න" subtitle={returning ? `${returning.offer.shop.name} · ${returning.brief.name}` : undefined} onClose={() => setReturning(null)}>
        <Text style={styles.sub}>වෙළඳසැල කොටස පරීක්ෂා කර මුදල ආපසු දෙයි. කොටස සවි කර ඇත්නම් ගරාජය සමඟ සාකච්ඡා කරන්න.</Text>
        {RETURN_REASONS.map((r) => (
          <Pressable
            key={r}
            style={styles.reason}
            onPress={() => {
              if (returning) returnPart(returning.purchase.id, r);
              setReturning(null);
            }}
            accessibilityLabel={`Return: ${r}`}
          >
            <Text style={styles.reasonText}>{r}</Text>
          </Pressable>
        ))}
      </Sheet>
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    codeBox: { alignItems: 'stretch', gap: 8 },
    sheetButtons: { gap: 8 },
    ask: { fontSize: 14, lineHeight: 23, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    starPick: { flexDirection: 'row', justifyContent: 'space-between' },
    starTap: { minWidth: 52, minHeight: 60, alignItems: 'center', justifyContent: 'center' },
    bigStar: { fontSize: 32, color: Colors.warning },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    heading: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2, marginTop: 10 },
    // The same modern card as OnMart's "My requests": big round corners, no hard outline, a soft wide shadow.
    card: { backgroundColor: Colors.bgCard, borderWidth: getThemeMode() === 'dark' ? 1 : 0, borderColor: Colors.borderColor, borderRadius: 24, padding: 16, gap: 12, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 18, elevation: 3 },
    dim: { opacity: 0.6 },
    title: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textSoft, lineHeight: 22 },
    sub: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 19 },
    chatCorner: { position: 'absolute', top: 6, right: 8, zIndex: 2 },
    price: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textSoft },
    fitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: softFill() },
    fitText: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.primary },
    link: { fontSize: 12, fontFamily: FONTS.bodyBold, color: Colors.primary },
    record: { padding: 12, borderRadius: 14, backgroundColor: softFill(), gap: 3 },
    steps: { flexDirection: 'row', justifyContent: 'space-between' },
    step: { alignItems: 'center', gap: 4, flex: 1 },
    dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.subtleBorder },
    dotDone: { backgroundColor: Colors.success },
    stepText: { fontSize: 9.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, textAlign: 'center' },
    cardInner: { gap: 12 },
    headRow: { minHeight: 40, justifyContent: 'center', paddingRight: 56 },
    divider: { height: 1, backgroundColor: getThemeMode() === 'dark' ? Colors.borderColor : '#dadce0' },
    right: { alignItems: 'flex-end', gap: 5 },
    chip: { paddingHorizontal: 10, height: 24, justifyContent: 'center', borderRadius: 12, borderWidth: 1 },
    chipLive: { backgroundColor: 'rgba(245, 158, 11, 0.12)', borderColor: 'rgba(245, 158, 11, 0.3)' },
    chipDone: { backgroundColor: 'rgba(16, 185, 129, 0.16)', borderColor: 'rgba(16, 185, 129, 0.35)' },
    chipFail: { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)' },
    chipText: { fontSize: 11, fontFamily: FONTS.bodySemiBold },
    ref: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.primary, lineHeight: 17 },
    hold: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.warning, lineHeight: 17 },
    actions: { flexDirection: 'row', gap: 8 },
    action: { flex: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 8, borderRadius: 14, backgroundColor: softFill() },
    actionText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    cancel: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, textAlign: 'center' },
    fail: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, lineHeight: 17 },
    warranty: { padding: 12, borderRadius: 14, backgroundColor: 'rgba(16, 185, 129, 0.1)', gap: 3 },
    warrantyTitle: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.successText },
    stars: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.warning },
    rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    starRow: { flexDirection: 'row', gap: 6 },
    star: { fontSize: 22, color: Colors.warning },
    reason: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 16, backgroundColor: softFill() },
    reasonText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);
