import { FeedPostSheet } from './FeedPostSheet';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ActionButton, ago, hoursText, requestHours, checkWindowText, Colors, countdown, dealLabel, DEFAULT_COMMISSION_PERCENT, directionsUrl, FitmentBadge, fitmentLevel, FONTS, getThemeMode, LkPlate, martShop, money, partCategoryOfBrief, PRICE_TAG_LABEL, priceTag, ReferralBadge, referralDisclosureOf, ringKm, SEARCH_RINGS, SwipeCard, themedStyles, type ShopOffer, MoneyText } from '@ongarage/shared';
import { useMart, type MartEnquiry } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { useVehicles } from '../../context/VehiclesContext';
import type { EnquiryPrefill } from './EnquirySheet';
import { Sheet } from '../Sheet';
import { ShopSheet } from './ShopSheet';
import { PartCategoryIcon } from './PartCategoryGrid';
import { ReachPanel } from './ReachPanel';
import { martInk, martSwap } from '../../utils/martInk';
import { ProfileName } from '../ProfileName';

/** A request's own two icons: all its prices as rows, and the shops that sent them on the map. */
export const OfferViewButtons: React.FC<{ rows?: boolean; onToggleRows: () => void; onOpenMap: () => void }> = ({ rows, onToggleRows, onOpenMap }) => {
  // Plain line icons, as they were on the blue header, in the muted ink: they must not compete with the part's name.
  const ink = Colors.textMuted;
  return (
    <View style={requestStyles.views}>
      <Pressable style={requestStyles.viewBtn} hitSlop={6} onPress={onToggleRows} accessibilityRole="button" accessibilityLabel={rows ? 'Show the offers as cards' : 'Show all the offers as rows'}>
        <Text style={[requestStyles.viewIcon, { color: ink }]}>{rows ? '▤' : '☰'}</Text>
      </Pressable>
      <Pressable style={requestStyles.viewBtn} hitSlop={6} onPress={onOpenMap} accessibilityRole="button" accessibilityLabel="Open the map">
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
          <Path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20" />
        </Svg>
      </Pressable>
    </View>
  );
};

export type OfferSort = 'price' | 'rating' | 'near' | 'fast';

export const hasIt = (o: ShopOffer) => o.available && o.reply !== 'check' && o.reply !== 'none';
// A "have it" with no price (asked at the counter) sorts after every priced one.
const priceOf = (o: ShopOffer) => o.total || Number.MAX_SAFE_INTEGER;

/** The offers in the order the owner chose; the price breaks every tie. */
const sortOffers = (offers: ShopOffer[], by: OfferSort) => {
  const key = (o: ShopOffer) => (by === 'rating' ? -o.shop.rating : by === 'near' ? o.shop.distanceKm : by === 'fast' ? o.readyInMin : priceOf(o));
  return [...offers].sort((a, b) => key(a) - key(b) || priceOf(a) - priceOf(b));
};

export const timeLeft = (ms: number) => {
  const days = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return days > 0 ? `දින ${days} ක් පැය ${h}` : h > 0 ? `පැය ${h} ක් ${m} මිනි.` : `මිනි. ${Math.max(1, m)}`;
};

export const kmText = (d: number) => (d < 10 ? d.toFixed(1) : String(Math.round(d)));

/** A row's second line: what the price comes with. */
export const rowTerms = (offers: ShopOffer[]) => {
  const months = offers.map((o) => o.warrantyMonths);
  const low = Math.min(...months);
  const high = Math.max(...months);
  const warranty = !high ? 'වගකීමක් නැත' : `🛡️ මාස ${low === high ? low : `${low}–${high}`}`;
  const delivery = offers.find((o) => o.delivery)?.delivery;
  return `${warranty} · ${delivery ? `🛵 ${delivery.fee ? `+${money(delivery.fee)}` : 'නොමිලේ'}` : '🏪 වෙළඳසැලෙන් පමණි'}`;
};

/**
 * A request for one part, laid out as a job card on Bids: the part and the vehicle, the time left, and every shop that has it as an offer card on the page,
 * with Details, Directions and Add to cart. Everything else (who was asked, the wall post, cancelling) is in the request's details.
 */
