import React, { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, martShop, money, themedStyles } from '@ongarage/shared';
import { useMart, type MartPurchase } from '../../context/MartContext';
import { MOCK_GARAGES } from '../../constants/mockData';
import { martInk } from '../../utils/martInk';
import { outline } from '../../utils/material';
import { ProfileName } from '../ProfileName';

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
      <View style={styles.stop}>
        <Text style={styles.label}>Bank of Ceylon</Text>
        <ProfileName shop={p.offer.shop.id}  style={styles.name}>{p.offer.shop.name}</ProfileName>
        <View style={styles.chips}>
          <CopyChip value={account} label="ගිණුම" a11y="Copy the account number" />
          <CopyChip value={p.purchase.code} label="යොමුව" a11y="Copy the reference" />
        </View>
      </View>
      <Text style={styles.sub}>මුදල ලැබුණු පසු වෙළඳසැල කොටස පිටත් කරයි.</Text>
      <Pressable style={styles.button} onPress={() => payTransfer(p.purchase.id)} accessibilityRole="button" accessibilityLabel="I have transferred">
        <Text style={styles.buttonText}>✓ මම transfer කළා</Text>
      </Pressable>
    </View>
  );
};

/** A value to put into another app: shown in full, copied with one touch. */
const CopyChip: React.FC<{ value: string; label?: string; hideValue?: boolean; a11y: string }> = ({ value, label, hideValue, a11y }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await Clipboard.setStringAsync(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Pressable style={[styles.chip, copied && styles.chipDone]} onPress={copy} accessibilityRole="button" accessibilityLabel={a11y}>
      {!!label && <Text style={styles.chipLabel}>{label}</Text>}
      {!hideValue && <Text style={styles.chipValue}>{value}</Text>}
      <Text style={[styles.chipAction, copied && styles.chipActionDone]}>{copied ? '✓' : '⧉'}</Text>
    </Pressable>
  );
};

/** One end of the Flash: the place, and the two things PickMe asks for. */
const Stop: React.FC<{ end: 'from' | 'to'; name: string; address?: string; phone?: string }> = ({ end, name, address, phone }) => (
  <View style={styles.routeRow}>
    <View style={styles.rail}>
      <View style={[styles.dot, end === 'to' && styles.dotTo]} />
      {end === 'from' && <View style={styles.line} />}
    </View>
    <View style={[styles.stop, styles.flex1, end === 'from' && styles.stopGap]}>
      <Text style={styles.label}>{end === 'from' ? 'ගන්නා තැන' : 'දෙන තැන'}</Text>
      <Text style={styles.name}>{name}</Text>
      {!!address && <Text style={styles.sub}>{address}</Text>}
      <View style={styles.chips}>
        <CopyChip value={address ? `${name}, ${address}` : name} a11y={`Copy the address of ${name}`} label="ලිපිනය" hideValue />
        {!!phone && <CopyChip value={phone} a11y={`Copy the phone number of ${name}`} />}
      </View>
    </View>
  </View>
);

/** The owner books the Flash: the route to put into PickMe, the code for the rider, and "I have booked" so the shop expects them. */
const FlashStep: React.FC<{ purchase: MartPurchase }> = ({ purchase: p }) => {
  const { bookedFlash } = useMart();
  const [vehicleNo, setVehicleNo] = useState('');
  const [adding, setAdding] = useState(false);
  const garage = MOCK_GARAGES.find((g) => g.name === p.delivery?.toGarage);
  const shop = martShop(p.offer.shop.id);
  const code = p.purchase.code;
  return (
    <View style={styles.box} accessibilityLabel="Book PickMe Flash">
      <View>
        <Text style={styles.head}>🛵 PickMe Flash book කරන්න</Text>
        <Text style={styles.sub}>කොටස ඇසුරුම් කර ඇත. PickMe හි මේ විස්තර දෙන්න.</Text>
      </View>
      <View>
        <Stop end="from" name={p.offer.shop.name} address={shop?.address} phone={p.offer.shop.phone} />
        <Stop end="to" name={p.delivery?.toGarage ?? p.delivery?.toPlace ?? ''} address={garage?.address} phone={garage?.phone} />
      </View>
      <View style={styles.code}>
        <Text style={[styles.sub, styles.flex1]}>රියදුරු වෙළඳසැලේදී කියන අංකය</Text>
        <Text style={styles.codeValue} selectable>{code.slice(0, 3)} {code.slice(3)}</Text>
      </View>
      {adding ? (
        <TextInput style={styles.input} autoFocus value={vehicleNo} onChangeText={setVehicleNo} placeholder="රියදුරුගේ වාහන අංකය" placeholderTextColor={Colors.textMuted} autoCapitalize="characters" accessibilityLabel="Rider vehicle number" />
      ) : (
        <Pressable style={styles.add} onPress={() => setAdding(true)} accessibilityRole="button" accessibilityLabel="Add the rider's vehicle number">
          <Text style={styles.addText}>＋ රියදුරුගේ වාහන අංකය (කැමති නම්)</Text>
        </Pressable>
      )}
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
    // Amber edge, as on the job card: this one is the owner's to do.
    box: { gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(245, 158, 11, 0.6)', backgroundColor: Colors.bgCard },
    head: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    flex1: { flex: 1 },
    routeRow: { flexDirection: 'row', gap: 10 },
    rail: { width: 12, alignItems: 'center', paddingTop: 5 },
    dot: { width: 11, height: 11, borderRadius: 6, borderWidth: 3, borderColor: martInk() },
    dotTo: { borderRadius: 2, backgroundColor: martInk() },
    line: { flex: 1, width: 2, marginTop: 3, backgroundColor: outline() },
    stop: { gap: 2 },
    stopGap: { paddingBottom: 14 },
    label: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    name: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
    chip: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 22, backgroundColor: Colors.subtleFill },
    chipDone: { backgroundColor: 'rgba(16, 185, 129, 0.16)' },
    chipLabel: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    chipValue: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipAction: { fontSize: 15, color: Colors.textMuted },
    chipActionDone: { color: Colors.successText },
    code: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: Colors.subtleFill },
    codeValue: { fontSize: 22, lineHeight: 30, fontFamily: FONTS.titleBold, letterSpacing: 1, color: Colors.textMain },
    add: { minHeight: 44, justifyContent: 'center' },
    addText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    input: { minHeight: 44, borderRadius: 12, borderWidth: 1.5, borderColor: outline(), paddingHorizontal: 12, fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    button: { minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: martInk() },
    buttonText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  })
);
