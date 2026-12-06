import { EmptyPage } from '../EmptyPage';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cartLeftMin, Colors, PartTypeChip, FONTS, getThemeMode, groupCartByShop, money, themedStyles } from '@ongarage/shared';
import { useMart, type MartEnquiry } from '../../context/MartContext';
import { elevation1, outline } from '../../utils/material';
import { ThreadSheet, type ThreadTarget } from './ThreadSheet';
import { martInk } from '../../utils/martInk';

/**
 * The cart of a request: for each part the shop the owner picked (the cheapest or whichever they like), grouped by shop with what each shop's part is (type, brand, warranty) and
 * its price. The parts that came from the "cheapest for every part" quotation are shown apart, in a light green box of their own. Every shop's parts are confirmed on their own
 * within the hour; confirming reserves them there and opens the chat with that shop, where the part details and that it is really there are checked.
 */
export const CartPanel: React.FC<{ items: MartEnquiry[] }> = ({ items }) => {
  const { cart, offers, removeFromCart, confirmCart } = useMart();
  const [thread, setThread] = useState<ThreadTarget | null>(null);
  // Which of the cart's boxes are to be delivered; the rest are collected at the shop.
  const [send, setSend] = useState<Record<string, boolean>>({});
  const ids = items.map((m) => m.enquiry.id);
  const mine = cart.filter((l) => ids.includes(l.enquiryId));
  const groups = groupCartByShop(mine.filter((l) => !l.cheapest));
  const cheapGroups = groupCartByShop(mine.filter((l) => l.cheapest));
  const now = Date.now();
  // The top line counts the delivery of every box set to be delivered, as that box's button does.
  const rides = [...groups.map((g) => ({ g, key: `false-${g.shopId}` })), ...cheapGroups.map((g) => ({ g, key: `true-${g.shopId}` }))].reduce(
    (t, { g, key }) => t + (send[key] ? g.lines.map((l) => offers.find((o) => o.id === l.offerId)?.delivery).find(Boolean)?.fee ?? 0 : 0),
    0,
  );
  const nameOf = (enquiryId: string) => items.find((m) => m.enquiry.id === enquiryId)?.enquiry.briefs[0]?.name ?? '';
  const total = mine.reduce((t, l) => t + (offers.find((o) => o.id === l.offerId)?.total ?? 0), 0);

  const renderGroup = (g: (typeof groups)[number], cheapest: boolean) => {
    const shop = offers.find((o) => o.shop.id === g.shopId)?.shop;
    const sum = g.lines.reduce((t, l) => t + (offers.find((o) => o.id === l.offerId)?.total ?? 0), 0);
    const left = Math.min(...g.lines.map((l) => cartLeftMin(l.addedAt, now)));
    const key = `${cheapest}-${g.shopId}`;
    const delivery = g.lines.map((l) => offers.find((o) => o.id === l.offerId)?.delivery).find(Boolean);
    const delivered = !!delivery && !!send[key];
    const due = sum + (delivered ? delivery.fee : 0);
    return (
      <View key={key} style={[styles.card, cheapest && styles.cardMix]} accessibilityLabel={`Cart ${shop?.name ?? g.shopId}`}>
        <Text style={styles.shop} numberOfLines={1}>{shop?.name ?? g.shopId}</Text>
        <Text style={styles.warn}>⏳ මිනිත්තු {left} ක් ඇතුළත තහවුරු කරන්න</Text>
        {g.lines.map((l) => {
          const o = offers.find((x) => x.id === l.offerId);
          return (
            <View key={l.enquiryId} style={styles.line}>
              <View style={styles.flex1}>
                <Text style={styles.part} numberOfLines={1}>{nameOf(l.enquiryId)}{o && o.qty > 1 ? ` ×${o.qty}` : ''}</Text>
                {!!o && <PartTypeChip type={o.partType} brand={o.brand} compact />}
                {!!o && (
                  <Text style={styles.sub} numberOfLines={2}>
                    {o.warrantyMonths ? `වගකීම මාස ${o.warrantyMonths}` : 'වගකීමක් නැත'}{o.fitmentConfirmed ? ' · ✓\u00a0ගැළපීම\u00a0තහවුරුයි' : ''}
                  </Text>
                )}
              </View>
              <Text style={styles.price}>{o?.total ? money(o.total) : 'කවුන්ටරයේදී'}</Text>
              <Pressable onPress={() => removeFromCart(l.enquiryId)} hitSlop={8} accessibilityLabel={`Remove ${nameOf(l.enquiryId)} from the cart`}>
                <Text style={styles.remove}>✕</Text>
              </Pressable>
            </View>
          );
        })}
        <View style={styles.how}>
          {([false, true] as const).map((ride) => {
            if (ride && !delivery) return null;
            const on = delivered === ride;
            return (
              <Pressable key={String(ride)} style={[styles.way, on && styles.wayOn]} onPress={() => setSend((s) => ({ ...s, [key]: ride }))} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${ride ? 'Deliver from' : 'Pick up from'} ${shop?.name ?? g.shopId}`}>
                <Text style={[styles.wayText, on && styles.wayTextOn]}>{ride ? '🛵 ගෙදරටම' : '🏪 වෙළඳසැලෙන් ගන්නවා'}</Text>
                <Text style={[styles.waySub, on && styles.wayTextOn]}>{ride ? (delivery!.fee ? `+${money(delivery!.fee)}` : 'නොමිලේ') : 'ගාස්තුවක් නැත'}</Text>
              </Pressable>
            );
          })}
        </View>
        {delivered && <Text style={styles.sub}>මිනිත්තු {delivery.etaMin}ක් පමණ · දොරකඩදී කොටස පරීක්ෂා කර ගෙවන්න.</Text>}
        <Pressable
          style={styles.confirm}
          onPress={() => {
            const eid = confirmCart(g.shopId, cheapest, delivered ? 'delivery' : 'pickup');
            if (eid && shop) setThread({ enquiryId: eid, shop });
          }}
          accessibilityLabel={`Confirm the order at ${shop?.name ?? g.shopId}`}
        >
          <Text style={styles.confirmText}>✓ තහවුරු කරන්න{sum ? ` · ${money(due)}` : ''}</Text>
        </Pressable>
        <Text style={styles.sub}>තහවුරු කළාම ඒ shop එකේ chat එක ඇරෙනවා — එහිදී කොටස් වල විස්තරත්, තොගය තියෙනවාද කියලත් තහවුරු කරගන්න.</Text>
      </View>
    );
  };

  return (
    <>
      <View style={styles.panel}>
        {mine.length > 0 && <Text style={styles.sub}>කොටස් {mine.length} ක් · LKR {(total + rides).toLocaleString()}{rides ? ' (බෙදාහැරීම සමඟ)' : ''}</Text>}
        {mine.length === 0 && <EmptyPage inline icon="🛒" title="Cart එක හිස්" text={'වෙළඳසැලක පිළිතුරක\nAdd\u00a0to\u00a0cart ඔබන්න.'} />}
        {cheapGroups.length > 0 && (
          <View style={styles.mixWrap} accessibilityLabel="Cheapest for every part">
            <Text style={styles.mixHead}>💰 හැම කොටසකටම අඩුම මිල</Text>
            {cheapGroups.map((g) => renderGroup(g, true))}
          </View>
        )}
        {groups.map((g) => renderGroup(g, false))}
        {/* The rules, before anything is confirmed: nothing is paid in the app, the part is looked at first, and it can be brought back. */}
        {mine.length > 0 && (
          <View style={styles.rules} accessibilityLabel="How buying works">
            <Text style={styles.rule}>💳 ගෙවන්නේ කොටස පරීක්ෂා කළ පසු, වෙළඳසැලේදී හෝ දොරකඩදී — app එකෙන් ගෙවීමක් නැත.</Text>
            <Text style={styles.rule}>🔍 ගැළපෙන්නේ නැත්නම් ප්‍රතික්ෂේප කරන්න — ඔබ ගෙවන්නේ නැත.</Text>
            <Text style={styles.rule}>{'↩️ මිලදී ගත් කොටස දින 7ක් ඇතුළත ආපසු දිය\u00a0හැක.'}</Text>
          </View>
        )}
      </View>
      <ThreadSheet target={thread} onClose={() => setThread(null)} />
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, minWidth: 0, gap: 2 },
    rules: { gap: 6, padding: 12, borderRadius: 16, backgroundColor: Colors.subtleFill },
    rule: { fontSize: 12.5, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    panel: { gap: 10 },
    card: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    mixWrap: { gap: 10, padding: 10, borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(129, 201, 149, 0.12)' : '#e6f4ea', borderWidth: 1, borderColor: getThemeMode() === 'dark' ? 'rgba(129, 201, 149, 0.4)' : '#81c995' },
    mixHead: { fontSize: 13.5, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#81c995' : '#188038' },
    cardMix: { borderColor: getThemeMode() === 'dark' ? 'rgba(129, 201, 149, 0.4)' : '#81c995' },
    shop: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    warn: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#fdd663' : '#b06000' },
    sub: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 17 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e8eaed' },
    part: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    price: { fontSize: 13, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#81c995' : '#188038' },
    remove: { fontSize: 15, color: Colors.textMuted },
    how: { flexDirection: 'row', gap: 8 },
    way: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: outline() },
    wayOn: { backgroundColor: martInk(), borderColor: martInk() },
    wayText: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, textAlign: 'center' },
    waySub: { fontSize: 11.5, lineHeight: 17, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    wayTextOn: { color: '#ffffff' },
    confirm: { minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: martInk() },
    confirmText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  })
);
