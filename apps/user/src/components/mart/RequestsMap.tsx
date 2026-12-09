import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, DEFAULT_COMMISSION_PERCENT, directionsUrl, FONTS, getThemeMode, GoogleMap, Icon, martShop, money, ReferralBadge, referralDisclosureOf, shopCoverage, themedStyles, type ShopCoverage } from '@ongarage/shared';
import { useMart, type MartEnquiry } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { hasIt, kmText, requestStyles } from './SingleRequestCard';
import { martInk, martSwap } from '../../utils/martInk';

const PIN_W = 106;

export type MapRequest = { key: string; items: MartEnquiry[] };

const requestName = (r: MapRequest) => (r.items.length === 1 ? r.items[0].enquiry.briefs[0].name : r.items[0].enquiry.batchTitle || `කොටස් ${r.items.length} ක ඉල්ලීම`);

/** The zoom that shows this many km across the given pixels (wider than Bids': a shop may be far away). */
const zoomFor = (km: number, latitude: number, spanPx: number) => Math.min(15, Math.max(6, Math.floor(Math.log2((156543.03392 * Math.cos((latitude * Math.PI) / 180) * spanPx) / Math.max(km * 1000, 400)))));

/**
 * The full-screen map of Received, from the header's map icon: the shops that have parts of one request, each pinned with its price. One request at a time, picked at the top,
 * so prices for different parts are never mixed. Touching a pin shows that shop's offer at the bottom.
 */
