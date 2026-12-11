import { EmptyPage } from '../EmptyPage';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cartLeftMin, Colors, PartTypeChip, FONTS, getThemeMode, groupCartByShop, money, themedStyles } from '@ongarage/shared';
import { useMart, type CartLine, type MartEnquiry } from '../../context/MartContext';
import { elevation1, outline } from '../../utils/material';
import { PartCheckout } from './PartCheckout';
import { useWorkshops } from '../../context/WorkshopContext';
import { ThreadSheet, type ThreadTarget } from './ThreadSheet';
import { martInk } from '../../utils/martInk';

/**
 * The cart of a request: for each part the shop the owner picked (the cheapest or whichever they like), grouped by shop with what each shop's part is (type, brand, warranty) and
 * its price. The parts that came from the "cheapest for every part" quotation are shown apart, in a light green box of their own. Every shop's parts are confirmed on their own
 * within the hour; confirming reserves them there and opens the chat with that shop, where the part details and that it is really there are checked.
 */
export const CartPanel: React.FC<{ items: MartEnquiry[]; /** The chat after the last confirmation was closed: nothing is left to show. */ onDone?: () => void }> = ({ items, onDone }) => {
  const { cart, offers, removeFromCart, restoreToCart, confirmCart } = useMart();
  const [thread, setThread] = useState<ThreadTarget | null>(null);
  // The box being checked out: its parts are asked about where they go, one step at a time.
  const [buying, setBuying] = useState<{ shopId: string; cheapest: boolean } | null>(null);
  const { workshops } = useWorkshops();
  // The last part taken out, so it can be put back.
  const [removed, setRemoved] = useState<{ line: CartLine; name: string } | null>(null);
  const [terms, setTerms] = useState(false);
  const ids = items.map((m) => m.enquiry.id);
  const mine = cart.filter((l) => ids.includes(l.enquiryId));
  const groups = groupCartByShop(mine.filter((l) => !l.cheapest));
  const cheapGroups = groupCartByShop(mine.filter((l) => l.cheapest));
  const now = Date.now();
  const nameOf = (enquiryId: string) => items.find((m) => m.enquiry.id === enquiryId)?.enquiry.briefs[0]?.name ?? '';
  const total = mine.reduce((t, l) => t + (offers.find((o) => o.id === l.offerId)?.total ?? 0), 0);
  // What a box can do: a garage is offered when every part in it is for jobs at that one garage.
  const contextOf = (lines: CartLine[]) => {
    const refs = lines.map((l) => items.find((m) => m.enquiry.id === l.enquiryId)?.enquiry.jobRef);
    const one = refs[0] && refs.every((r) => r?.garage.id === refs[0]!.garage.id) ? refs[0] : undefined;
    return {
      garage: one?.garage.name,
      atGarage: !!one && !!workshops[one.bookingId]?.progress.stays,
      delivery: lines.map((l) => offers.find((o) => o.id === l.offerId)?.delivery).find(Boolean),
      priced: lines.every((l) => !!offers.find((o) => o.id === l.offerId)?.total),
      km: offers.find((o) => o.id === lines[0]?.offerId)?.shop.distanceKm ?? 0,
    };
  };

  const renderGroup = (g: (typeof groups)[number], cheapest: boolean) => {
    const shop = offers.find((o) => o.shop.id === g.shopId)?.shop;
    const sum = g.lines.reduce((t, l) => t + (offers.find((o) => o.id === l.offerId)?.total ?? 0), 0);
    const left = Math.min(...g.lines.map((l) => cartLeftMin(l.addedAt, now)));
    const key = `${cheapest}-${g.shopId}`;
    return (
      <View key={key} style={[styles.card, cheapest && styles.cardMix]} accessibilityLabel={`Cart ${shop?.name ?? g.shopId}`}>
        <Text style={styles.shop} numberOfLines={1}>{shop?.name ?? g.shopId}</Text>
        {/* What happens at the end of the hour: the part drops out of the cart. */}
        <Text style={[styles.timer, left <= 10 && styles.timerLate]}>{`⏳\u00a0මිනි.\u00a0${left}\u00a0කින්\u00a0ඉවත්\u00a0වේ · තවම\u00a0වෙන්\u00a0කර\u00a0නැත`}</Text>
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
        <Text style={styles.pay}>දැන් ගෙවීමක් නැත</Text>
        <Pressable
          style={styles.confirm}
          onPress={() => setBuying({ shopId: g.shopId, cheapest })}
          accessibilityLabel={`Confirm the order at ${shop?.name ?? g.shopId}`}
        >
          <Text style={styles.confirmText}>✓ තහවුරු කරන්න{sum ? ` · ${money(sum)}` : ''}</Text>
        </Pressable>
        <Text style={[styles.sub, styles.center]}>{'ඊළඟට: කොටස ලබා ගන්නේ\u00a0කෙසේද'}</Text>
      </View>
    );
  };

  return (
    <>
      <View style={styles.panel}>
        {/* With one box its button already says the total. */}
        {groups.length + cheapGroups.length > 1 && <Text style={styles.sub}>කොටස් {mine.length} ක් · LKR {total.toLocaleString()}</Text>}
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
        {mine.length === 0 && <EmptyPage inline icon="🛒" title="Cart එක හිස්" text={'වෙළඳසැලක පිළිතුරක\nCart\u00a0එකට\u00a0දමන්න ඔබන්න.'} />}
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
            <Text style={styles.rule}>💳 ගෙවන්නේ වෙළඳසැලට: කවුන්ටරයේදී, ලැබුණු විට හෝ එවන්න කලින් bank transfer — app එකෙන් ගෙවීමක් නැත.</Text>
            <Text style={styles.rule}>💬 කොටස් වල විස්තරත්, තොගය තියෙනවාද කියලත් chat එකේදී තහවුරු කරගන්න.</Text>
            <Text style={styles.rule}>🔍 ගැළපෙන්නේ නැත්නම් ප්‍රතික්ෂේප කරන්න — ඔබ ගෙවන්නේ නැත.</Text>
            <Text style={styles.rule}>{'↩️ මිලදී ගත් කොටස දින 7ක් ඇතුළත ආපසු දිය\u00a0හැක.'}</Text>
          </View>
        )}
      </View>
      {(() => {
        const g = buying && (buying.cheapest ? cheapGroups : groups).find((x) => x.shopId === buying.shopId);
        const shop = g && offers.find((o) => o.shop.id === g.shopId)?.shop;
        if (!buying || !g || !shop) return null;
        return (
          <PartCheckout
            visible
            review={false}
            shopName={shop.name}
            items={g.lines.map((l) => {
              const o = offers.find((x) => x.id === l.offerId);
              return { name: nameOf(l.enquiryId), qty: o?.qty ?? 1, price: o?.total ?? 0 };
            })}
            context={contextOf(g.lines)}
            onClose={() => setBuying(null)}
            onConfirm={(c) => {
              setBuying(null);
              const eid = confirmCart(g.shopId, buying.cheapest, c.fulfilment, c.plan);
              if (eid) setThread({ enquiryId: eid, shop });
            }}
          />
        );
      })()}
      <ThreadSheet target={thread} onClose={() => { setThread(null); if (!mine.length) onDone?.(); }} />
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
    timer: { alignSelf: 'flex-start', fontSize: 11.5, lineHeight: 17, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, overflow: 'hidden', fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#fdd663' : '#b45309', backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    timerLate: { color: getThemeMode() === 'dark' ? '#f28b82' : '#b91c1c', backgroundColor: 'rgba(239, 68, 68, 0.14)' },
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
    confirm: { minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: martInk() },
    confirmText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  })
);