export const SingleRequestCard: React.FC<{
  me: MartEnquiry;
  now: number;
  sort: OfferSort;
  /** The ☰ view: one row per shop. */
  rows?: boolean;
  /** Received draws each request as Bids draws a job: no box, and a thick grey band before every one after the first. */
  band?: 'first' | 'next';
  onOpenShop: (shopId: string) => void;
  onChat: (offer: ShopOffer) => void;
  /** Told when one of the card's own windows opens or closes. */
  onWindow?: (open: boolean) => void;
  /** Open the part request form filled with this request; sending replaces it. */
  onEdit: (prefill: EnquiryPrefill) => void;
  /** Told when the request was sent again as it was. */
  onResent: (wallOnly: boolean) => void;
  /** Opens the request's details (a full-screen view). */
  onOpenDetails: () => void;
  /** Opens the screen's cart (the bar pinned at the bottom of Requests does the same). */
  onOpenCart: () => void;
  /** With both, a request that has offers shows its rows and map icons. */
  onToggleRows?: () => void;
  onOpenMap?: () => void;
}> = ({ me, now, sort, onOpenShop, onChat, onWindow, onEdit, onResent, onOpenDetails, onOpenCart, rows, band, onToggleRows, onOpenMap }) => {
  const [posting, setPosting] = useState(false);
  const { offersFor, cart, addToCart, removeFromCart, searchWithin, cancelEnquiry, createEnquiry } = useMart();
  const { vehicles } = useVehicles();
  const [summary, setSummary] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const user = useUserLocation();
  const e = me.enquiry;
  const brief = e.briefs[0];
  const [offerId, setOfferId] = useState<string | null>(null);
  const [rangeOpen, setRangeOpen] = useState(false);

  // While a window of this card is open, the card must stay where it is: moving it would close the window.
  const windowOpen = !!offerId || rangeOpen || summary || deleting;
  const tell = useRef(onWindow);
  tell.current = onWindow;
  useEffect(() => {
    if (!windowOpen) return;
    tell.current?.(true);
    return () => tell.current?.(false);
  }, [windowOpen]);

  const offers = offersFor(e.id);
  const open = e.status === 'open' && e.quoteUntil > now;
  // An ended request has nothing to choose, so its old offers are not drawn (a held card, just reserved, still shows them).
  const have = e.status === 'cancelled' || e.status === 'expired' || (e.status === 'open' && !open) ? [] : sortOffers(offers.filter(hasIt), sort);
  const cheapest = sortOffers(have.filter((o) => o.total), 'price')[0];
  const checking = offers.filter((o) => !o.available && o.reply === 'check');
  const asked = me.askedShopIds;
  const answered = new Set(offers.map((o) => o.shop.id));
  const waiting = asked.filter((id) => !answered.has(id)).length;
  const category = partCategoryOfBrief(brief);
  const onWall = e.audience !== 'shops';
  const currentKm: number | 'all' = e.radiusKm ?? (ringKm(e.ring) === Infinity ? 'all' : ringKm(e.ring));
  const kmLabel = currentKm === 'all' ? 'මුළු ලංකාව' : `${currentKm} km`;
  const hasRange = e.audience !== 'wall' && !me.onlyShopIds?.length;
  // A part nobody has can go to the open wall once the search has reached 100 km.
  const nobody = open && !me.searching && have.length === 0 && checking.length === 0;
  const canPost = open && !onWall && have.length === 0 && currentKm === 'all';
  const myCart = cart.filter((l) => l.enquiryId === e.id);
  const left = e.quoteUntil - now;
  const urgent = left < 3600000;
  const status: Record<string, string> = { reserved: 'වෙන් කළා', bought: 'මිලදී ගත්තා', cancelled: me.found ? '✓ හමුවුණා' : 'අවලංගු කළා', expired: 'කල් ඉකුත් විය' };
  const ended = !open ? status[e.status] ?? status.expired : null;
  const range: Record<string, 'good' | 'bad' | 'look' | 'wait'> = {};
  for (const id of asked) {
    const o = offers.find((x) => x.shop.id === id);
    range[id] = !o ? 'wait' : hasIt(o) ? 'good' : o.reply === 'check' ? 'look' : 'bad';
  }
  const viewed = offers.find((o) => o.id === offerId);
  // Still open with nothing to choose yet: the Pending card.
  const isPending = open && have.length === 0;
  const isExpired = !open && (e.status === 'open' || e.status === 'cancelled' || e.status === 'expired');
  const validHours = requestHours(e.createdAt, e.quoteUntil);
  const validDays = validHours / 24;
  const kindLabel = brief.partType === 'GarageChoice' ? 'ඕනෑම වර්ගයක්' : brief.partType;
  const ringLabel = SEARCH_RINGS.find((r) => r.ring === e.ring)?.label ?? kmLabel;
  const summaryRows: [string, string][] = [
    ['🔩 කොටස', `${brief.name}${brief.qty > 1 ? ` ×${brief.qty}` : ''}`],
    ['🚗 වාහනය', [brief.vehicle.name, brief.vehicle.plate].filter(Boolean).join(' · ')],
    ['🏷️ වර්ගය', kindLabel],
    ['🏪 ලැබෙන්නේ', me.onlyShopIds?.length ? 'තෝරාගත් වෙළඳසැල' : e.audience === 'wall' ? 'On Feed එක' : e.audience === 'both' ? `${ringLabel} සහ On Feed එක` : ringLabel],
    ['⏱️ ඉල්ලීම් කාලය', hoursText(validHours)],
  ];

  const edit = () => {
    setSummary(false);
    onEdit({
      brief,
      vehicleId: vehicles.find((v) => v.plate === brief.vehicle.plate)?.id,
      audience: e.audience,
      ring: e.ring,
      days: validDays,
      onlyShopIds: me.onlyShopIds,
      shopName: me.onlyShopIds?.length ? martShop(me.onlyShopIds[0])?.name : undefined,
      jobRef: e.jobRef,
      replaces: e.id,
    });
  };
  const sendAgain = () => {
    setSummary(false);
    const { id: _id, ...rest } = brief;
    createEnquiry({ brief: rest, audience: e.audience, ring: e.ring, onlyShopIds: me.onlyShopIds, validDays, jobRef: e.jobRef, replaces: e.id });
    onResent(e.audience === 'wall');
  };

  const directions = (shopId: string) => {
    const shop = martShop(shopId);
    if (shop) void Linking.openURL(directionsUrl(shop.coords, user.coords));
  };

  const offerCard = (o: ShopOffer) => {
    const lowest = cheapest?.id === o.id && have.length > 1;
    const inCart = myCart.some((l) => l.offerId === o.id);
    const referred = !!e.jobRef && e.jobRef.recommendedShopIds.includes(o.shop.id);
    return (
      <SwipeCard key={o.id} style={[requestStyles.offer, lowest && requestStyles.offerLowest]} onOpen={() => setOfferId(o.id)}>
        <View style={requestStyles.who}>
          <View style={requestStyles.avatar}>
            <Text style={requestStyles.avatarText}>{o.shop.name.charAt(0)}</Text>
          </View>
          <View style={requestStyles.flex1}>
            <ProfileName shop={o.shop.id} onPress={() => setOfferId(o.id)}  style={requestStyles.shopName} numberOfLines={2}>
              {o.shop.name}
            </ProfileName>
            <Text style={requestStyles.rating} numberOfLines={1}>
              <Text style={requestStyles.stars}>{'★'.repeat(Math.round(o.shop.rating))}{'☆'.repeat(5 - Math.round(o.shop.rating))}</Text> {o.shop.rating.toFixed(1)}
            </Text>
          </View>
        </View>
        <Text style={requestStyles.subLine}>
          {o.partType}
          {o.brand ? ` · ${o.brand}` : ''}
          {lowest ? ' · 💰 අඩුම මිල' : ''}
          {o.dealPercent ? ` · 🏷️ ${dealLabel(o.dealPercent)}` : ''}
        </Text>
        <View style={requestStyles.pad}>
          <View style={requestStyles.priceBox}>
            <View style={requestStyles.priceRow}>
              <Text style={requestStyles.priceLabel}>{o.qty > 1 ? `මිල ×${o.qty}` : 'මිල'}</Text>
              {o.total ? <MoneyText icon style={requestStyles.price}>{money(o.total)}</MoneyText> : <Text style={requestStyles.priceAsk}>කවුන්ටරයේදී</Text>}
            </View>
          </View>
          <Text style={requestStyles.facts}>
            🛡️ {o.warrantyMonths ? `මාස ${o.warrantyMonths} වගකීම` : 'වගකීමක් නැත'} · ⏱️ මිනි. {o.readyInMin}
          </Text>
          {o.delivery && <Text style={requestStyles.muted}>🛵 බෙදාහැරීම {o.delivery.fee ? money(o.delivery.fee) : 'නොමිලේ'} · මිනි. {o.delivery.etaMin}</Text>}
          {o.qty < brief.qty && <Text style={requestStyles.warn}>⚠ ඉල්ලූ {brief.qty} න් ඇත්තේ {o.qty} ක් පමණි</Text>}
          {o.unitPrice > 0 && (
            <Text style={[requestStyles.market, priceTag(brief.name, o.partType, o.unitPrice) === 'high' ? requestStyles.warnText : requestStyles.good]}>{PRICE_TAG_LABEL[priceTag(brief.name, o.partType, o.unitPrice)]}</Text>
          )}
          <FitmentBadge level={fitmentLevel(brief, o.fitmentConfirmed)} />
          {referred && (
            <>
              <ReferralBadge garageName={e.jobRef!.garage.name} />
              <Text style={requestStyles.muted}>{referralDisclosureOf(e.jobRef!.garage.name, martShop(o.shop.id))}</Text>
            </>
          )}
          <Text style={requestStyles.muted}>📍 {kmText(o.shop.distanceKm)} km</Text>
        </View>
        <View style={requestStyles.actions}>
          <Pressable style={requestStyles.linkAction} onPress={() => setOfferId(o.id)} accessibilityLabel={`Offer from ${o.shop.name}`}>
            <Text style={requestStyles.linkActionText}>විස්තර ›</Text>
          </Pressable>
          <Pressable style={requestStyles.linkAction} onPress={() => directions(o.shop.id)} accessibilityLabel={`Directions to ${o.shop.name}`}>
            <Text style={requestStyles.linkActionText}>🗺️ දිශාවන්</Text>
          </Pressable>
          {open && (
            <Pressable
              style={[requestStyles.action, requestStyles.actionMain, requestStyles.acceptOnly, lowest && requestStyles.actionLowest, inCart && requestStyles.actionDone]}
              onPress={() => (inCart ? onOpenCart() : addToCart([o.id], { silent: true }))}
              accessibilityRole="button"
              accessibilityState={{ selected: inCart }}
              accessibilityLabel={inCart ? `Confirm from ${o.shop.name}` : undefined}
            >
              <Text style={[requestStyles.actionText, requestStyles.actionMainText]} numberOfLines={1}>
                {inCart ? 'තහවුරු කරන්න ›' : 'Cart එකට දමන්න'}
              </Text>
            </Pressable>
          )}
        </View>
        {open && inCart && <CartNote onRemove={() => removeFromCart(e.id)} name={o.shop.name} />}
      </SwipeCard>
    );
  };

  return (
    <View style={[requestStyles.card, band && requestStyles.post, band === 'next' && requestStyles.postSep]} accessibilityLabel="Request">
      <View style={requestStyles.headRow}>
      <Pressable style={[requestStyles.head, requestStyles.flex1]} onPress={onOpenDetails} accessibilityLabel={`Part ${brief.name}`}>
        <View style={requestStyles.picture}>
          <PartCategoryIcon id={category?.id ?? ''} vehicleType={brief.vehicle.type} />
        </View>
        <View style={requestStyles.flex1}>
          <Text style={requestStyles.title} numberOfLines={2}>
            {brief.name}
            {brief.qty > 1 ? ` ×${brief.qty}` : ''}
          </Text>
          <Text style={requestStyles.vehicle} numberOfLines={1}>
            {brief.vehicle.name}
            {brief.photos?.length ? `  ·  📷 ${brief.photos.length}` : ''}
          </Text>
          <LkPlate plate={brief.vehicle.plate} small />
        </View>
        {isPending && (
          <View style={requestStyles.waitingBadge} accessibilityLabel="Time left for offers">
            <Text style={requestStyles.waitingBadgeText}>⏱️ {left >= 86400000 ? timeLeft(left) : countdown(left)}</Text>
          </View>
        )}
        {!!ended && (
          <View style={requestStyles.ended}>
            <Text style={requestStyles.endedText}>{ended}</Text>
          </View>
        )}
      </Pressable>
        {/* Beside the head, not inside it: a button within a button would open the details too. */}
        {open && have.length > 0 && onToggleRows && onOpenMap && <OfferViewButtons rows={rows} onToggleRows={onToggleRows} onOpenMap={onOpenMap} />}
      </View>

      {open && !isPending && (
        <View style={[requestStyles.timeChip, urgent && requestStyles.timeChipUrgent]} accessibilityLabel="Time left for offers">
          <Text style={[requestStyles.timeText, urgent && requestStyles.timeTextUrgent]}>⏱️ {timeLeft(left)} ඉතිරියි</Text>
        </View>
      )}

      {open && have.length > 0 && (
        <Text style={requestStyles.count} accessibilityRole="header">{`වෙළඳසැල් ${have.length}ක් ළඟ ඇත · තෝරන්න`}</Text>
      )}
      {open && have.length === 0 && !nobody && (
        <View style={requestStyles.waitRow}>
          <View style={requestStyles.waitDot} />
          <View style={requestStyles.flex1}>
            <Text style={requestStyles.noneTitle}>පිළිතුරු එනතෙක් රැඳී සිටී</Text>
            <Text style={requestStyles.muted}>{asked.length ? `වෙළඳසැල් ${asked.length} · පිළිතුරු ${answered.size} · ` : ''}{ago(now - e.createdAt)}</Text>
          </View>
        </View>
      )}

      {rows
        ? have.map((o) => {
            const added = myCart.some((l) => l.offerId === o.id);
            const warn = [o.fitmentConfirmed ? '' : 'ගැළපීම තහවුරු නැත', o.qty < brief.qty ? `ඇත්තේ ${o.qty}/${brief.qty}` : '', e.jobRef?.recommendedShopIds.includes(o.shop.id) ? '🤝 ගරාජ් නිර්දේශයකි' : ''].filter(Boolean).join(' · ');
            return (
              <OfferRow
                key={o.id}
                name={o.shop.name}
                sub={`★ ${o.shop.rating.toFixed(1)} · ${kmText(o.shop.distanceKm)} km · ${o.partType}`}
                terms={rowTerms([o])}
                warn={warn}
                price={o.total ? money(o.total) : 'කවුන්ටරයේදී'}
                action="＋ Cart"
                added={added}
                lowest={cheapest?.id === o.id && have.length > 1}
                onDetails={() => setOfferId(o.id)}
                onToggle={open ? () => (added ? onOpenCart() : addToCart([o.id], { silent: true })) : undefined}
                a11y={`Row cart ${o.shop.name}`}
              />
            );
          })
        : have.map(offerCard)}

      {nobody && (
        <View style={requestStyles.none}>
          <Text style={requestStyles.noneTitle}>{e.ring === 'nationwide' ? 'තවම පිළිතුරු නැත · වෙළඳසැල් පිළිතුරු දෙන තෙක් රැඳී සිටී' : 'තවම කොටස හමු වී නැත'}</Text>
          {hasRange && e.ring !== 'nationwide' && <ActionButton label="සෙවුම් පරාසය විශාල කරන්න" icon="🔭" variant="primary" compact onPress={() => setRangeOpen(true)} />}
          {canPost && <ActionButton label="On Feed එකට දමන්න" icon="📣" variant="ghost" compact onPress={() => setPosting(true)} />}
          <FeedPostSheet visible={posting} request={posting ? me : null} onClose={() => setPosting(false)} />
        </View>
      )}

      {open && have.length > 0 && (waiting > 0 || checking.length > 0) && (
        <Text style={[requestStyles.muted, requestStyles.pad]}>
          {checking.length > 0 ? `කොටස සොයන වෙළඳසැල් ${checking.length}` : ''}
          {checking.length > 0 && waiting > 0 ? ' · ' : ''}
          {waiting > 0 ? `පිළිතුරු බලා සිටින වෙළඳසැල් ${waiting}` : ''}
        </Text>
      )}

      {open && hasRange && !(rows && have.length > 0) && (
        <Pressable style={requestStyles.range} onPress={() => setRangeOpen(true)} accessibilityRole="button" accessibilityLabel="Open the search range">
          <Text style={[requestStyles.rangeText, requestStyles.flex1]}>📍 සෙවුම් පරාසය · {kmLabel}</Text>
          <Text style={requestStyles.link}>වෙනස් කරන්න ›</Text>
        </Pressable>
      )}

      {/* As on Bids: a waiting request opens its summary (to change it), an ended one can be sent again. */}
      {isPending && <ActionButton label="සාරාංශය බලන්න / සංස්කරණය" icon="📝" variant={nobody ? 'ghost' : 'primary'} onPress={() => setSummary(true)} />}
      {isExpired && <ActionButton label="නැවත යවන්න" icon="🔁" variant="sos" onPress={() => setSummary(true)} />}

      <View style={requestStyles.corner}>
        {isPending && (
          <Pressable onPress={() => setDeleting(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete this request">
            <Text style={requestStyles.cancelText}>🗑️ මකන්න</Text>
          </Pressable>
        )}
        <Pressable onPress={onOpenDetails} hitSlop={8} accessibilityLabel="Request details">
          <Text style={requestStyles.link}>විස්තර ›</Text>
        </Pressable>
      </View>

      <Sheet
        visible={summary}
        title={isExpired ? 'නැවත යවන්න' : 'ඉල්ලීමේ සාරාංශය'}
        subtitle={isExpired ? 'ඔබ යැවූ ඉල්ලීම' : 'වෙනස් කර යැවූ විට නව ඉල්ලීම මෙය වෙනුවට යයි'}
        onClose={() => setSummary(false)}
        footer={
          <View style={requestStyles.buttons}>
            {isExpired && <ActionButton label="නැවත යවන්න" icon="🔁" variant="sos" onPress={sendAgain} />}
            <ActionButton label={isExpired ? 'සංස්කරණය කර යවන්න' : 'සංස්කරණය කර නැවත යවන්න'} icon="📝" variant={isExpired ? 'ghost' : 'primary'} onPress={edit} />
          </View>
        }
      >
        {summaryRows.map(([k, v]) => (
          <View key={k} style={requestStyles.shopRow}>
            <Text style={requestStyles.muted}>{k}</Text>
            <Text style={[requestStyles.rowName, requestStyles.flex1, requestStyles.right]}>{v}</Text>
          </View>
        ))}
        {!!brief.note && <Text style={requestStyles.facts}>{brief.note}</Text>}
        {!!brief.photos?.length && (
          <View style={requestStyles.photos}>
            {brief.photos.slice(0, 4).map((p) => (
              <Image key={p} source={{ uri: p }} style={requestStyles.photo} />
            ))}
          </View>
        )}
      </Sheet>

      <Sheet
        visible={deleting}
        noClose
        title="ඉල්ලීම මකන්නද?"
        subtitle={brief.name}
        onClose={() => setDeleting(false)}
        footer={
          <View style={requestStyles.buttons}>
            <ActionButton
              label="ඔව්, මකන්න"
              icon="🗑️"
              variant="sos"
              onPress={() => {
                setDeleting(false);
                cancelEnquiry(e.id);
              }}
            />
            <ActionButton label="තබා ගන්න" variant="ghost" onPress={() => setDeleting(false)} />
          </View>
        }
      >
        <Text style={requestStyles.facts}>{'වෙළඳසැල්වලින් තවත් පිළිතුරු නොලැබේ.\nඉල්ලීම Expired හි තිබේ — නැවත යැවිය\u00a0හැක.'}</Text>
      </Sheet>

      {/* A quotation opens the shop's full profile in the bid's layout (its price on top, Add to cart in the bid's accept place). */}
      <ShopSheet
        shop={viewed ? martShop(viewed.shop.id) ?? null : null}
        offer={viewed}
        lowest={!!viewed && cheapest?.id === viewed.id && have.length > 1}
        inCart={!!viewed && myCart.some((l) => l.offerId === viewed.id)}
        onCartToggle={() => {
          if (!viewed) return;
          if (myCart.some((l) => l.offerId === viewed.id)) removeFromCart(e.id);
          else addToCart([viewed.id], { silent: true });
        }}
        onClose={() => setOfferId(null)}
        onAsk={() => undefined}
      />

      <Sheet visible={rangeOpen} title="සෙවුම් පරාසය" subtitle="රවුම ඔබට ඕන තරමට වෙනස් කර සොයන්න" onClose={() => setRangeOpen(false)}>
        <ReachPanel
          coords={e.coords}
          status={range}
          current={currentKm}
          searchCount={open && have.length === 0 ? 1 : 0}
          onApply={(to) => {
            searchWithin([e.id], to);
            setRangeOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
};

// Measured as the job card and bid card on Bids (the benchmark page). The several-parts card (BasketRequestCard) uses the same.
/**
 * A shop in one row (the ☰ view, as on Bids): its name, rating and distance, and its price as the button that adds it to the cart.
 * Touching the rest of the row opens the details.
 */
export const OfferRow: React.FC<{ name: string; sub: string; /** Warranty and delivery. */ terms: string; warn?: string; price: string; action: string; added: boolean; lowest: boolean; onDetails: () => void; onToggle?: () => void; a11y: string }> = ({ name, sub, terms, warn, price, action, added, lowest, onDetails, onToggle, a11y }) => (
  <View style={[requestStyles.row, lowest && requestStyles.offerLowest]}>
    <Pressable style={requestStyles.flex1} onPress={onDetails} accessibilityRole="button" accessibilityLabel={`Offer from ${name}`}>
      <Text style={requestStyles.rowTitle} numberOfLines={2}>
        {name}
      </Text>
      <Text style={requestStyles.billSub}>{sub}</Text>
      <Text style={requestStyles.billSub}>{terms}</Text>
      {!!warn && <Text style={[requestStyles.billSub, requestStyles.warnText]}>{warn}</Text>}
    </Pressable>
    <Pressable style={[requestStyles.rowPrice, lowest && requestStyles.rowPriceLowest, added && requestStyles.rowPriceAdded]} onPress={onToggle} disabled={!onToggle} accessibilityRole="button" accessibilityState={{ selected: added }} accessibilityLabel={a11y}>
      <Text style={[requestStyles.rowPriceText, added && requestStyles.rowPriceTextAdded]}>{price}</Text>
      <Text style={[requestStyles.rowPriceAction, added && requestStyles.rowPriceTextAdded]}>{added ? '✓ Cart එකේ ›' : action}</Text>
    </Pressable>
  </View>
);

/** Under a chosen offer: it is not reserved yet (the button above confirms), with the way to take it out. */
export const CartNote: React.FC<{ onRemove: () => void; name: string }> = ({ onRemove, name }) => (
  <View style={requestStyles.cartNote}>
    <Text style={requestStyles.cartNoteText}>{'✓ Cart එකේ\nතවම වෙන් කර නැත'}</Text>
    <Pressable style={requestStyles.cartNoteRemove} onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove ${name} from the cart`}>
      <Text style={requestStyles.linkActionText}>ඉවත් කරන්න</Text>
    </Pressable>
  </View>
);

export const requestStyles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  return StyleSheet.create({
    flex1: { flex: 1 },
    card: { gap: 12, paddingVertical: 16, paddingHorizontal: 8, borderRadius: 26, borderWidth: 1, borderColor: dark ? Colors.borderColor : '#f3f4f6', backgroundColor: Colors.bgCard, shadowColor: martInk(), shadowOffset: { width: 0, height: 10 }, shadowOpacity: dark ? 0.4 : 0.16, shadowRadius: 22, elevation: 6 },
    // The Bids job block (BidsScreen jobBox / jobSep); the margins cancel the list's own side padding and gap.
    post: { borderWidth: 0, borderRadius: 0, paddingHorizontal: 10, marginHorizontal: -6, shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
    postSep: { borderTopWidth: 6, borderTopColor: dark ? '#0b1220' : '#e5e7eb', marginTop: -12 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
    headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    views: { flexDirection: 'row', gap: 10, marginRight: 4 },
    viewBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    viewIcon: { fontSize: 19, lineHeight: 22 },
    picture: { width: 50, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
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
    muted: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    offer: { borderRadius: 22, borderWidth: 1, borderColor: dark ? martSwap('#2a3b5c') : martSwap('#d6e4fa'), backgroundColor: Colors.bgCard, shadowColor: martInk(), shadowOffset: { width: 0, height: 8 }, shadowOpacity: dark ? 0.6 : 0.2, shadowRadius: 18, elevation: 8 },
    offerLowest: { borderColor: dark ? 'rgba(16, 185, 129, 0.4)' : '#a7f3d0', backgroundColor: dark ? 'rgba(16, 185, 129, 0.08)' : '#f4fcf8' },
    who: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 },
    avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: martInk() },
    avatarText: { fontSize: 15, fontFamily: FONTS.titleBold, color: '#ffffff' },
    shopName: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    rating: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodyMedium, color: Colors.textMain, marginTop: 1 },
    stars: { color: '#f5a623', letterSpacing: 1 },
    subLine: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, paddingHorizontal: 14 },
    pad: { paddingHorizontal: 14, gap: 4 },
    priceBox: { paddingVertical: 8, paddingHorizontal: 12, marginVertical: 4, borderRadius: 12, backgroundColor: Colors.subtleFill },
    priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    priceLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    price: { fontSize: 22, fontFamily: FONTS.titleBold, color: Colors.success },
    priceAsk: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    facts: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    market: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold },
    good: { color: Colors.successText },
    warnText: { color: Colors.warning },
    warn: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.warning },
    actions: { flexDirection: 'row', gap: 8, marginHorizontal: 8, marginTop: 10, marginBottom: 12 },
    action: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1.5, borderColor: martSwap('#fcd535'), backgroundColor: dark ? '#18233a' : '#ffffff' },
    actionText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: dark ? Colors.textMain : '#475569' },
    actionMain: { flex: 1.2, borderRadius: 22, backgroundColor: dark ? 'rgba(141, 177, 255, 0.2)' : martSwap('#d6e4fa') },
    actionLowest: { backgroundColor: dark ? 'rgba(16, 185, 129, 0.2)' : '#bbf7d0' },
    actionDone: { backgroundColor: dark ? 'rgba(253, 214, 99, 0.2)' : '#fde68a' },
    actionMainText: { color: dark ? Colors.textMain : martInk() },
    // On an offer card only the accept action is a button; the others are blue links with the same 44px tap height.
    linkAction: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
    linkActionText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: dark ? '#8db1ff' : martInk() },
    cartNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: -10, marginBottom: 4, paddingHorizontal: 16 },
    cartNoteText: { flexShrink: 1, fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    cartNoteRemove: { height: 44, justifyContent: 'center' },
    acceptOnly: { borderWidth: 0, backgroundColor: dark ? 'rgba(141, 177, 255, 0.2)' : martSwap('#bcd3f4') },
    none: { gap: 8, padding: 12, borderRadius: 16, backgroundColor: Colors.subtleFill },
    noneTitle: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    cartBar: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: martInk(), borderWidth: 1.5, borderColor: martSwap('#fcd535') },
    cartTitle: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    cartTime: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#fde68a' },
    cartGo: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    range: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: 12, backgroundColor: Colors.subtleFill },
    rangeText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    corner: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 16, marginRight: 8 },
    waitingBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: dark ? 'rgba(141, 177, 255, 0.3)' : martSwap('#bae6fd'), backgroundColor: dark ? 'rgba(141, 177, 255, 0.14)' : '#f0f9ff' },
    waitingBadgeText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    buttons: { gap: 8 },
    parts: { gap: 6 },
    hidden: { display: 'none' },
    mark: { width: 20, textAlign: 'center', fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.textMuted },
    bad: { color: Colors.errorText },
    has: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    hasAll: { backgroundColor: 'rgba(16, 185, 129, 0.16)' },
    hasText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    hasAllText: { color: Colors.successText },
    billRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 4 },
    billSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    billPrice: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    pick: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: martSwap('#fcd535') },
    rule: { height: 1.5, backgroundColor: Colors.borderColor, marginVertical: 4 },
    askRest: { minHeight: 44, justifyContent: 'center' },
    heldRow: { gap: 4, paddingTop: 4 },
    heldButtons: { flexDirection: 'row', gap: 8 },
    mix: { gap: 4, padding: 14, borderRadius: 22, borderWidth: 1.5, borderColor: martSwap('#fcd535'), backgroundColor: dark ? 'rgba(141, 177, 255, 0.12)' : martSwap('#eaf1fc') },
    code: { alignItems: 'center', gap: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: dark ? martSwap('#2a3b5c') : martSwap('#d6e4fa'), backgroundColor: Colors.bgCard },
    rowTitle: { fontSize: 14.5, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    rowPrice: { minHeight: 48, minWidth: 108, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 24, backgroundColor: martInk() },
    rowPriceLowest: { backgroundColor: '#15803d' },
    rowPriceAdded: { backgroundColor: dark ? 'rgba(253, 214, 99, 0.2)' : '#fde68a' },
    rowPriceText: { fontSize: 13.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    rowPriceAction: { fontSize: 11, lineHeight: 16, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    rowPriceTextAdded: { color: dark ? Colors.textMain : '#713f12' },
    right: { textAlign: 'right' },
    photos: { flexDirection: 'row', gap: 6 },
    photo: { width: 56, height: 56, borderRadius: 8 },
    heading: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    shopRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 12, borderRadius: 12, backgroundColor: Colors.subtleFill },
    rowName: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    input: { minHeight: 72, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard, color: Colors.textMain, fontSize: 14, fontFamily: FONTS.bodyRegular, textAlignVertical: 'top' },
    cancel: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
    cancelText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
  });
});
