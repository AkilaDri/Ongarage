import { FeedPostSheet } from './FeedPostSheet';
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { ActionButton, ago, hoursText, requestHours, cheapestMix, Colors, countdown, DEFAULT_COMMISSION_PERCENT, directionsUrl, LkPlate, martShop, mixSavings, money, partCategoryOfBrief, PurchaseCode, ReferralBadge, referralDisclosureOf, ringKm, shopCoverage, SwipeCard, type ShopCoverage, type ShopOffer } from '@ongarage/shared';
import { useMart, type MartEnquiry } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { useVehicles } from '../../context/VehiclesContext';
import { Sheet } from '../Sheet';
import { martInk, martSwap } from '../../utils/martInk';
import type { EnquiryPrefill } from './EnquirySheet';
import { PartCategoryIcon } from './PartCategoryGrid';
import { ReachPanel } from './ReachPanel';
import { CartNote, hasIt, kmText, OfferRow, OfferViewButtons, requestStyles as styles, rowTerms, timeLeft, type OfferSort } from './SingleRequestCard';
import { ProfileName } from '../ProfileName';

const HELD = ['reserved', 'ready', 'dispatched', 'arrived', 'bought'];

/**
 * A request for several parts, laid out like the single-part one: the parts and where each stands, then one offer card per shop with a price line for each part it has and their
 * total (which says when it covers only some parts), and the cheapest mix above them when it beats buying from one shop. Reserved parts keep their codes on the card.
 */
