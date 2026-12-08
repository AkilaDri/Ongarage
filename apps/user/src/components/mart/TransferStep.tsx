import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, martShop, money, themedStyles } from '@ongarage/shared';
import { useMart, type MartPurchase } from '../../context/MartContext';
import { MOCK_GARAGES } from '../../constants/mockData';
import { martInk } from '../../utils/martInk';
import { outline } from '../../utils/material';

/** The shop sends only after the money arrives: the account, the amount and the owner's "I have transferred". Parts of one order are paid together. */
export const TransferStep: React.FC<{ purchase: MartPurchase }> = ({ purchase: p }) =>
  awaitsFlash(p) ? <FlashStep purchase={p} /> : <Transfer purchase={p} />;

const Transfer: React.FC<{ purchase: MartPurchase }> = ({ purchase: p }) => {
  const { purchases, payTransfer } = useMart();
  const group = p.purchase.groupId ? purchases.filter((x) => x.purchase.groupId === p.purchase.groupId && x.stage === 'reserved') : [p];
  const due = group.reduce((t, x) => t + x.offer.total + (x.delivery?.fee ?? 0), 0);
  const account = p.offer.shop.phone.replace(/\D/g, '').padStart(10, '0');
  return (
    <View style={styles.box} accessibilityLabel={`Bank transfer to ${p.offer.shop.name}`}>
      <Text style={styles.head}>🏦 {money(due)} transfer කරන්න</Text>
      <Text style={styles.text} selectable>
        Bank of Ceylon · {p.offer.shop.name}{'\n'}ගිණුම් අංකය {account} · යොමුව {p.purchase.code}
      </Text>
      <Text style={styles.sub}>මුදල ලැබුණු පසු වෙළඳසැල කොටස පිටත් කරයි.</Text>
      <Pressable style={styles.button} onPress={() => payTransfer(p.purchase.id)} accessibilityRole="button" accessibilityLabel="I have transferred">
        <Text style={styles.buttonText}>✓ මම transfer කළා</Text>
      </Pressable>
    </View>
  );
};

/** The owner books the Flash: what to put into PickMe, and "I have booked" so the shop expects the rider. */
const FlashStep: React.FC<{ purchase: MartPurchase }> = ({ purchase: p }) => {
  const { bookedFlash } = useMart();
  const [vehicleNo, setVehicleNo] = useState('');
  const garage = MOCK_GARAGES.find((g) => g.name === p.delivery?.toGarage);
  const shop = martShop(p.offer.shop.id);
  const to = p.delivery?.toGarage ? [p.delivery.toGarage, garage?.address, garage?.phone] : [p.delivery?.toPlace];
  return (
    <View style={styles.box} accessibilityLabel="Book PickMe Flash">
      <Text style={styles.head}>🛵 දැන් PickMe Flash book කරන්න</Text>
      <Text style={styles.sub}>PickMe app එකේ Flash තෝරා මේ විස්තර දෙන්න.</Text>
      <Text style={styles.text} selectable>
        ගන්නා තැන: {[p.offer.shop.name, shop?.address, p.offer.shop.phone].filter(Boolean).join(' · ')}
      </Text>
      <Text style={styles.text} selectable>
        දෙන තැන: {to.filter(Boolean).join(' · ')}
      </Text>
      <Text style={styles.text} selectable>
        ඇණවුම් අංකය (රියදුරු වෙළඳසැලේදී කියයි): {p.purchase.code}
      </Text>
      <TextInput style={styles.input} value={vehicleNo} onChangeText={setVehicleNo} placeholder="රියදුරුගේ වාහන අංකය (කැමති නම්)" placeholderTextColor={Colors.textMuted} autoCapitalize="characters" accessibilityLabel="Rider vehicle number" />
      <Pressable style={styles.button} onPress={() => bookedFlash(p.purchase.id, vehicleNo.trim() || undefined)} accessibilityRole="button" accessibilityLabel="I have booked the Flash">
        <Text style={styles.buttonText}>✓ මම Flash book කළා</Text>
      </Pressable>
    </View>
  );
};

const awaitsFlash = (p: MartPurchase) => p.stage === 'reserved' && p.delivery?.flash?.by === 'owner' && !!p.delivery.flash.packedAt && !p.delivery.flash.bookedAt;

/** A delivery waiting for the owner: their transfer, or their Flash booking. */
export const awaitsOwner = (p: MartPurchase) => (p.stage === 'reserved' && p.delivery?.payWay === 'transfer' && !p.delivery.paidAt) || awaitsFlash(p);

/** Where a delivery that has not left yet stands. */
export const preparingText = (p: MartPurchase) => {
  const d = p.delivery;
  if (d?.payWay === 'transfer' && !d.paidAt) return '⏳ ඔබේ transfer එක බලාපොරොත්තුවෙන්';
  if (!d?.flash?.packedAt) return '⏳ වෙළඳසැල ඇසුරුම් කරමින්';
  if (d.flash.bookedAt) return `⏳ Flash රියදුරු${d.flash.vehicleNo ? ` (${d.flash.vehicleNo})` : ''} වෙළඳසැලට එනතුරු`;
  return d.flash.by === 'owner' ? '📦 ඇසුරුම් කළා · Flash book කරන්න' : '📦 ඇසුරුම් කළා · වෙළඳසැල Flash book කරයි';
};

/** Who is carrying a part that has left: no arrival time is known for a Flash. */
export const riderText = (p: MartPurchase, now: number) => {
  const d = p.delivery!;
  if (d.flash) return [`PickMe Flash`, d.rider.phone ? d.rider.name : '', d.flash.vehicleNo, d.flash.by === 'owner' ? 'PickMe හි බලන්න' : ''].filter(Boolean).join(' · ');
  return `${d.rider.name}${p.stage === 'dispatched' ? ` · මිනි. ${Math.max(0, Math.round((d.etaAt - now) / 60000))}කින්` : ''}`;
};

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { gap: 6, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: outline(), backgroundColor: Colors.bgCard },
    head: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    text: { fontSize: 13, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    sub: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    input: { minHeight: 44, borderRadius: 12, borderWidth: 1.5, borderColor: outline(), paddingHorizontal: 12, fontSize: 13.5, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    button: { minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: martInk() },
    buttonText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  })
);
