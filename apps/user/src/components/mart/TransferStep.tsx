import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, money, themedStyles } from '@ongarage/shared';
import { useMart, type MartPurchase } from '../../context/MartContext';
import { martInk } from '../../utils/martInk';
import { outline } from '../../utils/material';

/** The shop sends only after the money arrives: the account, the amount and the owner's "I have transferred". Parts of one order are paid together. */
export const TransferStep: React.FC<{ purchase: MartPurchase }> = ({ purchase: p }) => {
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

/** A delivery waiting for the owner's transfer. */
export const awaitsTransfer = (p: MartPurchase) => p.stage === 'reserved' && p.delivery?.payWay === 'transfer' && !p.delivery.paidAt;

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { gap: 6, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: outline(), backgroundColor: Colors.bgCard },
    head: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    text: { fontSize: 13, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    sub: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    button: { minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: martInk() },
    buttonText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  })
);
