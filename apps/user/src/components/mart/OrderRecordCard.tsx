import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, formatDate, FONTS, getThemeMode, LkPlate, money, SwipeCard, themedStyles, formatDateYear } from '@ongarage/shared';
import type { MartPurchase } from '../../context/MartContext';
import { ChatBubbleButton } from './OrderPickupCard';
import { requestStyles } from './SingleRequestCard';
import { martInk } from '../../utils/martInk';
import { ProfileName } from '../ProfileName';

/** What happened to an order that ended without the part, in the owner's words, with what it means for their money. */
const ENDED: Partial<Record<MartPurchase['stage'], { badge: string; text: (p: MartPurchase) => string }>> = {
  released: { badge: '✕ අවලංගු', text: () => 'වෙන් කිරීම අවසන් විය. ඔබ කිසිවක් ගෙවූයේ නැත.' },
  rejected: { badge: '✕ ප්‍රතික්ෂේප', text: (p) => `ඔබ කොටස ප්‍රතික්ෂේප කළා${p.purchase.rejectedReason ? ` — ${p.purchase.rejectedReason}` : ''}. ඔබ කිසිවක් ගෙවූයේ නැත.` },
  returned: { badge: '↩ ආපසු දුන්නා', text: (p) => `ඔබ කොටස ආපසු දුන්නා${p.returnReason ? ` — ${p.returnReason}` : ''}. වෙළඳසැල පරීක්ෂා කර මුදල ආපසු දෙයි.` },
};

/**
 * An order that is over, as a completed or cancelled card on Activity. A bought part shows what protects it (warranty, the last day to return it), the owner's rating
 * and the way to a garage to fit it; one that ended without the part says why, and leads to another shop while its request is still open.
 */
