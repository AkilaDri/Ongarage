import { EmptyPage } from '../EmptyPage';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cartLeftMin, Colors, PartTypeChip, FONTS, getThemeMode, groupCartByShop, money, themedStyles } from '@ongarage/shared';
import { useMart, type CartLine, type MartEnquiry } from '../../context/MartContext';
import { elevation1, outline } from '../../utils/material';
import { ThreadSheet, type ThreadTarget } from './ThreadSheet';
import { martInk, martSwap } from '../../utils/martInk';

/**
 * The cart of a request: for each part the shop the owner picked (the cheapest or whichever they like), grouped by shop with what each shop's part is (type, brand, warranty) and
 * its price. The parts that came from the "cheapest for every part" quotation are shown apart, in a light green box of their own. Every shop's parts are confirmed on their own
 * within the hour; confirming reserves them there and opens the chat with that shop, where the part details and that it is really there are checked.
 */
export const CartPanel: React.FC<{ items: MartEnquiry[] }> = ({ items }) => {
  const { cart, offers, removeFromCart, restoreToCart, confirmCart } = useMart();
  const [thread, setThread] = useState<ThreadTarget | null>(null);
  // Which of the cart's boxes are to be delivered; the rest are collected at the shop.
  const [send, setSend] = useState<Record<string, boolean>>({});
  // The last part taken out, so it can be put back.
  const [removed, setRemoved] = useState<{ line: CartLine; name: string } | null>(null);
  const [terms, setTerms] = useState(false);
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
        {/* What happens at the end of the hour: the part drops out of the cart. */}
        <Text style={[styles.timer, left <= 10 && styles.timerLate]}>{`⏳\u00a0මිනි.\u00a0${left}\u00a0කින්\u00a0ඉවත්\u00a0වේ`}</Text>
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
              <Pressable
                style={styles.removeHit}
                onPress={() => {
                  setRemoved({ line: l, name: nameOf(l.enquiryId) });
                  removeFromCart(l.enquiryId);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${nameOf(l.enquiryId)} from the cart`}>
                <Text style={styles.remove}>✕</Text>
              </Pressable>
            </View>
          );
        })}
        {!!delivery && <Text style={styles.ask}>ලබා ගන්නේ කොහොමද?</Text>}
        <View style={styles.how}>
          {([false, true] as const).map((ride) => {
            if (ride && !delivery) return null;
            const on = delivered === ride;
            return (
              <Pressable key={String(ride)} style={[styles.way, on && styles.wayOn]} onPress={() => setSend((s) => ({ ...s, [key]: ride }))} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${ride ? 'Deliver from' : 'Pick up from'} ${shop?.name ?? g.shopId}`}>
                <Text style={styles.wayText}>{`${on ? '✓ ' : ''}${ride ? '🛵 ගෙදරටම' : '🏪 මම ගන්නවා'}`}</Text>
                <Text style={styles.waySub}>{ride && delivery!.fee ? `+${money(delivery!.fee)}` : 'නොමිලේ'}</Text>
              </Pressable>
            );
          })}
        </View>
        {delivered && <Text style={styles.sub}>මිනිත්තු {delivery.etaMin}ක් පමණ · දොරකඩට</Text>}
        <Text style={styles.pay}>{'දැන් ගෙවීමක් නැත · කොටස\u00a0බලා\u00a0ගෙවන්න'}</Text>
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
        <Text style={[styles.sub, styles.center]}>{'ඊළඟට: වෙළඳසැල සමඟ chat\u00a0එක\u00a0ඇරෙයි'}</Text>
      </View>
    );
  };

  return (
    <>
      <View style={styles.panel}>
        {/* With one box its button already says the total. */}
        {groups.length + cheapGroups.length > 1 && <Text style={styles.sub}>කොටස් {mine.length} ක් · LKR {(total + rides).toLocaleString()}{rides ? ' (බෙදාහැරීම සමඟ)' : ''}</Text>}
        {!!removed && !mine.some((l) => l.enquiryId === removed.line.enquiryId) && (
          <View style={styles.undo}>
            <Text style={[styles.rule, styles.flex1]} numberOfLines={2}>{removed.name} ඉවත් කළා</Text>
            <Pressable
              style={styles.link}
              onPress={() => {
                restoreToCart(removed.line);
                setRemoved(null);
              }}
              accessibilityRole="button"
              accessibilityLabel="Undo remove from the cart"
            >
              <Text style={styles.linkText}>ආපසු ගන්න</Text>
            </Pressable>
          </View>
        )}
        {mine.length === 0 && <EmptyPage inline icon="🛒" title="Cart එක හිස්" text={'වෙළඳසැලක පිළිතුරක\nAdd\u00a0to\u00a0cart ඔබන්න.'} />}
        {cheapGroups.length > 0 && (
          <View style={styles.mixWrap} accessibilityLabel="Cheapest for every part">
            <Text style={styles.mixHead}>💰 හැම කොටසකටම අඩුම මිල</Text>
            {cheapGroups.map((g) => renderGroup(g, true))}
          </View>
        )}
        {groups.map((g) => renderGroup(g, false))}
        {/* The full rules, folded; "nothing is paid now" stays above each confirm button. */}
        {mine.length > 0 && (
          <Pressable style={[styles.link, styles.termsLink]} onPress={() => setTerms((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: terms }} accessibilityLabel="How buying works">
            <Text style={styles.linkText}>මිලදී ගැනීමේ කොන්දේසි {terms ? '⌃' : '›'}</Text>
          </Pressable>
        )}
        {mine.length > 0 && terms && (
          <View style={styles.rules}>
            <Text style={styles.rule}>💳 ගෙවන්නේ කොටස පරීක්ෂා කළ පසු, වෙළඳසැලේදී හෝ දොරකඩදී — app එකෙන් ගෙවීමක් නැත.</Text>
            <Text style={styles.rule}>💬 කොටස් වල විස්තරත්, තොගය තියෙනවාද කියලත් chat එකේදී තහවුරු කරගන්න.</Text>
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
    timer: { alignSelf: 'flex-start', fontSize: 11.5, lineHeight: 17, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden', fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#fdd663' : '#b45309', backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    timerLate: { color: getThemeMode() === 'dark' ? '#f28b82' : '#b91c1c', backgroundColor: 'rgba(239, 68, 68, 0.14)' },
    ask: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    pay: { fontSize: 13, lineHeight: 20, textAlign: 'center', fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    center: { textAlign: 'center' },
    undo: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 4, borderRadius: 12, backgroundColor: Colors.subtleFill },
    link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
    termsLink: { alignSelf: 'center' },
    linkText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    removeHit: { width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
    sub: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 17 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e8eaed' },
    part: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    price: { fontSize: 13, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#81c995' : '#188038' },
    remove: { fontSize: 15, color: Colors.textMuted },
    how: { flexDirection: 'row', gap: 8 },
    way: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 6, borderRadius: 12, borderWidth: 2, borderColor: outline() },
    wayOn: { borderColor: martInk(), backgroundColor: getThemeMode() === 'dark' ? 'rgba(138, 180, 248, 0.16)' : martSwap('#eff6ff') },
    wayText: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, textAlign: 'center' },
    waySub: { fontSize: 11.5, lineHeight: 17, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    confirm: { minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: martInk() },
    confirmText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  })
);
