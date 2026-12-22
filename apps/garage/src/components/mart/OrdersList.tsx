import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ActionButton, ago, Colors, countdown, directionsUrl, FONTS, formatDate, formatDateYear, LkPlate, martShop, money, PurchaseCode, purchaseGroupProgress, themedStyles, softEdge, softFill, softShadow, MART_PICKUP_STEPS, MART_DELIVERY_STEPS, MART_RETURN_REASONS } from '@ongarage/shared';
import { ACTIVE_STAGES, useMart, type MartPurchase, type PurchaseStage } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { CounterSheet } from './CounterSheet';
import { ThreadSheet, type ThreadTarget } from './ThreadSheet';
import { Sheet } from '../Sheet';
import { OrderDetailView } from './orders/OrderDetailView';
import { awaitsOwner, preparingText } from './orders/TransferStep';
import { OrdersSpendCard, spendRowColors } from './orders/OrdersSpendCard';
import { MART_FOREST, MART_GREEN, MART_LIME } from './martPalette';
import { pageBg } from '../../utils/material';

type OrderTab = 'current' | 'done' | 'ended';
const orderTabOf = (stage: PurchaseStage): OrderTab => (ACTIVE_STAGES.includes(stage) ? 'current' : stage === 'bought' ? 'done' : 'ended');
const TABS: { id: OrderTab; label: string }[] = [
  { id: 'current', label: 'පවතින' },
  { id: 'done', label: 'සම්පූර්ණ' },
  { id: 'ended', label: 'අවලංගු' },
];
const EMPTY: Record<OrderTab, { icon: string; title: string; text: string }> = {
  current: { icon: '📦', title: 'පවතින ඇණවුම් නැත', text: 'කොටසක් වෙන් කළ විට\nඑය මෙහි පෙන්වයි.' },
  done: { icon: '✅', title: 'මිලදී ගත් කොටස් නැත', text: 'ඔබ මිලදී ගන්නා කොටස්\nවගකීම සමඟ මෙහි පෙන්වයි.' },
  ended: { icon: '🚫', title: 'අවලංගු ඇණවුම් නැත', text: 'අවලංගු කළ හෝ ආපසු දුන්\nඇණවුම් මෙහි පෙන්වයි.' },
};
const ENDED: Partial<Record<PurchaseStage, string>> = { released: '✕ අවලංගු', rejected: '✕ ප්‍රතික්ෂේප', returned: '↩ ආපසු දුන්නා' };
const LIVE: Partial<Record<PurchaseStage, string>> = { reserved: '⏳ සූදානම් කරයි', ready: '✓ සූදානම්', dispatched: '🛵 මගදී', arrived: '🚪 දොරකඩ' };

const ChatBubble: React.FC<{ onPress: () => void; label: string }> = ({ onPress, label }) => (
  <Pressable style={styles.chat} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={MART_FOREST} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 11.5a8.4 8.4 0 01-12.2 7.5L3 21l2-5.3A8.4 8.4 0 1121 11.5z" />
      <Path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01" strokeWidth={2.6} />
    </Svg>
  </Pressable>
);

const PICKUP_STEPS = MART_PICKUP_STEPS;
const DELIVERY_STEPS = MART_DELIVERY_STEPS;
const RETURN_REASONS = MART_RETURN_REASONS;

/** The owner's OnMart orders: reserved parts (with the purchase code to show at the counter), deliveries, and what was bought. */
/** The full page scrolls in its own list so the Current / Bought / Ended band can stay pinned under the section words (the owner app); the compact list (inside another page) does not scroll. */
const Shell: React.FC<{ compact?: boolean; onScrollY?: (y: number) => void; children: React.ReactNode }> = ({ compact, onScrollY, children }) =>
  compact ? (
    <>{children}</>
  ) : (
    <ScrollView style={shellStyles.page} contentContainerStyle={shellStyles.pageBody} stickyHeaderIndices={[0]} scrollEventThrottle={16} onScroll={(e) => onScrollY?.(e.nativeEvent.contentOffset.y)} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {React.Children.toArray(children)}
    </ScrollView>
  );