export const RequestsMap: React.FC<{
  requests: MapRequest[];
  onClose: () => void;
  onOpenShop?: (shopId: string) => void;
  /** A job's part is chosen, not put in the cart: the button hands the shop's offer back instead. */
  onPick?: (offerId: string) => void;
}> = ({ requests, onClose, onOpenShop, onPick }) => {
  const { offers, cart, addToCart, removeFromCart } = useMart();
  const user = useUserLocation();
  const [key, setKey] = useState(requests[0]?.key);
  const [pin, setPin] = useState<string | null>(null);
  const [height, setHeight] = useState(0);
  const request = requests.find((r) => r.key === key) ?? requests[0];
  useEffect(() => {
    if (!request) onClose();
  }, [request, onClose]);
  if (!request) return null;

  const now = Date.now();
  const openItems = request.items.filter((m) => m.enquiry.status === 'open' && m.enquiry.quoteUntil > now);
  const openIds = openItems.map((m) => m.enquiry.id);
  const mine = offers.filter((o) => openIds.includes(o.enquiryId));
  const covers = shopCoverage(openIds, mine).filter((c) => c.have.length > 0);
  const offersOf = (c: ShopCoverage) => c.have.map((id) => mine.find((o) => o.shop.id === c.shopId && o.enquiryId === id && hasIt(o))!);
  const shopOf = (c: ShopCoverage) => offersOf(c)[0].shop;
  const most = Math.max(0, ...covers.map((c) => c.have.length));
  // As on the cards: "cheapest" is only said between shops with the same, largest number of parts, every price known.
  const comparable = covers.filter((c) => c.have.length === most && !c.unpriced);
  const lowest = comparable.length > 1 ? [...comparable].sort((a, b) => a.total - b.total)[0].shopId : undefined;
  const picked = covers.find((c) => c.shopId === pin) ?? covers.find((c) => c.shopId === lowest) ?? covers[0];
  const several = request.items.length > 1;
  const priceText = (c: ShopCoverage) => (c.total ? `${money(c.total)}${c.unpriced ? ' +' : ''}` : 'කවුන්ටරයේදී');

  // Framed round the owner and every pin, with the top and bottom cards left clear.
  const points = [user.coords, ...covers.map((c) => martShop(c.shopId)?.coords).filter((c): c is NonNullable<typeof c> => !!c)];
  const lats = points.map((c) => c.latitude);
  const lngs = points.map((c) => c.longitude);
  const middle = { latitude: (Math.max(...lats) + Math.min(...lats)) / 2, longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2 };
  const spanKm = Math.max((Math.max(...lats) - Math.min(...lats)) * 111, (Math.max(...lngs) - Math.min(...lngs)) * 111 * Math.cos((middle.latitude * Math.PI) / 180), 2);
  const zoom = zoomFor(spanKm * 1.5, middle.latitude, 260);
  // The offer card covers the bottom, so the centre is set a little south of the pins' middle.
  const center = { latitude: middle.latitude - (height * 0.19 * ((156543.03392 * Math.cos((middle.latitude * Math.PI) / 180)) / 2 ** zoom)) / 111320, longitude: middle.longitude };

  const inCart = picked ? offersOf(picked).filter((o) => cart.some((l) => l.offerId === o.id)).length : 0;
  const all = !!picked && inCart === picked.have.length;
  const unfit = picked ? offersOf(picked).filter((o) => !o.fitmentConfirmed).length : 0;
  const pinH = several ? 46 : 36;
  const referrer = picked ? request.items.find((m) => m.enquiry.jobRef?.recommendedShopIds.includes(picked.shopId))?.enquiry.jobRef?.garage.name : undefined;

  return (
    <View style={styles.layer} onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))} accessibilityLabel="Offers map">
      <GoogleMap
        style={styles.map}
        center={center}
        zoom={zoom}
        renderOverlay={(project) => {
          const me = project(user.coords);
          // Shops close together would hide each other's price: a pin that would sit on one already placed moves down, clear of it.
          const placed: { shopId: string; x: number; y: number }[] = [];
          const spots = covers
            .flatMap((c) => {
              const shop = martShop(c.shopId);
              const at = shop && project(shop.coords);
              return at ? [{ c, x: at.x, y: at.y }] : [];
            })
            .sort((a, b) => a.y - b.y);
          for (const s of spots) {
            while (placed.some((p) => Math.abs(p.x - s.x) < PIN_W && Math.abs(p.y - s.y) < pinH)) s.y += 4;
            placed.push({ shopId: s.c.shopId, x: s.x, y: s.y });
          }
          return (
            <>
              {/* The owner's place sits under the pins, so it never covers a price. */}
              {!!me && <View style={[styles.me, { left: me.x - 8, top: me.y - 8 }]} pointerEvents="none" />}
              {spots.map(({ c, x, y }) => {
                const on = picked?.shopId === c.shopId;
                return (
                  <View key={c.shopId} style={[styles.pinAnchor, { left: x, top: y }, on && styles.pinFront]} pointerEvents="box-none">
                    <Pressable style={[styles.pin, lowest === c.shopId && styles.pinLowest, on && styles.pinOn]} onPress={() => setPin(c.shopId)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Shop pin ${c.shopName}`}>
                      <Text style={styles.pinText}>{priceText(c)}</Text>
                      {several && <Text style={styles.pinSub}>ඇත {c.have.length}/{openIds.length}</Text>}
                    </Pressable>
                  </View>
                );
              })}
            </>
          );
        }}
      />

      <View style={styles.top} pointerEvents="box-none">
        <View style={styles.topRow} pointerEvents="box-none">
          <Pressable style={styles.round} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close the map">
            <Icon name="x" size={18} color={Colors.textMain} />
          </Pressable>
          <View style={styles.titlePill}>
            <Text style={styles.titleText} numberOfLines={1} accessibilityRole="header">
              {requestName(request)}
            </Text>
            <Text style={styles.titleSub}>වෙළඳසැල් {covers.length}</Text>
          </View>
        </View>
        {requests.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}>
            {requests.map((r) => {
              const on = r.key === request.key;
              return (
                <Pressable
                  key={r.key}
                  style={[styles.choice, on && styles.choiceOn]}
                  onPress={() => {
                    setKey(r.key);
                    setPin(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`Map request ${requestName(r)}`}
                >
                  <Text style={[styles.choiceText, on && styles.choiceTextOn]} numberOfLines={1}>
                    {requestName(r)} · {r.items[0].enquiry.briefs[0].vehicle.plate}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      {!!picked && (
        <View style={[styles.bottom, !!onPick && styles.bottomClear]}>
          <View style={styles.cardHead}>
            <View style={requestStyles.flex1}>
              <Text style={requestStyles.shopName} numberOfLines={2}>
                {picked.shopName}
              </Text>
              <Text style={requestStyles.muted}>
                ★ {shopOf(picked).rating.toFixed(1)} · {kmText(shopOf(picked).distanceKm)} km{several ? ` · ඇත ${picked.have.length}/${openIds.length}` : ''}
              </Text>
            </View>
            <Text style={requestStyles.price}>{priceText(picked)}</Text>
          </View>
          {several && !picked.complete && <Text style={requestStyles.muted}>මිල කොටස් {picked.have.length}ට පමණයි</Text>}
          <Text style={[requestStyles.billSub, unfit ? requestStyles.warnText : requestStyles.good]}>
            {unfit ? (several ? `කොටස් ${unfit}ක ගැළපීම තහවුරු නැත` : 'ගැළපීම තහවුරු නැත') : '✓ ගැළපීම තහවුරුයි'}
            {several ? '' : ` · ${offersOf(picked)[0].partType}`}
          </Text>
          {!!referrer && (
            <>
              <ReferralBadge garageName={referrer} />
              <Text style={requestStyles.billSub}>{referralDisclosureOf(referrer, martShop(picked.shopId))}</Text>
            </>
          )}
          <View style={styles.actions}>
            {!!onOpenShop && (
              <Pressable style={requestStyles.linkAction} onPress={() => onOpenShop(picked.shopId)} accessibilityRole="button" accessibilityLabel={`Open ${picked.shopName}`}>
                <Text style={requestStyles.linkActionText}>🏪 වෙළඳසැල</Text>
              </Pressable>
            )}
            <Pressable
              style={requestStyles.linkAction}
              onPress={() => {
                const shop = martShop(picked.shopId);
                if (shop) void Linking.openURL(directionsUrl(shop.coords, user.coords));
              }}
              accessibilityRole="button"
              accessibilityLabel={`Directions to ${picked.shopName}`}
            >
              <Text style={requestStyles.linkActionText}>🗺️ දිශාවන්</Text>
            </Pressable>
            <Pressable
              style={[requestStyles.action, requestStyles.actionMain, requestStyles.acceptOnly, all && requestStyles.actionDone]}
              onPress={() => (onPick ? onPick(offersOf(picked)[0].id) : all ? picked.have.forEach(removeFromCart) : addToCart(offersOf(picked).map((o) => o.id), { silent: true }))}
              accessibilityRole="button"
              accessibilityState={{ selected: all }}
              accessibilityLabel={`Map cart ${picked.shopName}`}
            >
              <Text style={[requestStyles.actionText, requestStyles.actionMainText]} numberOfLines={1}>
                {onPick ? 'තෝරන්න' : all ? '✓ Cart එකේ' : 'Cart එකට දමන්න'}
              </Text>
            </Pressable>
          </View>
          {inCart > 0 && <Text style={requestStyles.billSub}>තහවුරු කිරීමට map එක වසා ඉල්ලීමේ Cart එක ඔබන්න.</Text>}
        </View>
      )}
    </View>
  );
};

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  return StyleSheet.create({
    layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 60, backgroundColor: Colors.bgBody },
    map: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    top: { position: 'absolute', top: 12, left: 12, right: 12, gap: 10 },
    topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 8, elevation: 4 },
    titlePill: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderRadius: 22, backgroundColor: Colors.bgCard, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 8, elevation: 4 },
    titleText: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    titleSub: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    choices: { gap: 8, paddingRight: 8 },
    choice: { minHeight: 44, maxWidth: 260, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: dark ? Colors.borderColor : '#e5e7eb', backgroundColor: Colors.bgCard },
    choiceOn: { backgroundColor: martInk(), borderColor: martSwap('#facc15') },
    choiceText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    choiceTextOn: { color: '#ffffff' },
    // The pin is centred on the shop's place.
    pinAnchor: { position: 'absolute', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
    pinFront: { zIndex: 3 },
    pin: { width: PIN_W - 4, minHeight: 32, alignItems: 'center', justifyContent: 'center', paddingVertical: 4, borderRadius: 16, borderWidth: 2, borderColor: '#ffffff', backgroundColor: martInk() },
    pinLowest: { backgroundColor: '#15803d' },
    pinOn: { borderColor: martSwap('#facc15'), borderWidth: 3 },
    pinText: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    pinSub: { fontSize: 10.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    me: { position: 'absolute', width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: '#ffffff', backgroundColor: martSwap('#1a73e8') },
    // Clear of the floating bottom bar.
    bottom: { position: 'absolute', left: 8, right: 8, bottom: 84, gap: 6, padding: 14, borderRadius: 22, backgroundColor: Colors.bgCard, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.22, shadowRadius: 18, elevation: 10 },
    bottomClear: { bottom: 12 },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  });
});