export const BasketRequestCard: React.FC<{
  items: MartEnquiry[];
  now: number;
  sort: OfferSort;
  /** The ☰ view: one row per shop. */
  rows?: boolean;
  /** Received draws each request as Bids draws a job: no box, and a thick grey band before every one after the first. */
  band?: 'first' | 'next';
  onOpenShop: (shopId: string) => void;
  onChat: (offer: ShopOffer) => void;
  onWindow?: (open: boolean) => void;
  onEdit: (prefill: EnquiryPrefill) => void;
  onResent: (wallOnly: boolean) => void;
  /** Opens the request's details (a full-screen view). */
  onOpenDetails: () => void;
  /** Opens the screen's cart (the bar pinned at the bottom of Requests does the same). */
  onOpenCart: () => void;
  /** With both, a request that has offers shows its rows and map icons. */
  onToggleRows?: () => void;
  onOpenMap?: () => void;
}> = ({ items: unordered, now, sort, onOpenShop, onChat, onWindow, onEdit, onResent, onOpenDetails, onOpenCart, rows, band, onToggleRows, onOpenMap }) => {
  const { offers, purchases, cart, addToCart, removeFromCart, askShops, searchWithin, cancelEnquiry, createBatch } = useMart();
  const [posting, setPosting] = useState<MartEnquiry | null>(null);
  // In the order the parts were asked (the list of requests holds the newest first).
  const items = [...unordered].sort((a, b) => (a.enquiry.batchIndex ?? 0) - (b.enquiry.batchIndex ?? 0));
  const user = useUserLocation();
  const { vehicles } = useVehicles();
  const [shopId, setShopId] = useState<string | null>(null);
  const [codeKey, setCodeKey] = useState<string | null>(null);
  const [rangeOpen, setRangeOpen] = useState(false);
  const [summary, setSummary] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Which of the open parts the owner is cancelling: with several, he picks them, and the others stay (to buy, or to keep waiting for).
  const [drop, setDrop] = useState<string[]>([]);

  const windowOpen = !!shopId || !!codeKey || rangeOpen || summary || deleting;
  const tell = useRef(onWindow);
  tell.current = onWindow;
  useEffect(() => {
    if (!windowOpen) return;
    tell.current?.(true);
    return () => tell.current?.(false);
  }, [windowOpen]);

  const first = items[0].enquiry;
  const vehicle = first.briefs[0].vehicle;
  const title = first.batchTitle || `කොටස් ${items.length} ක ඉල්ලීම`;
  const ids = items.map((m) => m.enquiry.id);
  const mine = offers.filter((o) => ids.includes(o.enquiryId));
  const openItems = items.filter((m) => m.enquiry.status === 'open' && m.enquiry.quoteUntil > now);
  const openIds = openItems.map((m) => m.enquiry.id);
  const briefOf = (id: string) => items.find((m) => m.enquiry.id === id)!.enquiry.briefs[0];
  const nameOf = (id: string) => briefOf(id).name;
  const have = (id: string) => mine.filter((o) => o.enquiryId === id && hasIt(o));
  const offerAt = (shop: string, id: string) => mine.find((o) => o.shop.id === shop && o.enquiryId === id && hasIt(o));

  const isOpen = openItems.length > 0;
  const several = openItems.length > 1;
  // One open part is cancelled as before; with several, only the ticked ones.
  const dropNow = several ? drop.filter((id) => openIds.includes(id)) : openIds;
  const taken = items.filter((m) => m.enquiry.status === 'reserved' || m.enquiry.status === 'bought');
  const isPending = isOpen && taken.length === 0 && openIds.every((id) => !have(id).length);
  const isExpired = !isOpen && taken.length === 0;

  // The shops with some of the parts still wanted, in the chosen order; more parts first whenever the choice ties (and always for price, so a small total never hides missing parts).
  const covers = shopCoverage(openIds, mine).filter((c) => c.have.length > 0);
  const shopOf = (id: string) => mine.find((o) => o.shop.id === id)!.shop;
  const offersOf = (c: ShopCoverage) => c.have.map((id) => offerAt(c.shopId, id)!);
  const readyIn = (c: ShopCoverage) => Math.max(...offersOf(c).map((o) => o.readyInMin));
  const total = (c: ShopCoverage) => (c.total ? c.total : Number.MAX_SAFE_INTEGER);
  const listed = [...covers].sort((a, b) => {
    const by = sort === 'rating' ? shopOf(b.shopId).rating - shopOf(a.shopId).rating : sort === 'near' ? shopOf(a.shopId).distanceKm - shopOf(b.shopId).distanceKm : sort === 'fast' ? readyIn(a) - readyIn(b) : 0;
    return by || b.have.length - a.have.length || total(a) - total(b);
  });
  const most = Math.max(0, ...covers.map((c) => c.have.length));
  // "Cheapest" is only said between shops that have the same, largest number of parts, with every price known.
  const comparable = covers.filter((c) => c.have.length === most && !c.unpriced);
  const lowestShop = comparable.length > 1 ? [...comparable].sort((a, b) => a.total - b.total)[0].shopId : undefined;

  const mix = cheapestMix(openIds, mine);
  const saving = mixSavings(covers, mix);
  const showMix = openIds.length > 1 && mix.shops > 1 && (saving > 0 || !covers.some((c) => c.complete));
  const mixOffers = mix.picks.map((p) => offerAt(p.offer.shop.id, p.enquiryId)!);

  const myCart = cart.filter((l) => ids.includes(l.enquiryId));

  const asked = [...new Set(items.flatMap((m) => m.askedShopIds))];
  const answered = new Set(mine.map((o) => o.shop.id));
  // Parts nobody has and nobody is still looking for.
  const unfound = openItems.filter((m) => !m.searching && !have(m.enquiry.id).length && !mine.some((o) => o.enquiryId === m.enquiry.id && o.reply === 'check'));
  const ranged = openItems.filter((m) => m.enquiry.audience !== 'wall' && !m.onlyShopIds?.length);
  const live = ranged[0]?.enquiry;
  const currentKm: number | 'all' = !live ? 10 : live.radiusKm ?? (ringKm(live.ring) === Infinity ? 'all' : ringKm(live.ring));
  const kmLabel = currentKm === 'all' ? 'මුළු ලංකාව' : `${currentKm} km`;
  const wide = currentKm === 'all';
  const wallable = wide ? unfound.filter((m) => m.enquiry.audience === 'shops') : [];
  const range: Record<string, 'good' | 'bad' | 'look' | 'wait'> = {};
  for (const id of asked) {
    const o = mine.filter((x) => x.shop.id === id);
    range[id] = !o.length ? 'wait' : o.some(hasIt) ? 'good' : o.some((x) => x.reply === 'check') ? 'look' : 'bad';
  }

  // Reserved and bought parts, shop by shop (one code for the parts reserved together).
  const held = purchases.filter((p) => ids.includes(p.purchase.enquiryId ?? '') && HELD.includes(p.stage));
  const heldGroups = [...new Set(held.map((p) => p.purchase.groupId ?? p.purchase.id))].map((key) => {
    const rows = held.filter((p) => (p.purchase.groupId ?? p.purchase.id) === key);
    const code = rows.find((p) => p.purchase.fulfilment === 'pickup' && (p.stage === 'reserved' || p.stage === 'ready'))?.purchase.code;
    return { key, rows, code, shop: rows[0].offer.shop };
  });

  const left = Math.min(...(openItems.length ? openItems : items).map((m) => m.enquiry.quoteUntil)) - now;
  const urgent = left < 3600000;
  const created = Math.min(...items.map((m) => m.enquiry.createdAt));
  const validHours = requestHours(first.createdAt, first.quoteUntil);
  const validDays = validHours / 24;

  const mark = (m: MartEnquiry) => {
    const s = m.enquiry.status;
    const n = have(m.enquiry.id).length;
    if (s === 'bought') return { icon: '✓', text: 'මිලදී ගත්තා', tone: 'good' as const };
    if (s === 'reserved') return { icon: '🔒', text: 'වෙන් කළා', tone: 'good' as const };
    if (s !== 'open' || m.enquiry.quoteUntil <= now) return { icon: '✕', text: s === 'cancelled' ? 'අවලංගු කළා' : 'කල් ඉකුත් විය', tone: 'bad' as const };
    if (n) return { icon: '✓', text: `වෙළඳසැල් ${n}ක ළඟ ඇත`, tone: 'good' as const };
    if (unfound.includes(m)) return { icon: '✕', text: 'කිසිදු වෙළඳසැලක නැත', tone: 'bad' as const };
    return { icon: '⏳', text: 'පිළිතුරු බලාපොරොත්තුවෙන්', tone: 'wait' as const };
  };

  const edit = () => {
    setSummary(false);
    const briefs = items.map((m) => m.enquiry.briefs[0]);
    const last = items[items.length - 1];
    onEdit({
      brief: briefs[briefs.length - 1],
      more: briefs.slice(0, -1),
      batchTitle: first.batchTitle,
      vehicleId: vehicles.find((v) => v.plate === vehicle.plate)?.id,
      audience: last.enquiry.audience,
      ring: first.ring,
      days: validDays,
      onlyShopIds: last.onlyShopIds,
      shopName: last.onlyShopIds?.length ? martShop(last.onlyShopIds[0])?.name : undefined,
      replaces: ids,
    });
  };
  const sendAgain = () => {
    setSummary(false);
    createBatch(
      items.map((m) => {
        const { id: _id, ...brief } = m.enquiry.briefs[0];
        return { brief, audience: m.enquiry.audience, ring: m.enquiry.ring, onlyShopIds: m.onlyShopIds, validDays, jobRef: m.enquiry.jobRef, replaces: ids };
      }),
      first.batchTitle,
    );
    onResent(items.every((m) => m.enquiry.audience === 'wall'));
  };

  const directions = (id: string) => {
    const shop = martShop(id);
    if (shop) void Linking.openURL(directionsUrl(shop.coords, user.coords));
  };

  const shopCard = (c: ShopCoverage, inSheet = false) => {
    const shop = shopOf(c.shopId);
    const list = offersOf(c);
    const offerIds = list.map((o) => o.id);
    const inCart = offerIds.filter((id) => myCart.some((l) => l.offerId === id)).length;
    const all = inCart === offerIds.length;
    const lowest = lowestShop === c.shopId;
    const referrer = items.find((m) => m.enquiry.jobRef?.recommendedShopIds.includes(c.shopId))?.enquiry.jobRef?.garage.name;
    const notAsked = c.missing.filter((id) => !items.find((m) => m.enquiry.id === id)?.askedShopIds.includes(c.shopId));
    return (
      <SwipeCard key={c.shopId} style={[styles.offer, lowest && styles.offerLowest]} onOpen={() => setShopId(c.shopId)}>
        <View accessibilityLabel={inSheet ? undefined : `Quotation ${c.shopName}`}>
          <View style={styles.who}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{c.shopName.charAt(0)}</Text>
            </View>
            <View style={styles.flex1}>
              <ProfileName shop={c.shopName}  style={styles.shopName} numberOfLines={2}>
                {c.shopName}
              </ProfileName>
              <Text style={styles.rating} numberOfLines={1}>
                <Text style={styles.stars}>{'★'.repeat(Math.round(shop.rating))}{'☆'.repeat(5 - Math.round(shop.rating))}</Text> {shop.rating.toFixed(1)}
              </Text>
            </View>
            <View style={[styles.has, c.complete && styles.hasAll]}>
              <Text style={[styles.hasText, c.complete && styles.hasAllText]}>
                ඇත {c.have.length}/{openIds.length}
              </Text>
            </View>
          </View>
          {lowest && <Text style={styles.subLine}>💰 කොටස් {most}ට අඩුම මිල</Text>}
          <View style={styles.pad}>
            <View style={styles.priceBox}>
              {c.have.map((id) => {
                const o = offerAt(c.shopId, id)!;
                const picked = myCart.some((l) => l.offerId === o.id);
                return (
                  <View key={id} style={styles.billRow}>
                    <View style={styles.flex1}>
                      <Text style={styles.rowName} numberOfLines={2}>
                        {nameOf(id)}
                        {o.qty > 1 ? ` ×${o.qty}` : ''}
                      </Text>
                      <Text style={styles.billSub}>
                        {o.partType}
                        {o.brand ? ` · ${o.brand}` : ''} · 🛡️ {o.warrantyMonths ? `මාස ${o.warrantyMonths}` : 'නැත'}
                      </Text>
                      <Text style={[styles.billSub, o.fitmentConfirmed ? styles.good : styles.warnText]}>{o.fitmentConfirmed ? '✓ ගැළපීම තහවුරුයි' : 'ගැළපීම තහවුරු නැත'}</Text>
                      {o.qty < briefOf(id).qty && <Text style={styles.warn}>⚠ ඉල්ලූ {briefOf(id).qty} න් ඇත්තේ {o.qty} ක් පමණි</Text>}
                    </View>
                    <Text style={styles.billPrice}>{o.total ? money(o.total) : 'කවුන්ටරයේදී'}</Text>
                    {inSheet && (
                      <Pressable style={[styles.pick, picked && styles.actionDone]} onPress={() => (picked ? removeFromCart(id) : addToCart([o.id], { silent: true }))} accessibilityRole="button" accessibilityState={{ selected: picked }} accessibilityLabel={`${picked ? 'Unpick' : 'Pick'} ${nameOf(id)}`}>
                        <Text style={styles.actionText}>{picked ? '✓' : '＋'}</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
              <View style={styles.rule} />
              <View style={styles.priceRow}>
                <Text style={[styles.priceLabel, styles.flex1]}>{c.complete ? 'මුළු එකතුව' : `කොටස් ${c.have.length}ට පමණයි`}</Text>
                {c.total ? <Text style={styles.price}>{money(c.total)}{c.unpriced ? ' +' : ''}</Text> : <Text style={styles.priceAsk}>කවුන්ටරයේදී</Text>}
              </View>
            </View>
            {!c.complete && <Text style={styles.muted}>නැත: {c.missing.map(nameOf).join(', ')}</Text>}
            <Text style={styles.muted}>
              ⏱️ මිනි. {readyIn(c)} · 📍 {kmText(shop.distanceKm)} km
            </Text>
            {!!referrer && (
              <>
                <ReferralBadge garageName={referrer} />
                <Text style={styles.muted}>{referralDisclosureOf(referrer, martShop(c.shopId))}</Text>
              </>
            )}
            {notAsked.length > 0 && (
              <Pressable style={styles.askRest} onPress={() => notAsked.forEach((id) => askShops(id, [c.shopId]))} accessibilityRole="button" accessibilityLabel={`Ask ${c.shopName} for the rest`}>
                <Text style={styles.link}>ඉතිරි කොටස් {notAsked.length}ත් අසන්න ›</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.actions}>
            {!inSheet && (
              <Pressable style={styles.linkAction} onPress={() => setShopId(c.shopId)} accessibilityLabel={`Offer from ${c.shopName}`}>
                <Text style={styles.linkActionText}>විස්තර ›</Text>
              </Pressable>
            )}
            <Pressable style={styles.linkAction} onPress={() => directions(c.shopId)} accessibilityLabel={`Directions to ${c.shopName}`}>
              <Text style={styles.linkActionText}>🗺️ දිශාවන්</Text>
            </Pressable>
            <Pressable
              style={[styles.action, styles.actionMain, styles.acceptOnly, lowest && styles.actionLowest, all && styles.actionDone]}
              onPress={() => (all ? onOpenCart() : addToCart(offerIds, { silent: true }))}
              accessibilityRole="button"
              accessibilityState={{ selected: all }}
              accessibilityLabel={all ? `Confirm from ${c.shopName}` : `Add ${c.shopName} parts to the cart`}
            >
              <Text style={[styles.actionText, styles.actionMainText]} numberOfLines={1}>
                {all ? 'තහවුරු කරන්න ›' : 'Cart එකට දමන්න'}
              </Text>
            </Pressable>
          </View>
          {all && <CartNote onRemove={() => c.have.forEach(removeFromCart)} name={c.shopName} />}
        </View>
      </SwipeCard>
    );
  };

  const shopRow = (c: ShopCoverage) => {
    const offerIds = offersOf(c).map((o) => o.id);
    const added = offerIds.every((id) => myCart.some((l) => l.offerId === id));
    const unfit = offersOf(c).filter((o) => !o.fitmentConfirmed).length;
    const referred = items.some((m) => m.enquiry.jobRef?.recommendedShopIds.includes(c.shopId));
    const warn = [unfit ? `ගැළපීම තහවුරු නැති කොටස් ${unfit}` : '', referred ? '🤝 ගරාජ් නිර්දේශයකි' : ''].filter(Boolean).join(' · ');
    return (
      <OfferRow
        key={c.shopId}
        name={c.shopName}
        sub={`★ ${shopOf(c.shopId).rating.toFixed(1)} · ${kmText(shopOf(c.shopId).distanceKm)} km · ඇත ${c.have.length}/${openIds.length}`}
        terms={rowTerms(offersOf(c))}
        warn={warn}
        price={c.total ? `${money(c.total)}${c.unpriced ? ' +' : ''}` : 'කවුන්ටරයේදී'}
        action={`＋ කොටස් ${c.have.length}`}
        added={added}
        lowest={lowestShop === c.shopId}
        onDetails={() => setShopId(c.shopId)}
        onToggle={() => (added ? onOpenCart() : addToCart(offerIds, { silent: true }))}
        a11y={`Row cart ${c.shopName}`}
      />
    );
  };

  const viewedShop = covers.find((c) => c.shopId === shopId);
  const code = heldGroups.find((g) => g.key === codeKey);
  const category = partCategoryOfBrief(first.briefs[0]);

  return (
    <View style={[styles.card, band && styles.post, band === 'next' && styles.postSep]} accessibilityLabel="Request">
      <View style={styles.head}>
        <View style={styles.picture}>
          <PartCategoryIcon id={category?.id ?? ''} vehicleType={vehicle.type} />
        </View>
        <View style={styles.flex1}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.vehicle} numberOfLines={1}>
            {vehicle.name}
          </Text>
          <LkPlate plate={vehicle.plate} small />
        </View>
        {isPending && (
          <View style={styles.waitingBadge} accessibilityLabel="Time left for offers">
            <Text style={styles.waitingBadgeText}>⏱️ {left >= 86400000 ? timeLeft(left) : countdown(left)}</Text>
          </View>
        )}
        {isExpired && (
          <View style={styles.ended}>
            <Text style={styles.endedText}>{items.every((m) => m.enquiry.status === 'cancelled') ? 'අවලංගු කළා' : 'කල් ඉකුත් විය'}</Text>
          </View>
        )}
        {covers.length > 0 && onToggleRows && onOpenMap && <OfferViewButtons rows={rows} onToggleRows={onToggleRows} onOpenMap={onOpenMap} />}
      </View>

      {isOpen && !isPending && (
        <View style={[styles.timeChip, urgent && styles.timeChipUrgent]} accessibilityLabel="Time left for offers">
          <Text style={[styles.timeText, urgent && styles.timeTextUrgent]}>⏱️ {timeLeft(left)} ඉතිරියි</Text>
        </View>
      )}

      {/* Each part and where it stands; touching one opens its details and who has it. */}
      <View style={[styles.parts, rows && listed.length > 0 && styles.hidden]}>
        {items.map((m) => {
          const k = mark(m);
          const b = m.enquiry.briefs[0];
          return (
            <Pressable key={m.enquiry.id} style={styles.shopRow} onPress={onOpenDetails} accessibilityLabel={`Part ${b.name}`}>
              <Text style={[styles.mark, k.tone === 'good' && styles.good, k.tone === 'bad' && styles.bad]}>{k.icon}</Text>
              <View style={styles.flex1}>
                <Text style={styles.rowName} numberOfLines={1}>
                  {b.name}
                  {b.qty > 1 ? ` ×${b.qty}` : ''}
                  {m.enquiry.audience !== 'shops' ? ' 📣' : ''}
                </Text>
                {!isExpired && <Text style={styles.billSub}>{k.text}</Text>}
              </View>
              <Text style={styles.link}>›</Text>
            </Pressable>
          );
        })}
      </View>

      {heldGroups.length > 0 && (
        <View style={styles.none} accessibilityLabel="Reserved parts">
          <Text style={styles.noneTitle}>🔒 වෙන් කළ වෙළඳසැල්</Text>
          {heldGroups.map((g) => (
            <View key={g.key} style={styles.heldRow}>
              <ProfileName shop={g.shop.id}  style={styles.rowName}>{g.shop.name}</ProfileName>
              <Text style={styles.billSub}>{g.rows.map((p) => p.brief.name).join(', ')}</Text>
              <View style={styles.heldButtons}>
                {!!g.code && (
                  <Pressable style={styles.action} onPress={() => setCodeKey(g.key)} accessibilityLabel={`QR ${g.shop.name}`}>
                    <Text style={styles.actionText}>📱 කේතය</Text>
                  </Pressable>
                )}
                <Pressable style={styles.action} onPress={() => directions(g.shop.id)} accessibilityLabel={`Open the way to ${g.shop.name}`}>
                  <Text style={styles.actionText}>🗺️ දිශාවන්</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}

      {isOpen && listed.length > 0 && (
        <Text style={styles.count} accessibilityRole="header">
          {taken.length ? `ඉතිරි කොටස් ${openIds.length} · ` : ''}වෙළඳසැල් {listed.length}ක ළඟ ඇත{'\u00a0·\u00a0තෝරන්න'}
        </Text>
      )}
      {isOpen && listed.length === 0 && unfound.length < openItems.length && (
        <View style={styles.waitRow}>
          <View style={styles.waitDot} />
          <View style={styles.flex1}>
            <Text style={styles.noneTitle}>පිළිතුරු එනතෙක් රැඳී සිටී</Text>
            <Text style={styles.muted}>{asked.length ? `වෙළඳසැල් ${asked.length} · පිළිතුරු ${answered.size} · ` : ''}{ago(now - created)}</Text>
          </View>
        </View>
      )}

      {showMix && (
        <View style={styles.mix} accessibilityLabel="Cheapest for every part">
          <Text style={styles.noneTitle}>💰 {mix.complete ? 'හැම කොටසකටම අඩුම මිල' : `කොටස් ${mix.picks.length}කට අඩුම මිල`}</Text>
          <Text style={styles.muted}>
            වෙළඳසැල් {mix.shops}කට යා යුතුයි{saving ? ` · එක තැනකින් ගන්නවාට වඩා ${money(saving)} අඩුයි` : ''}
          </Text>
          {mixOffers.map((o) => (
            <View key={o.id} style={styles.billRow}>
              <View style={styles.flex1}>
                <Text style={styles.rowName} numberOfLines={2}>{nameOf(o.enquiryId)}{o.qty > 1 ? ` ×${o.qty}` : ''}</Text>
                <Text style={styles.billSub} numberOfLines={1}>{o.shop.name} · {o.partType}</Text>
                <Text style={[styles.billSub, o.fitmentConfirmed ? styles.good : styles.warnText]}>{o.fitmentConfirmed ? '✓ ගැළපීම තහවුරුයි' : 'ගැළපීම තහවුරු නැත'}</Text>
              </View>
              <Text style={styles.billPrice}>{o.total ? money(o.total) : 'කවුන්ටරයේදී'}</Text>
            </View>
          ))}
          <View style={styles.rule} />
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, styles.flex1]}>{mix.complete ? 'මුළු එකතුව' : `කොටස් ${mix.picks.length}ට පමණයි`}</Text>
            <Text style={styles.price}>{mix.total ? money(mix.total) : 'කවුන්ටරයේදී'}{mix.total && mixOffers.some((o) => !o.total) ? ' +' : ''}</Text>
          </View>
          <ActionButton label="Cart එකට දමන්න" icon="🛒" variant="ghost" compact onPress={() => addToCart(mixOffers.map((o) => o.id), { cheapest: true, silent: true })} />
        </View>
      )}

      {listed.map((c) => (rows ? shopRow(c) : shopCard(c)))}

      {isOpen && unfound.length > 0 && (
        <View style={styles.none}>
          <Text style={styles.noneTitle}>නැති කොටස් {unfound.length} · {unfound.map((m) => m.enquiry.briefs[0].name).join(', ')}</Text>
          {ranged.some((m) => m.enquiry.ring !== 'nationwide') && <ActionButton label="සෙවුම් පරාසය විශාල කරන්න" icon="🔭" variant="primary" compact onPress={() => setRangeOpen(true)} />}
          {wallable.map((m) => (
            <ActionButton key={m.enquiry.id} label={`${m.enquiry.briefs[0].name} · On Feed එකට`} icon="📣" variant="ghost" compact onPress={() => setPosting(m)} />
          ))}
          <FeedPostSheet visible={!!posting} request={posting} onClose={() => setPosting(null)} />
        </View>
      )}

      {isOpen && ranged.length > 0 && !(rows && listed.length > 0) && (
        <Pressable style={styles.range} onPress={() => setRangeOpen(true)} accessibilityRole="button" accessibilityLabel="Open the search range">
          <Text style={[styles.rangeText, styles.flex1]}>📍 සෙවුම් පරාසය · {kmLabel}</Text>
          <Text style={styles.link}>වෙනස් කරන්න ›</Text>
        </Pressable>
      )}

      {isPending && <ActionButton label="සාරාංශය බලන්න / සංස්කරණය" icon="📝" variant={unfound.length ? 'ghost' : 'primary'} onPress={() => setSummary(true)} />}
      {isExpired && <ActionButton label="නැවත යවන්න" icon="🔁" variant="sos" onPress={() => setSummary(true)} />}
      <View style={styles.corner}>
        {isOpen && (
          <Pressable onPress={() => { setDrop([]); setDeleting(true); }} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete this request">
            <Text style={styles.cancelText}>{taken.length ? 'ඉතිරිය අවලංගු කරන්න' : several ? '🗑️ කොටස් මකන්න' : '🗑️ මකන්න'}</Text>
          </Pressable>
        )}
        <Pressable onPress={onOpenDetails} hitSlop={8} accessibilityRole="button" accessibilityLabel="Request details">
          <Text style={styles.link}>විස්තර ›</Text>
        </Pressable>
      </View>

      <Sheet visible={!!viewedShop} title={viewedShop?.shopName ?? ''} subtitle="＋ ඔබා කොටස බැගින් Cart එකට දැමිය හැක" onClose={() => setShopId(null)}>
        {!!viewedShop && (
          <>
            {shopCard(viewedShop, true)}
            <ActionButton label={`අමතන්න · ${shopOf(viewedShop.shopId).phone}`} icon="📞" variant="ghost" compact onPress={() => void Linking.openURL(`tel:${shopOf(viewedShop.shopId).phone.replace(/\s/g, '')}`)} />
            <ActionButton label="වෙළඳසැලෙන් අසන්න" icon="💬" variant="ghost" compact onPress={() => { const o = offersOf(viewedShop)[0]; setShopId(null); onChat(o); }} />
            <ActionButton label="වෙළඳසැල බලන්න" icon="🏪" variant="ghost" compact onPress={() => { const id = viewedShop.shopId; setShopId(null); onOpenShop(id); }} />
          </>
        )}
      </Sheet>

      <Sheet visible={!!code} title={code?.shop.name ?? ''} subtitle="කවුන්ටරයේදී මේ කේතය පෙන්වන්න" onClose={() => setCodeKey(null)}>
        {!!code?.code && (
          <View style={styles.code}>
            <PurchaseCode code={code.code} size={190} />
            <Text style={styles.heading}>{code.code.slice(0, 3)} {code.code.slice(3)}</Text>
            <Text style={styles.muted}>{code.rows.map((p) => p.brief.name).join(', ')}</Text>
          </View>
        )}
      </Sheet>

      <Sheet visible={rangeOpen} title="සෙවුම් පරාසය" subtitle="රවුම ඔබට ඕන තරමට වෙනස් කර සොයන්න" onClose={() => setRangeOpen(false)}>
        <ReachPanel
          coords={(live ?? first).coords}
          status={range}
          current={currentKm}
          searchCount={unfound.filter((m) => ranged.includes(m)).length}
          onApply={(to) => {
            searchWithin(unfound.filter((m) => ranged.includes(m)).map((m) => m.enquiry.id), to);
            setRangeOpen(false);
          }}
        />
      </Sheet>

      <Sheet
        visible={summary}
        title={isExpired ? 'නැවත යවන්න' : 'ඉල්ලීමේ සාරාංශය'}
        subtitle={isExpired ? 'ඔබ යැවූ ඉල්ලීම' : 'වෙනස් කර යැවූ විට නව ඉල්ලීම මෙය වෙනුවට යයි'}
        onClose={() => setSummary(false)}
        footer={
          <View style={styles.buttons}>
            {isExpired && <ActionButton label="නැවත යවන්න" icon="🔁" variant="sos" onPress={sendAgain} />}
            <ActionButton label={isExpired ? 'සංස්කරණය කර යවන්න' : 'සංස්කරණය කර නැවත යවන්න'} icon="📝" variant={isExpired ? 'ghost' : 'primary'} onPress={edit} />
          </View>
        }
      >
        {items.map((m) => (
          <View key={m.enquiry.id} style={styles.shopRow}>
            <Text style={[styles.rowName, styles.flex1]}>{m.enquiry.briefs[0].name}</Text>
            <Text style={styles.muted}>×{m.enquiry.briefs[0].qty}</Text>
          </View>
        ))}
        <Text style={styles.facts}>🚗 {vehicle.name} · {vehicle.plate}</Text>
        <Text style={styles.facts}>⏱️ ඉල්ලීම් කාලය {hoursText(validHours)}</Text>
      </Sheet>

      <Sheet
        visible={deleting}
        noClose
        title={several ? 'ඉවත් කරන කොටස් තෝරන්න' : taken.length ? 'ඉතිරි කොටස් අවලංගු කරන්නද?' : 'ඉල්ලීම මකන්නද?'}
        subtitle={title}
        onClose={() => setDeleting(false)}
        footer={
          <View style={styles.buttons}>
            <ActionButton
              label={several ? (dropNow.length === openIds.length ? 'ඔව්, සියල්ල මකන්න' : `ඔව්, කොටස් ${dropNow.length} ඉවත් කරන්න`) : taken.length ? 'ඔව්, අවලංගු කරන්න' : 'ඔව්, මකන්න'}
              icon="🗑️"
              variant="sos"
              disabled={!dropNow.length}
              onPress={() => { setDeleting(false); dropNow.forEach(cancelEnquiry); }}
            />
            <ActionButton label="තබා ගන්න" variant="ghost" onPress={() => setDeleting(false)} />
          </View>
        }
      >
        {several && (
          <>
            {openItems.map((m) => {
              const on = drop.includes(m.enquiry.id);
              return (
                <Pressable key={m.enquiry.id} style={[styles.shopRow, on && { backgroundColor: martSwap('#dde9fc'), borderRadius: 12 }]} onPress={() => setDrop((d) => (on ? d.filter((x) => x !== m.enquiry.id) : [...d, m.enquiry.id]))} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Cancel part ${m.enquiry.briefs[0].name}`}>
                  <Text style={styles.rowName}>{on ? '☑' : '☐'}</Text>
                  <Text style={[styles.rowName, styles.flex1]}>{m.enquiry.briefs[0].name}</Text>
                  <Text style={styles.muted}>×{m.enquiry.briefs[0].qty}</Text>
                </Pressable>
              );
            })}
            <Pressable onPress={() => setDrop(drop.length === openIds.length ? [] : openIds)} hitSlop={8} accessibilityLabel="Select all parts">
              <Text style={[styles.cancelText, { color: martInk() }]}>{drop.length === openIds.length ? 'තේරීම් ඉවත් කරන්න' : 'සියල්ල තෝරන්න'}</Text>
            </Pressable>
          </>
        )}
        <Text style={styles.facts}>
          {several
            ? 'තෝරා නැති කොටස් ඉල්ලීමේ ඒවා ලෙසම පවතී; ඒවාට පිළිතුරු දිගටම ලැබේ. වෙන් කළ කොටස් වෙනස් නොවේ.'
            : taken.length
              ? `තවම වෙන් නොකළ කොටස් ${openIds.length} අවලංගු වේ. වෙන් කළ කොටස් වෙනස් නොවේ.`
              : 'වෙළඳසැල්වලින් තවත් පිළිතුරු නොලැබේ.\nඉල්ලීම Expired හි තිබේ — නැවත යැවිය\u00a0හැක.'}
        </Text>
      </Sheet>
    </View>
  );
};