type OrderKind = 'all' | 'job' | 'own';
const KINDS: { id: OrderKind; label: string }[] = [
  { id: 'all', label: 'සියල්ල' },
  { id: 'job', label: 'ජොබ් කොටස්' },
  { id: 'own', label: 'මගේ තොගය' },
];

export const OrdersList: React.FC<{ compact?: boolean; onScrollY?: (y: number) => void; /** Job-parts requests the garage ordered through quotes (the Job parts page), still on their way. */ jobPartsOrdered?: number; onOpenJobParts?: () => void }> = ({ compact, onScrollY, jobPartsOrdered = 0, onOpenJobParts }) => {
  const { purchases, cancelReservation, returnPart, rate } = useMart();
  const { coords } = useUserLocation();
  const [inspect, setInspect] = useState<MartPurchase | null>(null);
  const [thread, setThread] = useState<ThreadTarget | null>(null);
  const [returning, setReturning] = useState<MartPurchase | null>(null);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState<OrderTab>('current');
  const [plate, setPlate] = useState('');
  const [picking, setPicking] = useState(false);
  const [more, setMore] = useState<string | null>(null);
  const [kind, setKind] = useState<OrderKind>('all');

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const bought = purchases.filter((p) => p.stage === 'bought');
  // The garage's own purchases and the parts it bought for a job (a purchase made for a booking carries its job reference).
  const plates = [...new Set(bought.map((p) => p.brief.vehicle.plate))];
  const inPlate = plate ? bought.filter((p) => p.brief.vehicle.plate === plate) : bought;
  const spent = (list: MartPurchase[]) => list.reduce((sum, p) => sum + p.offer.total + (p.delivery?.fee ?? 0), 0);
  const shown = purchases.filter((p) => orderTabOf(p.stage) === tab && (tab !== 'done' || !plate || p.brief.vehicle.plate === plate) && (kind === 'all' || (kind === 'job') === !!p.purchase.jobRef));

  const card = (p: MartPurchase) => {
    const o = p.offer;
    const del = p.purchase.fulfilment === 'delivery';
    const steps = del ? DELIVERY_STEPS : PICKUP_STEPS;
    const step = steps.findIndex((s) => s.id === p.stage);
    const active = ACTIVE_STAGES.includes(p.stage);
    const left = p.purchase.reservedUntil - now;
    const shop = martShop(o.shop.id);
    const failed = p.stage === 'rejected' || p.stage === 'released' || p.stage === 'returned';
    const canReturn = p.stage === 'bought' && (p.purchase.returnBy ?? 0) > now;

    return (
      <View key={p.purchase.id} style={styles.card} accessibilityLabel={`Order ${p.brief.name}`}>
        <View style={styles.head}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{o.shop.name.charAt(0)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.shopName} numberOfLines={2}>{o.shop.name}</Text>
            <Text style={styles.date} numberOfLines={1}>{p.stage === 'bought' ? formatDate(p.purchase.boughtAt!) : ago(now - p.createdAt)}</Text>
          </View>
          <ChatBubble onPress={() => setThread({ enquiryId: p.purchase.enquiryId ?? o.enquiryId, shop: o.shop })} label={`Chat with ${o.shop.name}`} />
        </View>

        <View style={styles.box}>
          <View style={styles.rowBetween}>
            <View style={styles.flex1}>
              <Text style={styles.part} numberOfLines={2}>{p.brief.name} ×{o.qty}</Text>
              <Text style={styles.sub}>{o.partType}{p.stage === 'bought' && p.delivery?.fee ? ` · බෙදාහැරීම ${money(p.delivery.fee)} ඇතුළුව` : ''}</Text>
            </View>
            <Text style={[styles.price, p.stage === 'bought' && styles.paid]}>{o.total ? money(o.total + (p.stage === 'bought' ? p.delivery?.fee ?? 0 : 0)) : 'කවුන්ටරයේදී'}</Text>
          </View>
          <View style={styles.vehicle}>
            <LkPlate plate={p.brief.vehicle.plate} small />
            <Text style={styles.sub} numberOfLines={1}>{p.brief.vehicle.name}</Text>
          </View>
        </View>

        <View style={[styles.badge, p.stage === 'bought' ? styles.badgeDone : failed ? styles.badgeEnded : styles.badgeLive]}>
          <Text style={[styles.badgeText, { color: p.stage === 'bought' ? Colors.successText : failed ? Colors.errorText : '#b45309' }]}>{p.stage === 'bought' ? '✓ මිලදී ගත්තා' : failed ? ENDED[p.stage] : LIVE[p.stage]}</Text>
        </View>
        {!!p.purchase.groupId && (
          <Text style={styles.sub}>
            📦 එකම කේතය — කොටස් {purchaseGroupProgress(purchases, p.purchase.groupId).total} ක ඇණවුමක් · මිලදී ගත්තා {purchaseGroupProgress(purchases, p.purchase.groupId).bought}
          </Text>
        )}

        {!failed && (
          <View style={styles.steps}>
            {steps.map((s, i) => (
              <View key={s.id} style={styles.step}>
                <View style={[styles.dot, i <= step && styles.dotDone]} />
                <Text style={[styles.stepText, i <= step && { color: Colors.textMain }]}>{s.label}</Text>
              </View>
            ))}
          </View>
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
            <Pressable onPress={() => cancelReservation(p.purchase.id)} hitSlop={6} accessibilityLabel="Cancel reservation">
              <Text style={styles.cancel}>වෙන් කිරීම අවලංගු කරන්න</Text>
            </Pressable>
          </>
        )}

        {p.stage === 'reserved' && del && (
          <Text style={[styles.hold, awaitsOwner(p) && { color: Colors.errorText }]}>{awaitsOwner(p) ? '🏦 transfer කරන්න — විස්තර බලන්න' : preparingText(p)}</Text>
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
            <Text style={styles.hold}>🚪 රියදුරු දොරකඩ — කොටස පරීක්ෂා කර ගෙවන්න{p.delivery?.fee ? ` (බෙදාහැරීම රු. ${p.delivery.fee.toLocaleString()})` : ''}</Text>
            <ActionButton label="කොටස පරීක්ෂා කරන්න" icon="🔍" variant="success" compact onPress={() => setInspect(p)} />
          </>
        )}

        {p.stage === 'bought' && (
          <>
            <View style={styles.cover}>
              <Text style={styles.facts}>🛡️ {p.warrantyUntil ? `වගකීම ${formatDateYear(p.warrantyUntil)} දක්වා` : 'වගකීමක් නැත'}</Text>
              <Text style={styles.sub}>{canReturn ? `↩️ ආපසු දීමට ${formatDate(p.purchase.returnBy!)} දක්වා` : 'ආපසු දීමේ කාලය අවසන්'}</Text>
            </View>
            {p.rating ? (
              <Text style={styles.stars}>
                {'★'.repeat(p.rating.stars)}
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

        <Pressable style={styles.corner} onPress={() => setMore(p.purchase.id)} accessibilityRole="button" accessibilityLabel={`Order details ${p.brief.name}`}>
          <Text style={styles.link}>විස්තර ›</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <Shell compact={compact} onScrollY={onScrollY}>
      {compact && <Text style={styles.heading}>OnMart කොටස් ඇණවුම්</Text>}
      <View style={[styles.band, !compact && { marginHorizontal: 0, marginTop: 0 }]}>
      <View style={[styles.segment, { borderRadius: 12 }]}>
        {TABS.map((t) => {
          const on = tab === t.id;
          const n = t.id === 'current' ? new Set(purchases.filter((p) => ACTIVE_STAGES.includes(p.stage)).map((p) => p.purchase.groupId ?? p.purchase.id)).size : 0;
          return (
            <Pressable key={t.id} style={[styles.segBtn, on && styles.segOn, { borderRadius: 12 }]} onPress={() => setTab(t.id)} accessibilityRole="button" accessibilityLabel={`Orders ${t.id}`} accessibilityState={{ selected: on }}>
              <Text style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>{t.label}{n > 0 ? ` ${n}` : ''}</Text>
            </Pressable>
          );
        })}
      </View>
      </View>
      <View style={compact ? undefined : shellStyles.cards}>
      <View style={styles.kinds}>
        {KINDS.map((k) => {
          const on = kind === k.id;
          const n = k.id === 'all' ? 0 : purchases.filter((p) => orderTabOf(p.stage) === tab && (k.id === 'job') === !!p.purchase.jobRef).length;
          return (
            <Pressable key={k.id} style={[styles.kind, on && styles.kindOn]} onPress={() => setKind(k.id)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Orders for ${k.id}`}>
              <Text style={[styles.kindText, on && styles.kindTextOn]} numberOfLines={1}>{k.label}{n > 0 ? ` ${n}` : ''}</Text>
            </Pressable>
          );
        })}
      </View>
      {jobPartsOrdered > 0 && !!onOpenJobParts && (
        <Pressable style={styles.jobLink} onPress={onOpenJobParts} accessibilityRole="button" accessibilityLabel="Open the job parts orders">
          <Text style={styles.jobLinkText}>🔧 ජොබ් කොටස් ඉල්ලීම් {jobPartsOrdered}ක් මගදී</Text>
          <Text style={styles.link}>බලන්න ›</Text>
        </Pressable>
      )}
      {tab === 'done' && bought.length > 0 && (
        <OrdersSpendCard
          total={spent(inPlate)}
          rows={[
            { label: 'මගේ කොටස්', color: spendRowColors.own, count: inPlate.filter((p) => !p.purchase.jobRef).length, amount: spent(inPlate.filter((p) => !p.purchase.jobRef)) },
            { label: 'ජොබ් කොටස්', color: spendRowColors.job, count: inPlate.filter((p) => !!p.purchase.jobRef).length, amount: spent(inPlate.filter((p) => !!p.purchase.jobRef)) },
          ]}
          control={
            <Pressable style={styles.pick} onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel="Choose vehicle for the total">
              <Text style={styles.pickText}>{plate || 'සියලු වාහන'} ▾</Text>
            </Pressable>
          }
        />
      )}
      {shown.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyDisc}><Text style={styles.emptyIcon}>{purchases.length === 0 ? '🛍️' : EMPTY[tab].icon}</Text></View>
          <Text style={styles.emptyTitle}>{purchases.length === 0 ? 'OnMart ඇණවුම් නැත' : EMPTY[tab].title}</Text>
          <Text style={styles.emptyText}>{purchases.length === 0 ? 'වෙළඳසැලක පිළිතුරක් “වෙන් කර ගන්න” ඔබන විට\nඇණවුම මෙහි පෙන්වයි.' : EMPTY[tab].text}</Text>
        </View>
      ) : (
        shown.map(card)
      )}
      <Sheet visible={picking} title="වාහනය තෝරන්න" onClose={() => setPicking(false)}>
        {['', ...plates].map((pl) => (
          <Pressable key={pl || 'all'} style={styles.reason} onPress={() => { setPlate(pl); setPicking(false); }} accessibilityRole="button" accessibilityLabel={pl || 'All vehicles'}>
            <Text style={styles.reasonText}>{pl || 'සියලු වාහන'}</Text>
          </Pressable>
        ))}
      </Sheet>
      <OrderDetailView
        order={purchases.find((x) => x.purchase.id === more) ?? null}
        now={now}
        onClose={() => setMore(null)}
        onInspect={(x) => { setMore(null); setInspect(x); }}
        onChat={(x) => { setMore(null); setThread({ enquiryId: x.purchase.enquiryId ?? x.offer.enquiryId, shop: x.offer.shop }); }}
        onCancel={(x) => { setMore(null); cancelReservation(x.purchase.id); }}
        onReturn={(x) => { setMore(null); setReturning(x); }}
      />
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
      </View>
    </Shell>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    kinds: { flexDirection: 'row', gap: 8 },
    kind: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderRadius: 22, backgroundColor: softFill() },
    kindOn: { backgroundColor: MART_FOREST },
    kindText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    kindTextOn: { color: '#ffffff' },
    jobLink: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    jobLinkText: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    heading: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 8 },
    card: { backgroundColor: '#ffffff', borderRadius: 26, borderWidth: 1, borderColor: '#f3f4f6', padding: 14, gap: 10, shadowColor: MART_FOREST, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.16, shadowRadius: 22, elevation: 6 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_FOREST },
    avatarText: { fontSize: 15, fontFamily: FONTS.titleBold, color: '#ffffff' },
    shopName: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    date: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodyMedium, color: Colors.textMain, marginTop: 1 },
    chat: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eef8e3' },
    box: { gap: 6, padding: 12, borderRadius: 16, backgroundColor: Colors.subtleFill },
    part: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    paid: { fontSize: 18, lineHeight: 24, fontFamily: FONTS.titleBold, color: MART_GREEN },
    vehicle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16 },
    badgeDone: { backgroundColor: 'rgba(16, 185, 129, 0.16)' },
    badgeEnded: { backgroundColor: 'rgba(239, 68, 68, 0.12)' },
    badgeLive: { backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    badgeText: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyBold },
    cover: { gap: 2 },
    facts: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: MART_GREEN },
    corner: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
    band: { shadowOpacity: 0, elevation: 0, marginHorizontal: -8, marginTop: -8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, backgroundColor: MART_FOREST },
    segment: { shadowOpacity: 0, elevation: 0, flexDirection: 'row', gap: 4, padding: 2, borderRadius: 26, backgroundColor: '#ffffff' },
    segBtn: { flexGrow: 1, flexShrink: 1, flexBasis: 0, height: 38, borderRadius: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
    segOn: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', backgroundColor: MART_FOREST },
    segText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: '#6b7280' },
    segTextOn: { color: '#ffffff' },
    pick: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: 'rgba(255, 255, 255, 0.7)' },
    pickText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: MART_FOREST },
    empty: { alignItems: 'center', gap: 10, padding: 28, borderRadius: 26, backgroundColor: '#ffffff', shadowColor: MART_FOREST, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.12, shadowRadius: 22, elevation: 4 },
    emptyDisc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e8fdac', borderWidth: 1.5, borderColor: MART_LIME },
    emptyIcon: { fontSize: 28 },
    emptyTitle: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain, textAlign: 'center' },
    emptyText: { maxWidth: 270, fontSize: 13.5, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    sub: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 16 },
    price: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    steps: { flexDirection: 'row', justifyContent: 'space-between' },
    step: { alignItems: 'center', gap: 4, flex: 1 },
    dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.subtleBorder },
    dotDone: { backgroundColor: Colors.success },
    stepText: { fontSize: 9.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, textAlign: 'center' },
    ref: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.primary, lineHeight: 17 },
    hold: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.warning, lineHeight: 17 },
    actions: { flexDirection: 'row', gap: 8 },
    action: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingVertical: 9, paddingHorizontal: 8, borderRadius: 14, backgroundColor: softFill() },
    actionText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    cancel: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, textAlign: 'center' },
    fail: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, lineHeight: 17 },
    stars: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.warning },
    rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    starRow: { flexDirection: 'row', gap: 6 },
    star: { fontSize: 22, color: Colors.warning },
    reason: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 16, backgroundColor: softFill() },
    reasonText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);

const shellStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: MART_FOREST },
  pageBody: { flexGrow: 1 },
  cards: { flexGrow: 1, paddingHorizontal: 8, paddingTop: 12, paddingBottom: 190, gap: 12, backgroundColor: pageBg() },
});
