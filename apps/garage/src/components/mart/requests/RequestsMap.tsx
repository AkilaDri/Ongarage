import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, directionsUrl, FONTS, GoogleMap, Icon, martShop, money, shopCoverage, themedStyles, type ShopOffer } from '@ongarage/shared';
import { useMart } from '../../../context/MartContext';
import { useUserLocation } from '../../../context/LocationContext';
import { MART_FOREST } from '../martPalette';

const PIN_W = 106;

export type MapRequest = { key: string; name: string; plate: string; enquiryId: string; offers: ShopOffer[] };

const kmText = (d: number) => (d < 10 ? d.toFixed(1) : String(Math.round(d)));
const zoomFor = (km: number, latitude: number, spanPx: number) => Math.min(15, Math.max(6, Math.floor(Math.log2((156543.03392 * Math.cos((latitude * Math.PI) / 180) * spanPx) / Math.max(km * 1000, 400)))));

/** The full-screen map of one request's answering shops, each pinned with its price (the owner app's RequestsMap). Tap a pin for that shop's offer at the bottom. */
export const RequestsMap: React.FC<{ requests: MapRequest[]; initialKey?: string; onClose: () => void; onOpenShop: (shopId: string) => void }> = ({ requests, initialKey, onClose, onOpenShop }) => {
  const { cart, addToCart, removeFromCart } = useMart();
  const user = useUserLocation();
  const [key, setKey] = useState(initialKey ?? requests[0]?.key);
  const [pin, setPin] = useState<string | null>(null);
  const [height, setHeight] = useState(0);
  const request = requests.find((r) => r.key === key) ?? requests[0];
  if (!request) return null;

  const covers = shopCoverage([request.enquiryId], request.offers).filter((c) => c.have.length > 0);
  const offerOf = (shopId: string) => request.offers.find((o) => o.shop.id === shopId)!;
  const comparable = covers.filter((c) => !c.unpriced);
  const lowest = comparable.length > 1 ? [...comparable].sort((a, b) => a.total - b.total)[0].shopId : undefined;
  const picked = covers.find((c) => c.shopId === pin) ?? covers.find((c) => c.shopId === lowest) ?? covers[0];
  const priceText = (total: number) => (total ? money(total) : 'කවුන්ටරයේදී');

  const points = [user.coords, ...covers.map((c) => martShop(c.shopId)?.coords).filter((c): c is NonNullable<typeof c> => !!c)];
  const lats = points.map((c) => c.latitude);
  const lngs = points.map((c) => c.longitude);
  const middle = { latitude: (Math.max(...lats) + Math.min(...lats)) / 2, longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2 };
  const spanKm = Math.max((Math.max(...lats) - Math.min(...lats)) * 111, (Math.max(...lngs) - Math.min(...lngs)) * 111 * Math.cos((middle.latitude * Math.PI) / 180), 2);
  const zoom = zoomFor(spanKm * 1.5, middle.latitude, 260);
  const center = { latitude: middle.latitude - (height * 0.19 * ((156543.03392 * Math.cos((middle.latitude * Math.PI) / 180)) / 2 ** zoom)) / 111320, longitude: middle.longitude };
  const pickedOffer = picked ? offerOf(picked.shopId) : undefined;
  const inCart = !!pickedOffer && cart.some((l) => l.offerId === pickedOffer.id);

  return (
    <View style={styles.layer} onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))} accessibilityLabel="Offers map">
      <GoogleMap
        style={styles.map}
        center={center}
        zoom={zoom}
        renderOverlay={(project) => {
          const me = project(user.coords);
          const placed: { x: number; y: number }[] = [];
          const spots = covers
            .flatMap((c) => {
              const shop = martShop(c.shopId);
              const at = shop && project(shop.coords);
              return at ? [{ c, x: at.x, y: at.y }] : [];
            })
            .sort((a, b) => a.y - b.y);
          for (const s of spots) {
            while (placed.some((p) => Math.abs(p.x - s.x) < PIN_W && Math.abs(p.y - s.y) < 36)) s.y += 4;
            placed.push({ x: s.x, y: s.y });
          }
          return (
            <>
              {!!me && <View style={[styles.me, { left: me.x - 8, top: me.y - 8 }]} pointerEvents="none" />}
              {spots.map(({ c, x, y }) => {
                const on = picked?.shopId === c.shopId;
                return (
                  <View key={c.shopId} style={[styles.pinAnchor, { left: x, top: y }, on && styles.pinFront]} pointerEvents="box-none">
                    <Pressable style={[styles.pin, lowest === c.shopId && styles.pinLowest, on && styles.pinOn]} onPress={() => setPin(c.shopId)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Shop pin ${c.shopName}`}>
                      <Text style={styles.pinText}>{priceText(c.total)}{c.unpriced && c.total ? ' +' : ''}</Text>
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
            <Text style={styles.titleText} numberOfLines={1} accessibilityRole="header">{request.name}</Text>
            <Text style={styles.titleSub}>වෙළඳසැල් {covers.length}</Text>
          </View>
        </View>
        {requests.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}>
            {requests.map((r) => {
              const on = r.key === request.key;
              return (
                <Pressable key={r.key} style={[styles.choice, on && styles.choiceOn]} onPress={() => { setKey(r.key); setPin(null); }} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Map request ${r.name}`}>
                  <Text style={[styles.choiceText, on && styles.choiceTextOn]} numberOfLines={1}>{r.name} · {r.plate}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      {!!picked && !!pickedOffer && (
        <View style={styles.bottom}>
          <View style={styles.cardHead}>
            <View style={styles.flex1}>
              <Text style={styles.shopName} numberOfLines={2}>{picked.shopName}</Text>
              <Text style={styles.muted}>★ {pickedOffer.shop.rating.toFixed(1)} · {kmText(pickedOffer.shop.distanceKm)} km</Text>
            </View>
            <Text style={styles.price}>{priceText(picked.total)}</Text>
          </View>
          <Text style={[styles.sub, pickedOffer.fitmentConfirmed ? styles.good : styles.warnText]}>
            {pickedOffer.fitmentConfirmed ? '✓ ගැළපීම තහවුරුයි' : 'ගැළපීම තහවුරු නැත'} · {pickedOffer.partType}
          </Text>
          <View style={styles.actions}>
            <Pressable style={styles.linkAction} onPress={() => onOpenShop(picked.shopId)} accessibilityRole="button" accessibilityLabel={`Open ${picked.shopName}`}>
              <Text style={styles.linkActionText}>🏪 වෙළඳසැල</Text>
            </Pressable>
            <Pressable
              style={styles.linkAction}
              onPress={() => {
                const shop = martShop(picked.shopId);
                if (shop) void Linking.openURL(directionsUrl(shop.coords, user.coords));
              }}
              accessibilityRole="button"
              accessibilityLabel={`Directions to ${picked.shopName}`}
            >
              <Text style={styles.linkActionText}>🗺️ දිශාවන්</Text>
            </Pressable>
            <Pressable style={[styles.action, inCart && styles.actionDone]} onPress={() => (inCart ? removeFromCart(request.enquiryId) : addToCart([pickedOffer.id]))} accessibilityRole="button" accessibilityState={{ selected: inCart }} accessibilityLabel={`Map cart ${picked.shopName}`}>
              <Text style={styles.actionText} numberOfLines={1}>{inCart ? 'In cart ✓' : 'Add to cart'}</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    layer: { flex: 1, backgroundColor: Colors.bgBody },
    map: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    top: { position: 'absolute', top: 12, left: 12, right: 12, gap: 10 },
    topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 8, elevation: 4 },
    titlePill: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderRadius: 22, backgroundColor: Colors.bgCard, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 8, elevation: 4 },
    titleText: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    titleSub: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    choices: { gap: 8, paddingRight: 8 },
    choice: { minHeight: 44, maxWidth: 260, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: '#e5e7eb', backgroundColor: Colors.bgCard },
    choiceOn: { backgroundColor: MART_FOREST, borderColor: '#fcd535' },
    choiceText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    choiceTextOn: { color: '#ffffff' },
    pinAnchor: { position: 'absolute', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
    pinFront: { zIndex: 3 },
    pin: { width: PIN_W - 4, minHeight: 32, alignItems: 'center', justifyContent: 'center', paddingVertical: 4, borderRadius: 16, borderWidth: 2, borderColor: '#ffffff', backgroundColor: MART_FOREST },
    pinLowest: { backgroundColor: '#15803d' },
    pinOn: { borderColor: '#fcd535', borderWidth: 3 },
    pinText: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    me: { position: 'absolute', width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: '#ffffff', backgroundColor: '#1c69d4' },
    bottom: { position: 'absolute', left: 8, right: 8, bottom: 12, gap: 6, padding: 14, borderRadius: 22, backgroundColor: Colors.bgCard, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.22, shadowRadius: 18, elevation: 10 },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    shopName: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    muted: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    price: { fontSize: 22, fontFamily: FONTS.titleBold, color: MART_FOREST },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular },
    good: { color: '#008254' },
    warnText: { color: Colors.warning },
    actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
    linkAction: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
    linkActionText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: '#008254' },
    action: { flex: 1.6, height: 44, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: '#c6e8a6' },
    actionDone: { backgroundColor: '#fde68a' },
    actionText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: MART_FOREST },
  }),
);
