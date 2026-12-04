import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, formatDate, getThemeMode, LkPlate, money, MoneyText, themedStyles } from '@ongarage/shared';
import { useMart, type MartPurchase } from '../../context/MartContext';
import { CallIconButton } from '../CallIconButton';
import { outline } from '../../utils/material';
import { TxnTag } from '../TxnTag';
import { ChatBubbleButton } from './OrderPickupCard';
import { requestStyles } from './SingleRequestCard';

/** A bought part as a finished record, with the completed job report's order and spacing: who and when, what and for how much, then the bill, the cover and the rating. */
export const BoughtOrderBody: React.FC<{ order: MartPurchase; canReturn: boolean; onChat: () => void }> = ({ order: p, canReturn, onChat }) => {
  const { rate } = useMart();
  const o = p.offer;
  const vehicle = p.brief.vehicle;
  const fee = p.delivery?.fee ?? 0;
  const total = o.total ? money(o.total + fee) : 'මිල කවුන්ටරයේදී';

  const row = (label: string, value: string, strong?: boolean) => (
    <View style={styles.rowBetween}>
      <Text style={[styles.sub, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.sub, styles.value, strong && styles.strong]}>{value}</Text>
    </View>
  );

  return (
    <>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={[requestStyles.avatar, styles.avatar]}>
            <Text style={requestStyles.avatarText}>{o.shop.name.charAt(0)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.who}>{o.shop.name}</Text>
            <Text style={styles.meta}>{`${formatDate(p.purchase.boughtAt!)} මිලදී ගත්තා`}</Text>
          </View>
          <View style={styles.contacts}>
            <CallIconButton phone={o.shop.phone} name="shop" />
            <ChatBubbleButton onPress={onChat} label={`Chat with ${o.shop.name}`} />
          </View>
        </View>
        <View style={styles.softBox}>
          <Text style={styles.title}>{`${p.brief.name} ×${o.qty}`}</Text>
          <Text style={styles.kind}>{`${o.partType}${o.brand ? ` · ${o.brand}` : ''}`}</Text>
          <View style={styles.nameRow}>
            <LkPlate plate={vehicle.plate} small />
            <Text style={styles.vehicleName}>{vehicle.name}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>මුළු මුදල</Text>
            <MoneyText icon={!!o.total} style={styles.price}>{total}</MoneyText>
          </View>
        </View>
        <Text style={styles.facts}>🛡️ {p.warrantyUntil ? `වගකීම ${formatDate(p.warrantyUntil)} දක්වා` : 'වගකීමක් නැත'}</Text>
        <TxnTag kind="ORD" source={p.purchase.id} />
      </View>

      {!!p.purchase.jobRef && <Text style={styles.ref}>🤝 {p.purchase.jobRef.garage.name} නිර්දේශ කළා — ඔබ මිලදී ගත් විට ගරාජයට දැනුම් දෙයි</Text>}

      {!!o.total && (
        <>
          <Text style={styles.section}>බිල සහ ගෙවීම</Text>
          <View style={styles.card}>
            {row(`${p.brief.name} ×${o.qty}`, money(o.total))}
            {fee > 0 && row('🛵 බෙදාහැරීම', money(fee))}
            <View style={styles.line} />
            {row('මුළු මුදල', total, true)}
          </View>
        </>
      )}

      <Text style={styles.section}>වගකීම සහ ආපසු දීම</Text>
      <View style={styles.card}>
        {row('↩️ ආපසු දීම', canReturn ? `${formatDate(p.purchase.returnBy!)} දක්වා` : 'කාලය අවසන්')}
        <View style={styles.line} />
        {row('🧾 බිල්පත', String(p.purchase.invoiceNo))}
      </View>

      <Text style={styles.section}>ඔබගේ සමාලෝචනය</Text>
      <View style={styles.card}>
        {p.rating ? (
          <Text style={styles.stars}>
            {'★'.repeat(p.rating.stars)}
            {'☆'.repeat(5 - p.rating.stars)}
          </Text>
        ) : (
          <View style={styles.rowBetween}>
            <Text style={styles.sub}>වෙළඳසැලට ශ්‍රේණි දෙන්න</Text>
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} style={styles.starTap} onPress={() => rate(p.purchase.id, n)} accessibilityRole="button" accessibilityLabel={`Rate ${n} stars`}>
                  <Text style={styles.star}>☆</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
    </>
  );
};

// The numbers are the completed job report's (RecordDetailView, CompletedRecord).
const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  return StyleSheet.create({
    card: { gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 26, borderWidth: 1, borderColor: dark ? Colors.borderColor : '#f3f4f6', backgroundColor: dark ? Colors.bgCard : '#ffffff', shadowColor: '#1e3a8a', shadowOffset: { width: 0, height: 10 }, shadowOpacity: dark ? 0.6 : 0.16, shadowRadius: 22, elevation: 6 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 44, height: 44, borderRadius: 22 },
    flex1: { flex: 1 },
    contacts: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingTop: 2 },
    who: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    meta: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
    softBox: { gap: 10, padding: 12, borderRadius: 22, backgroundColor: dark ? Colors.subtleFill : '#f1f1f2' },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    kind: { fontSize: 13.5, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: -10 },
    nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    vehicleName: { fontSize: 13.5, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: dark ? Colors.borderColor : '#e2e2e6' },
    priceLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    price: { fontSize: 22, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.success },
    facts: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    ref: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    section: { fontSize: 16, fontFamily: FONTS.bodyBold, color: Colors.textMain, marginTop: 12, marginBottom: 2 },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    line: { height: 1, backgroundColor: outline() },
    sub: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20, flexShrink: 1 },
    value: { textAlign: 'right' },
    strong: { fontFamily: FONTS.bodyBold, color: Colors.textMain },
    starRow: { flexDirection: 'row' },
    starTap: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
    star: { fontSize: 24, color: Colors.warning },
    stars: { fontSize: 20, lineHeight: 28, color: Colors.warning },
  });
});
