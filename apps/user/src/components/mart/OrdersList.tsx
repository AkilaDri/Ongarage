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
import { OrderDetailView } from './OrderDetailView';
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

  return (
    <>
      {compact && listed.length > 0 && <Text style={styles.heading}>OnMart කොටස් ඇණවුම්</Text>}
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
              onFit={() => openFittingJob(p.brief.name, { plate: p.brief.vehicle.plate, shopName: p.offer.shop.name })}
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
            onCancel={setCancelling}
            onChat={(x) => setThread({ enquiryId: x.purchase.enquiryId ?? x.offer.enquiryId, shop: x.offer.shop })}
          />
        );
      })}
      {!!show && listed.length === 0 && empty}
      <OrderDetailView
        order={purchases.find((x) => x.purchase.id === open) ?? null}
        now={now}
        onClose={() => setOpen(null)}
        onInspect={setInspect}
        onChat={(x) => setThread({ enquiryId: x.purchase.enquiryId ?? x.offer.enquiryId, shop: x.offer.shop })}
        onCancel={(x) => {
          // Cancelling is asked first: the shop may give the part to someone else.
          setOpen(null);
          setCancelling(x);
        }}
        onReturn={setReturning}
        onFit={(x) => openFittingJob(x.brief.name, { plate: x.brief.vehicle.plate, shopName: x.offer.shop.name })}
      />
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
        noClose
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
                if (cancelling) purchases.filter((x) => ACTIVE_STAGES.includes(x.stage) && orderKeyOf(x) === orderKeyOf(cancelling)).forEach((x) => cancelReservation(x.purchase.id));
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
    card: { backgroundColor: Colors.bgCard, borderWidth: getThemeMode() === 'dark' ? 1 : 0, borderColor: Colors.borderColor, borderRadius: 26, padding: 16, gap: 12, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 18, elevation: 3 },
    dim: { opacity: 0.6 },
    title: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textSoft, lineHeight: 22 },
    sub: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 19 },
    chatCorner: { position: 'absolute', top: 6, right: 8, zIndex: 2 },
    price: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textSoft },
    fitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: softFill() },
    fitText: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.primary },
    link: { fontSize: 12, fontFamily: FONTS.bodyBold, color: Colors.primary },
    record: { padding: 12, borderRadius: 16, backgroundColor: softFill(), gap: 3 },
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
    action: { flex: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 8, borderRadius: 16, backgroundColor: softFill() },
    actionText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    cancel: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, textAlign: 'center' },
    fail: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, lineHeight: 17 },
    warranty: { padding: 12, borderRadius: 16, backgroundColor: 'rgba(16, 185, 129, 0.1)', gap: 3 },
    warrantyTitle: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.successText },
    stars: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.warning },
    rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    starRow: { flexDirection: 'row', gap: 6 },
    star: { fontSize: 22, color: Colors.warning },
    reason: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 16, backgroundColor: softFill() },
    reasonText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);
