import Svg, { Circle, Path } from 'react-native-svg';
import React, { useMemo, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, ago, ringKm, Colors, countdown, dealLabel, directionsUrl, FitmentBadge, fitmentLevel, FONTS, LkPlate, martShop, money, MoneyText, priceTag, PRICE_TAG_LABEL, SwipeCard, themedStyles, type ShopOffer } from '@ongarage/shared';
import type { MartEnquiry } from '../../../context/MartContext';
import { useMart } from '../../../context/MartContext';
import { MART_FOREST, MART_GREEN, MART_LIME } from '../martPalette';
import { RequestsMap } from './RequestsMap';
import { RequestDetailView } from './RequestDetailView';
import { pageBg } from '../../../utils/material';
import { Sheet } from '../../Sheet';
import { EditPostSheet } from '../EditPostSheet';

type Tab = 'received' | 'pending' | 'expired';
type Sort = 'price' | 'rating' | 'near' | 'fast';

const TABS: { id: Tab; label: string }[] = [
  { id: 'received', label: 'Received' },
  { id: 'pending', label: 'Pending' },
  { id: 'expired', label: 'Expired' },
];
const SortIcon: React.FC<{ id: Sort; color: string }> = ({ id, color }) => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    {id === 'price' && (<><Circle cx={12} cy={12} r={9} /><Path d="M12 6.5v11M9.2 9.4c0-1 1.2-1.7 2.8-1.7s2.8.7 2.8 1.7-1.2 1.5-2.8 1.8-2.8.9-2.8 1.9 1.2 1.8 2.8 1.8 2.8-.8 2.8-1.8" /></>)}
    {id === 'rating' && <Path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />}
    {id === 'near' && (<><Path d="M12 21s7-5.5 7-11a7 7 0 10-14 0c0 5.5 7 11 7 11z" /><Circle cx={12} cy={10} r={2.5} /></>)}
    {id === 'fast' && (<><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></>)}
  </Svg>
);
const SORTS: { id: Sort; label: string; icon: string }[] = [
  { id: 'price', label: 'Lowest price', icon: '💰' },
  { id: 'rating', label: 'Top rated', icon: '⭐' },
  { id: 'near', label: 'Nearest', icon: '📍' },
  { id: 'fast', label: 'Fastest ready', icon: '⚡' },
];

const hasIt = (o: ShopOffer) => o.available && o.reply !== 'check' && o.reply !== 'none';
const priceOf = (o: ShopOffer) => o.total || Number.MAX_SAFE_INTEGER;
const sortOffers = (offers: ShopOffer[], by: Sort) => {
  const key = (o: ShopOffer) => (by === 'rating' ? -o.shop.rating : by === 'near' ? o.shop.distanceKm : by === 'fast' ? o.readyInMin : priceOf(o));
  return [...offers].sort((a, b) => key(a) - key(b) || priceOf(a) - priceOf(b));
};
const timeLeft = (ms: number) => {
  const days = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return days > 0 ? `දින ${days} ක් පැය ${h}` : h > 0 ? `පැය ${h} ක් ${m} මිනි.` : `මිනි. ${Math.max(1, m)}`;
};
const kmText = (d: number) => (d < 10 ? d.toFixed(1) : String(Math.round(d)));

/**
 * The garage's Requests page in the owner app's look: Received / Pending / Expired with counts, the sort chips, and one card per request with the shops'
 * offers under it. Received = open with at least one offer waiting, Pending = open without offers, Expired = ran out or cancelled. Reserved and bought
 * requests live on the Orders page.
 */