export const OrderRecordCard: React.FC<{
  order: MartPurchase;
  now: number;
  onDetails: () => void;
  onChat: () => void;
  onRate: () => void;
  onFit: () => void;
  /** Given while the part's request is open again, so another shop's offer can be chosen. */
  onChooseShop?: () => void;
}> = ({ order: p, now, onDetails, onChat, onRate, onFit, onChooseShop }) => {
  const o = p.offer;
  const bought = p.stage === 'bought';
  const ended = ENDED[p.stage];
  const vehicle = p.brief.vehicle;
  const fee = p.delivery?.fee ?? 0;
  const canReturn = bought && (p.purchase.returnBy ?? 0) > now;

  return (
    <SwipeCard style={styles.card} onOpen={onDetails}>
      <View style={styles.inner}>
        <View style={styles.head}>
          <View style={requestStyles.avatar}>
            <Text style={requestStyles.avatarText}>{o.shop.name.charAt(0)}</Text>
          </View>
          <View style={requestStyles.flex1}>
            <ProfileName shop={o.shop.id}  style={requestStyles.shopName} numberOfLines={2}>
              {o.shop.name}
            </ProfileName>
            <Text style={requestStyles.rating} numberOfLines={1}>
              {formatDate(bought ? p.purchase.boughtAt! : p.createdAt)}
            </Text>
          </View>
          <ChatBubbleButton onPress={onChat} label={`Chat with ${o.shop.name}`} />
        </View>

        <Pressable style={styles.box} onPress={onDetails} accessibilityRole="button" accessibilityLabel={`Order ${p.brief.name}`}>
          <View style={styles.row}>
            <View style={requestStyles.flex1}>
              <Text style={styles.part} numberOfLines={2}>
                {p.brief.name} ×{o.qty}
              </Text>
              <Text style={requestStyles.billSub}>{o.partType}{fee && bought ? ` · බෙදාහැරීම ${money(fee)} ඇතුළුව` : ''}</Text>
            </View>
            <Text style={[styles.price, bought && styles.paid]}>{o.total ? money(o.total + (bought ? fee : 0)) : 'කවුන්ටරයේදී'}</Text>
          </View>
          <View style={styles.vehicle}>
            <LkPlate plate={vehicle.plate} small />
            <Text style={requestStyles.muted} numberOfLines={1}>
              {vehicle.name}
            </Text>
          </View>
        </Pressable>

        <View style={[styles.badge, bought ? styles.badgeDone : styles.badgeEnded]}>
          <Text style={[styles.badgeText, { color: bought ? Colors.successText : Colors.errorText }]}>{bought ? '✓ මිලදී ගත්තා' : ended?.badge}</Text>
        </View>

        {!!ended && <Text style={requestStyles.facts}>{ended.text(p)}</Text>}

        {bought && (
          <View style={styles.cover}>
            <Text style={requestStyles.facts}>🛡️ {p.warrantyUntil ? `වගකීම ${formatDateYear(p.warrantyUntil)} දක්වා` : 'වගකීමක් නැත'}</Text>
            <Text style={requestStyles.muted}>{canReturn ? `↩️ ආපසු දීමට ${formatDate(p.purchase.returnBy!)} දක්වා` : 'ආපසු දීමේ කාලය අවසන්'}</Text>
          </View>
        )}

        {bought && (
          <View style={styles.actions}>
            {p.rating ? (
              <View style={styles.rated}>
                <Text style={styles.stars}>
                  {'★'.repeat(p.rating.stars)}
                  {'☆'.repeat(5 - p.rating.stars)}
                </Text>
              </View>
            ) : (
              <Pressable style={[requestStyles.action, styles.button]} onPress={onRate} accessibilityRole="button" accessibilityLabel={`Rate the shop for ${p.brief.name}`}>
                <Text style={requestStyles.actionText}>☆ ශ්‍රේණි දෙන්න</Text>
              </Pressable>
            )}
            <Pressable style={[requestStyles.action, requestStyles.actionMain, styles.button, styles.wide]} onPress={onFit} accessibilityRole="button" accessibilityLabel="Find a garage to fit the part">
              <Text style={[requestStyles.actionText, requestStyles.actionMainText]} numberOfLines={1}>
                🔩 ගරාජයක් සොයන්න
              </Text>
            </Pressable>
          </View>
        )}

        {!!onChooseShop && (
          <Pressable style={[requestStyles.action, requestStyles.actionMain, styles.button, styles.full]} onPress={onChooseShop} accessibilityRole="button" accessibilityLabel={`Choose another shop for ${p.brief.name}`}>
            <Text style={[requestStyles.actionText, requestStyles.actionMainText]}>වෙනත් වෙළඳසැලක් තෝරන්න ›</Text>
          </Pressable>
        )}

        <Pressable style={styles.corner} onPress={onDetails} accessibilityRole="button" accessibilityLabel={`Order details ${p.brief.name}`}>
          <Text style={requestStyles.link}>විස්තර ›</Text>
        </Pressable>
      </View>
    </SwipeCard>
  );
};

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  return StyleSheet.create({
    card: { backgroundColor: Colors.bgCard, borderRadius: 26, borderWidth: 1, borderColor: dark ? Colors.borderColor : '#f3f4f6', shadowColor: martInk(), shadowOffset: { width: 0, height: 10 }, shadowOpacity: dark ? 0.4 : 0.16, shadowRadius: 22, elevation: 6 },
    inner: { gap: 10, padding: 14 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    box: { gap: 6, padding: 12, borderRadius: 16, backgroundColor: Colors.subtleFill },
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    part: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    price: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    paid: { fontSize: 18, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.success },
    vehicle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16 },
    badgeDone: { backgroundColor: 'rgba(16, 185, 129, 0.16)' },
    badgeEnded: { backgroundColor: 'rgba(239, 68, 68, 0.12)' },
    badgeText: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyBold },
    cover: { gap: 2 },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    button: { borderRadius: 24, height: 48 },
    wide: { flex: 1.5, paddingHorizontal: 6 },
    full: { flex: 0, flexBasis: 'auto', flexGrow: 0, alignSelf: 'stretch' },
    rated: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    stars: { fontSize: 16, color: Colors.warning, letterSpacing: 1 },
    corner: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
  });
});