export const RequestsSection: React.FC<{
  enquiries: MartEnquiry[];
  now: number;
  offersFor: (enquiryId: string) => ShopOffer[];
  userCoords: { latitude: number; longitude: number };
  onOpenShop: (shopId: string) => void;
  onWall: (enquiryId: string) => void;
  onCancel: (enquiryId: string) => void;
  onAsk: () => void;
  onScrollY?: (y: number) => void;
}> = ({ enquiries, now, offersFor, userCoords, onOpenShop, onWall, onCancel, onAsk, onScrollY }) => {
  const { cart, addToCart, removeFromCart, searchWithin, createEnquiry } = useMart();
  const [rangeFor, setRangeFor] = useState<string | null>(null);
  const [summaryFor, setSummaryFor] = useState<string | null>(null);
  const [deleteFor, setDeleteFor] = useState<string | null>(null);
  const [editing, setEditing] = useState<MartEnquiry | null>(null);
  const [tab, setTab] = useState<Tab>('received');
  const [sort, setSort] = useState<Sort>('price');
  const [rowIds, setRowIds] = useState<string[]>([]);
  const [mapKey, setMapKey] = useState<string | null>(null);
  const [detailFor, setDetailFor] = useState<string | null>(null);
  const toggleRows = (id: string) => setRowIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const rows = useMemo(
    () =>
      enquiries
        .filter((m) => ['open', 'expired', 'cancelled'].includes(m.enquiry.status))
        .map((m) => {
          const e = m.enquiry;
          const isOpen = e.status === 'open' && e.quoteUntil - now > 0;
          const have = isOpen ? offersFor(e.id).filter(hasIt) : [];
          const t: Tab = !isOpen ? 'expired' : have.length > 0 ? 'received' : 'pending';
          return { m, have, tab: t };
        }),
    [enquiries, now, offersFor],
  );
  const counts: Record<Tab, number> = { received: 0, pending: 0, expired: 0 };
  rows.forEach((r) => counts[r.tab]++);
  const shown = rows.filter((r) => r.tab === tab);

  const offerCard = (m: MartEnquiry, o: ShopOffer, have: ShopOffer[], open: boolean) => {
    const brief = m.enquiry.briefs[0];
    const cheapest = sortOffers(have.filter((x) => x.total), 'price')[0];
    const lowest = cheapest?.id === o.id && have.length > 1;
    const inCart = cart.some((l) => l.offerId === o.id);
    const level = fitmentLevel(brief, o.fitmentConfirmed);
    const tag = o.unitPrice > 0 ? priceTag(brief.name, o.partType, o.unitPrice) : undefined;
    const directions = () => {
      const s = martShop(o.shop.id);
      if (s) void Linking.openURL(directionsUrl(s.coords, userCoords));
    };
    return (
      <SwipeCard key={o.id} style={[styles.offer, lowest && styles.offerLowest]} onOpen={() => onOpenShop(o.shop.id)}>
        <View style={styles.who}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{o.shop.name.charAt(0)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.shopName} numberOfLines={2}>{o.shop.name}</Text>
            <Text style={styles.rating} numberOfLines={1}>
              <Text style={styles.stars}>{'★'.repeat(Math.round(o.shop.rating))}{'☆'.repeat(5 - Math.round(o.shop.rating))}</Text> {o.shop.rating.toFixed(1)}
            </Text>
          </View>
        </View>
        <Text style={styles.subLine}>
          {o.partType}
          {o.brand ? ` · ${o.brand}` : ''}
          {lowest ? ' · 💰 අඩුම මිල' : ''}
          {o.dealPercent ? ` · 🏷️ ${dealLabel(o.dealPercent)}` : ''}
        </Text>
        <View style={styles.pad}>
          <View style={styles.priceBox}>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>{o.qty > 1 ? `මිල ×${o.qty}` : 'මිල'}</Text>
              {o.total ? <MoneyText icon style={styles.price}>{money(o.total)}</MoneyText> : <Text style={styles.priceAsk}>කවුන්ටරයේදී</Text>}
            </View>
          </View>
          <Text style={styles.facts}>🛡️ {o.warrantyMonths ? `මාස ${o.warrantyMonths} වගකීම` : 'වගකීමක් නැත'} · ⏱️ මිනි. {o.readyInMin}</Text>
          {o.delivery && <Text style={styles.muted}>🛵 බෙදාහැරීම {o.delivery.fee ? money(o.delivery.fee) : 'නොමිලේ'} · මිනි. {o.delivery.etaMin}</Text>}
          {o.qty < brief.qty && <Text style={styles.warn}>⚠ ඉල්ලූ {brief.qty} න් ඇත්තේ {o.qty} ක් පමණි</Text>}
          {tag && <Text style={[styles.market, tag === 'high' ? styles.warnText : styles.good]}>{PRICE_TAG_LABEL[tag]}</Text>}
          <FitmentBadge level={level} />
          <Text style={styles.muted}>📍 {kmText(o.shop.distanceKm)} km</Text>
        </View>
        <View style={styles.actions}>
          <Pressable style={styles.linkAction} onPress={() => onOpenShop(o.shop.id)} accessibilityLabel={`Offer from ${o.shop.name}`}>
            <Text style={styles.linkActionText}>විස්තර ›</Text>
          </Pressable>
          <Pressable style={styles.linkAction} onPress={directions} accessibilityLabel={`Directions to ${o.shop.name}`}>
            <Text style={styles.linkActionText}>🗺️ දිශාවන්</Text>
          </Pressable>
          {open && (
            <Pressable
              style={[styles.action, lowest && styles.actionLowest, inCart && styles.actionDone]}
              onPress={() => (inCart ? removeFromCart(m.enquiry.id) : addToCart([o.id]))}
              accessibilityRole="button"
              accessibilityState={{ selected: inCart }}
              accessibilityLabel={inCart ? `Remove ${o.shop.name} from cart` : `Add ${o.shop.name} to cart`}
            >
              <Text style={[styles.actionText, styles.actionMainText]} numberOfLines={1}>{inCart ? 'In cart ✓' : 'Add to cart'}</Text>
            </Pressable>
          )}
        </View>
      </SwipeCard>
    );
  };

  const offerRow = (m: MartEnquiry, o: ShopOffer, have: ShopOffer[], open: boolean) => {
    const brief = m.enquiry.briefs[0];
    const cheapest = sortOffers(have.filter((x) => x.total), 'price')[0];
    const added = cart.some((l) => l.offerId === o.id);
    const terms = `🛡️ ${o.warrantyMonths ? `මාස ${o.warrantyMonths}` : 'වගකීමක් නැත'} · ⏱️ මිනි. ${o.readyInMin}${o.delivery ? ` · 🛵 ${o.delivery.fee ? money(o.delivery.fee) : 'නොමිලේ'}` : ''}`;
    const warn = [o.fitmentConfirmed ? '' : 'ගැළපීම තහවුරු නැත', o.qty < brief.qty ? `ඇත්තේ ${o.qty}/${brief.qty}` : ''].filter(Boolean).join(' · ');
    const lowest = cheapest?.id === o.id && have.length > 1;
    return (
      <View key={o.id} style={[styles.row, lowest && styles.offerLowest]}>
        <Pressable style={styles.flex1} onPress={() => onOpenShop(o.shop.id)} accessibilityRole="button" accessibilityLabel={`Offer from ${o.shop.name}`}>
          <Text style={styles.rowTitle} numberOfLines={2}>{o.shop.name}</Text>
          <Text style={styles.rowSub}>★ {o.shop.rating.toFixed(1)} · {kmText(o.shop.distanceKm)} km · {o.partType}</Text>
          <Text style={styles.rowSub}>{terms}</Text>
          {!!warn && <Text style={[styles.rowSub, styles.warnText]}>{warn}</Text>}
        </Pressable>
        <Pressable style={[styles.rowPrice, lowest && styles.rowPriceLowest, added && styles.rowPriceAdded]} onPress={() => (added ? removeFromCart(m.enquiry.id) : addToCart([o.id]))} disabled={!open} accessibilityRole="button" accessibilityState={{ selected: added }} accessibilityLabel={added ? `Remove ${o.shop.name} from cart` : `Row cart ${o.shop.name}`}>
          <Text style={[styles.rowPriceText, added && styles.rowPriceTextAdded]}>{o.total ? money(o.total) : 'කවුන්ටරයේදී'}</Text>
          <Text style={[styles.rowPriceAction, added && styles.rowPriceTextAdded]}>{added ? 'In cart ✓' : '＋ Cart'}</Text>
        </Pressable>
      </View>
    );
  };

  const requestCard = (r: (typeof rows)[number], i: number) => {
    const { m, have } = r;
    const e = m.enquiry;
    const brief = e.briefs[0];
    const left = e.quoteUntil - now;
    const open = r.tab !== 'expired';
    const sorted = sortOffers(have, sort);
    const asRows = rowIds.includes(e.id);
    return (
      <View key={e.id} style={styles.card} accessibilityLabel="Request">
        <View style={styles.head}>
          <Pressable style={styles.headTap} onPress={() => setDetailFor(e.id)} accessibilityRole="button" accessibilityLabel={`Part ${brief.name}`}>
          <View style={styles.picture}>
            <Text style={styles.pictureIcon}>🔩</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.title} numberOfLines={2}>
              {brief.name}
              {brief.qty > 1 ? ` ×${brief.qty}` : ''}
            </Text>
            <Text style={styles.vehicle} numberOfLines={1}>{brief.vehicle.name}</Text>
            <LkPlate plate={brief.vehicle.plate} small />
          </View>
          </Pressable>
          {r.tab === 'received' && have.length > 0 && (
            <View style={styles.views}>
              <Pressable style={styles.viewBtn} hitSlop={6} onPress={() => toggleRows(e.id)} accessibilityRole="button" accessibilityLabel={asRows ? 'Show the offers as cards' : 'Show all the offers as rows'}>
                <Text style={styles.viewIcon}>{asRows ? '▤' : '☰'}</Text>
              </Pressable>
              <Pressable style={styles.viewBtn} hitSlop={6} onPress={() => setMapKey(e.id)} accessibilityRole="button" accessibilityLabel="Open the map">
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={Colors.textMuted} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
                  <Path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20" />
                </Svg>
              </Pressable>
            </View>
          )}
          {r.tab === 'pending' && (
            <View style={styles.waitingBadge} accessibilityLabel="Time left for offers">
              <Text style={styles.waitingBadgeText}>⏱️ {left >= 86400000 ? timeLeft(left) : countdown(left)}</Text>
            </View>
          )}
          {!open && (
            <View style={styles.ended}>
              <Text style={styles.endedText}>{e.status === 'cancelled' ? 'අවලංගුයි' : 'කල් ඉකුත් විය'}</Text>
            </View>
          )}
        </View>
        {r.tab === 'received' && (
          <View style={[styles.timeChip, left < 3600000 && styles.timeChipUrgent]} accessibilityLabel="Time left for offers">
            <Text style={[styles.timeText, left < 3600000 && styles.timeTextUrgent]}>⏱️ {timeLeft(left)} ඉතිරියි</Text>
          </View>
        )}
        {r.tab === 'received' && <Text style={styles.count} accessibilityRole="header">{`වෙළඳසැල් ${have.length}ක් ළඟ ඇත · තෝරන්න`}</Text>}
        {r.tab === 'pending' && (
          <View style={styles.waitRow}>
            <View style={styles.waitDot} />
            <View style={styles.flex1}>
              <Text style={styles.noneTitle}>පිළිතුරු එනතෙක් රැඳී සිටී</Text>
              <Text style={styles.muted}>වෙළඳසැල් {m.askedShopIds.length} · පිළිතුරු 0 · {ago(now - e.createdAt)}</Text>
            </View>
          </View>
        )}
        {r.tab === 'expired' && (
          <ActionButton
            label="නැවත යවන්න"
            icon="🔁"
            variant="sos"
            onPress={() => {
              const { id: _id, ...rest } = brief;
              createEnquiry({ brief: rest, audience: e.audience, ring: e.ring, onlyShopIds: m.onlyShopIds, validDays: Math.max(1, Math.round((e.quoteUntil - e.createdAt) / 86400000)), jobRef: e.jobRef, replaces: e.id } as Parameters<typeof createEnquiry>[0]);
              setTab('pending');
            }}
          />
        )}
        {r.tab === 'expired' && (
          <View style={styles.corner}>
            <Pressable onPress={() => setDetailFor(e.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Request details">
              <Text style={styles.link}>විස්තර ›</Text>
            </Pressable>
          </View>
        )}
        {sorted.map((o) => (asRows ? offerRow(m, o, have, open) : offerCard(m, o, have, open)))}
        {r.tab === 'pending' && (
          <>
            <Pressable style={styles.range} onPress={() => setRangeFor(e.id)} accessibilityRole="button" accessibilityLabel="Open the search range">
              <Text style={[styles.rangeText, styles.flex1]}>📍 සෙවුම් පරාසය · {(() => { const k = e.radiusKm ?? (ringKm(e.ring) === Infinity ? 'all' : ringKm(e.ring)); return k === 'all' ? 'මුළු ලංකාව' : `${k} km`; })()}</Text>
              <Text style={styles.link}>වෙනස් කරන්න ›</Text>
            </Pressable>
            <Pressable style={styles.summaryPill} onPress={() => setSummaryFor(e.id)} accessibilityRole="button" accessibilityLabel="View or edit the request">
              <Text style={styles.summaryIcon}>✎</Text>
              <Text style={styles.summaryText} numberOfLines={1}>සාරාංශය බලන්න / සංස්කරණය</Text>
            </Pressable>
            <View style={styles.corner}>
              <Pressable onPress={() => setDeleteFor(e.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete this request">
                <Text style={styles.cancelText}>🗑️ මකන්න</Text>
              </Pressable>
              <Pressable onPress={() => setDetailFor(e.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Request details">
                <Text style={styles.link}>විස්තර ›</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    );
  };

  const empty = {
    received: { icon: '📥', title: 'තවම පිළිතුරු ලැබී නැත', text: 'වෙළඳසැල් පිළිතුරු දෙන තෙක් ඔබේ ඉල්ලීම Pending හි ඇත.' },
    pending: { icon: '⏱️', title: 'රැඳී සිටින ඉල්ලීම් නැත', text: 'පිළිතුරු ලැබුණු ඉල්ලීම් Received හි ඇත.' },
    expired: { icon: '✅', title: 'කල් ඉකුත් වූ ඉල්ලීම් නැත', text: 'කල් ඉකුත් වූ හෝ අවලංගු කළ ඉල්ලීම් මෙහි පෙන්වනු ඇත.' },
  }[tab];

  if (rows.length === 0) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.pageBody} showsVerticalScrollIndicator={false}>
      <View style={styles.emptyCard}>
        <View style={styles.emptyDisc}>
          <Text style={styles.emptyIcon}>📨</Text>
        </View>
        <Text style={styles.emptyTitle}>ඉල්ලීම් නැත</Text>
        <Text style={styles.emptyText}>කොටසක් සොයා “අසන්න” ඔබන්න. වෙළඳසැල් පිළිතුරු දෙන විට ඒවා මිල අනුව මෙහි පෙන්වයි.</Text>
        <Pressable style={styles.summaryPill} onPress={onAsk} accessibilityRole="button" accessibilityLabel="Ask for a part (empty requests)"><Text style={styles.summaryText} numberOfLines={1}>＋ කොටසක් ඉල්ලන්න</Text></Pressable>
      </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageBody} stickyHeaderIndices={[0]} scrollEventThrottle={16} onScroll={(e) => onScrollY?.(e.nativeEvent.contentOffset.y)} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.band}>
      <View style={[styles.segment, { borderRadius: 12 }]} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = tab === t.id;
          return (
            <Pressable key={t.id} style={[styles.seg, on && styles.segOn, { borderRadius: 12 }]} onPress={() => setTab(t.id)} accessibilityRole="tab" accessibilityLabel={`Requests ${t.id}`} accessibilityState={{ selected: on }}>
              <Text style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>{t.label}</Text>
              <View style={styles.segBadge}>
                <Text style={styles.segBadgeText}>{counts[t.id]}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      </View>
      {tab === 'received' && counts.received > 0 && (
        <View style={styles.chipsStrip}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {SORTS.map((s) => {
            const on = sort === s.id;
            return (
              <Pressable key={s.id} style={[styles.chip, on && styles.chipOn]} onPress={() => setSort(s.id)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Sort ${s.label}`}>
                <SortIcon id={s.id} color={on ? '#ffffff' : MART_FOREST} />
                <Text style={[styles.chipText, on && styles.chipTextOn]} numberOfLines={1}>{s.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        </View>
      )}
      <View style={styles.cards}>
      {shown.length > 0 ? (
        shown.map(requestCard)
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.emptyDisc}>
            <Text style={styles.emptyIcon}>{empty.icon}</Text>
          </View>
          <Text style={styles.emptyTitle}>{empty.title}</Text>
          <Text style={styles.emptyText}>{empty.text}</Text>
        </View>
      )}
      </View>
      {(() => {
        const of = (id: string | null) => rows.find((x) => x.m.enquiry.id === id)?.m;
        const rm = of(rangeFor);
        const sm = of(summaryFor);
        const dm = of(deleteFor);
        const sb = sm?.enquiry.briefs[0];
        return (
          <>
            <Sheet visible={!!rm} title="සෙවුම් පරාසය" subtitle="වැඩි දුරක වෙළඳසැල්වලටත් ඉල්ලීම යවන්න" onClose={() => setRangeFor(null)}>
              {([10, 50, 'all'] as const).map((k) => (
                <Pressable key={String(k)} style={styles.range} onPress={() => { if (rm) searchWithin([rm.enquiry.id], k); setRangeFor(null); }} accessibilityRole="button" accessibilityLabel={`Search range ${k}`}>
                  <Text style={[styles.rangeText, styles.flex1]}>{k === 'all' ? 'මුළු ලංකාව' : `${k} km`}</Text>
                </Pressable>
              ))}
            </Sheet>
            <Sheet
              visible={!!sm}
              title="ඉල්ලීමේ සාරාංශය"
              onClose={() => setSummaryFor(null)}
              footer={sm ? (
                <View style={styles.sheetButtons}>
                  <Pressable style={styles.summaryPill} onPress={() => { setEditing(sm); setSummaryFor(null); }} accessibilityRole="button" accessibilityLabel="Edit and send again"><Text style={styles.summaryText} numberOfLines={1}>📝 සංස්කරණය කර නැවත යවන්න</Text></Pressable>
                  <ActionButton label="On Feed එකට දමන්න" icon="📣" variant="ghost" onPress={() => { onWall(sm.enquiry.id); setSummaryFor(null); }} />
                </View>
              ) : undefined}
            >
              {sm && sb && (
                <>
                  {([
                    ['🔩 කොටස', `${sb.name}${sb.qty > 1 ? ` ×${sb.qty}` : ''}`],
                    ['🚗 වාහනය', [sb.vehicle.name, sb.vehicle.plate].filter(Boolean).join(' · ')],
                    ['🏷️ වර්ගය', sb.partType === 'GarageChoice' ? 'ඕනෑම වර්ගයක්' : sb.partType],
                    ['🏪 වෙළඳසැල්', String(sm.askedShopIds.length)],
                  ] as [string, string][]).map(([k, v]) => (
                    <View key={k} style={styles.sumRow}>
                      <Text style={styles.muted}>{k}</Text>
                      <Text style={[styles.sumVal, styles.flex1]}>{v}</Text>
                    </View>
                  ))}
                  {!!sb.note && <Text style={styles.noneTitle}>{sb.note}</Text>}
                </>
              )}
            </Sheet>
            <Sheet
              visible={!!dm}
              noClose
              title="ඉල්ලීම මකන්නද?"
              subtitle={dm?.enquiry.briefs[0].name}
              onClose={() => setDeleteFor(null)}
              footer={
                <View style={styles.sheetButtons}>
                  <ActionButton label="ඔව්, මකන්න" icon="🗑️" variant="sos" onPress={() => { if (dm) onCancel(dm.enquiry.id); setDeleteFor(null); }} />
                  <ActionButton label="තබා ගන්න" variant="ghost" onPress={() => setDeleteFor(null)} />
                </View>
              }
            >
              <Text style={styles.noneTitle}>{'වෙළඳසැල්වලින් තවත් පිළිතුරු නොලැබේ.\nඉල්ලීම Expired හි තිබේ — නැවත යැවිය\u00a0හැක.'}</Text>
            </Sheet>
            <EditPostSheet item={editing} onClose={() => setEditing(null)} />
          </>
        );
      })()}
      {(() => {
        const r = rows.find((x) => x.m.enquiry.id === detailFor);
        if (!r) return null;
        const open = r.tab !== 'expired';
        return (
          <RequestDetailView
            item={r.m}
            now={now}
            have={sortOffers(r.have, 'price')}
            all={offersFor(r.m.enquiry.id)}
            open={open}
            asRows={rowIds.includes(r.m.enquiry.id)}
            onToggleRows={() => toggleRows(r.m.enquiry.id)}
            renderOffer={(o) => (rowIds.includes(r.m.enquiry.id) ? offerRow(r.m, o, r.have, open) : offerCard(r.m, o, r.have, open))}
            onClose={() => setDetailFor(null)}
          />
        );
      })()}
      <Modal visible={!!mapKey} animationType="slide" onRequestClose={() => setMapKey(null)}>
        {!!mapKey && (
          <RequestsMap
            requests={rows.filter((x) => x.tab === 'received').map((x) => ({ key: x.m.enquiry.id, name: x.m.enquiry.briefs[0].name, plate: x.m.enquiry.briefs[0].vehicle.plate, enquiryId: x.m.enquiry.id, offers: x.have }))}
            initialKey={mapKey}
            onClose={() => setMapKey(null)}
            onOpenShop={(id) => {
              setMapKey(null);
              onOpenShop(id);
            }}
          />
        )}
      </Modal>
    </ScrollView>
  );
};

// The owner app's request styles (drawn values), in the OnMart palette.
const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    // The scroller itself is forest, so no light seam can show between the section words and the pinned band when the header folds.
    page: { flex: 1, marginTop: -1, backgroundColor: MART_FOREST },
    pageBody: { flexGrow: 1 },
    cards: { flexGrow: 1, paddingHorizontal: 8, paddingTop: 12, paddingBottom: 190, gap: 12, backgroundColor: pageBg() },
    band: { shadowOpacity: 0, elevation: 0, marginTop: 0, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, backgroundColor: MART_FOREST },
    chipsStrip: { shadowOpacity: 0, elevation: 0, marginTop: 0, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
    segment: { shadowOpacity: 0, elevation: 0, flexDirection: 'row', gap: 4, padding: 2, borderRadius: 26, backgroundColor: '#ffffff' },
    seg: { flexGrow: 1, flexShrink: 1, flexBasis: 0, height: 38, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 22 },
    segOn: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', backgroundColor: MART_FOREST },
    segText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: '#6b7280' },
    segTextOn: { color: '#ffffff' },
    segBadge: { minWidth: 16, height: 16, paddingHorizontal: 3, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_LIME },
    segBadgeText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: MART_FOREST },
    chips: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 16 },
    chip: { height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 18, backgroundColor: Colors.bgDark },
    chipOn: { backgroundColor: MART_FOREST },
    chipIcon: { fontSize: 13 },
    chipText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#ffffff' },
    card: { gap: 12, paddingVertical: 16, paddingHorizontal: 8, borderRadius: 26, borderWidth: 1, borderColor: '#f3f4f6', backgroundColor: '#ffffff', shadowColor: MART_FOREST, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.16, shadowRadius: 22, elevation: 6 },
    views: { flexDirection: 'row', gap: 10, marginRight: 4 },
    viewBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    viewIcon: { fontSize: 19, lineHeight: 22, color: Colors.textMuted },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 22, borderWidth: 1, borderColor: '#dff3c9', backgroundColor: '#ffffff' },
    rowTitle: { fontSize: 14.5, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    rowSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    rowPrice: { minHeight: 48, minWidth: 108, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 24, backgroundColor: MART_FOREST },
    rowPriceLowest: { backgroundColor: '#15803d' },
    rowPriceAdded: { backgroundColor: '#fde68a' },
    rowPriceText: { fontSize: 13.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    rowPriceAction: { fontSize: 11, lineHeight: 16, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    rowPriceTextAdded: { color: '#713f12' },
    headTap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
    picture: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6' },
    pictureIcon: { fontSize: 24 },
    title: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.titleBold, color: Colors.textMain },
    vehicle: { fontSize: 11.5, lineHeight: 17, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginBottom: 2 },
    ended: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(239, 68, 68, 0.1)' },
    endedText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    timeChip: { alignSelf: 'flex-start', marginLeft: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    timeChipUrgent: { backgroundColor: 'rgba(239, 68, 68, 0.14)' },
    timeText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    timeTextUrgent: { color: '#b91c1c' },
    count: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 12 },
    waitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 12 },
    waitDot: { marginTop: 7, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.warning },
    noneTitle: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    muted: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    offer: { borderRadius: 22, borderWidth: 1, borderColor: '#dff3c9', backgroundColor: '#ffffff', shadowColor: MART_FOREST, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 18, elevation: 8 },
    offerLowest: { borderColor: '#a7f3d0', backgroundColor: '#f4fcf8' },
    who: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 },
    avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_FOREST },
    avatarText: { fontSize: 15, fontFamily: FONTS.titleBold, color: '#ffffff' },
    shopName: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    rating: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodyMedium, color: Colors.textMain, marginTop: 1 },
    stars: { color: '#f5a623', letterSpacing: 1 },
    subLine: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, paddingHorizontal: 14 },
    pad: { paddingHorizontal: 14, gap: 4 },
    priceBox: { paddingVertical: 8, paddingHorizontal: 12, marginVertical: 4, borderRadius: 12, backgroundColor: '#f3f4f6' },
    priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    priceLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    price: { fontSize: 22, fontFamily: FONTS.titleBold, color: MART_GREEN },
    priceAsk: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    facts: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    market: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold },
    good: { color: MART_GREEN },
    warnText: { color: Colors.warning },
    warn: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.warning },
    actions: { flexDirection: 'row', gap: 8, marginHorizontal: 8, marginTop: 10, marginBottom: 12 },
    linkAction: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
    linkActionText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: MART_GREEN },
    action: { flex: 1.6, height: 44, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: '#c6e8a6' },
    actionLowest: { backgroundColor: '#bbf7d0' },
    summaryPill: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, borderRadius: 24, backgroundColor: MART_GREEN, borderWidth: 2, borderColor: MART_LIME },
    summaryIcon: { fontSize: 16, color: '#ffffff' },
    summaryText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    actionMainText: { color: MART_FOREST },
    actionDone: { backgroundColor: '#fde68a' },
    actionText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: '#475569' },
    range: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginHorizontal: 4, paddingHorizontal: 12, borderRadius: 12, backgroundColor: Colors.subtleFill },
    rangeText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    resend: { minHeight: 48, marginHorizontal: 4, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: 24, backgroundColor: '#dc2626' },
    sheetButtons: { gap: 8 },
    sumRow: { flexDirection: 'row', gap: 12, paddingVertical: 8 },
    sumVal: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain, textAlign: 'right' },
    corner: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 16, marginRight: 8 },
    link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: MART_GREEN },
    cancelText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    waitingBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#c6e8a6', backgroundColor: '#f0f9ff' },
    waitingBadgeText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: MART_GREEN },
    emptyCard: { alignItems: 'center', gap: 10, padding: 24, borderRadius: 26, backgroundColor: '#ffffff' },
    emptyDisc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6' },
    emptyIcon: { fontSize: 28 },
    emptyTitle: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    emptyText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
  }),
);
