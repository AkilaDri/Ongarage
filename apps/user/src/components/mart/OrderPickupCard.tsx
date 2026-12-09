import { TransferStep, awaitsOwner, preparingText, riderText } from './TransferStep';
import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, countdown, directionsUrl, FONTS, getThemeMode, LkPlate, martShop, money, SwipeCard, themedStyles } from '@ongarage/shared';
import type { MartPurchase, PurchaseStage } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { requestStyles } from './SingleRequestCard';
import { martInk, martSwap } from '../../utils/martInk';
import { ProfileName } from '../ProfileName';

/** The shop's chat, drawn as a speech bubble so it is not taken for a phone call. */
export const ChatBubbleButton: React.FC<{ onPress: () => void; label: string }> = ({ onPress, label }) => (
  <Pressable style={styles.chat} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={getThemeMode() === 'dark' ? '#8db1ff' : martInk()} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 11.5a8.4 8.4 0 01-12.2 7.5L3 21l2-5.3A8.4 8.4 0 1121 11.5z" />
      <Path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01" strokeWidth={2.6} />
    </Svg>
  </Pressable>
);

const PICKUP: PurchaseStage[] = ['reserved', 'ready', 'bought'];
const DELIVERY: PurchaseStage[] = ['reserved', 'dispatched', 'arrived', 'bought'];
const PICKUP_LABEL: Partial<Record<PurchaseStage, string>> = { reserved: 'වෙළඳසැල සූදානම් කරයි', ready: 'කවුන්ටරයේ සූදානම්' };
const DELIVERY_LABEL: Partial<Record<PurchaseStage, string>> = { reserved: 'වෙළඳසැල සූදානම් කරයි', dispatched: 'මගදී', arrived: 'දොරකඩ' };
const PART_STATE: Partial<Record<PurchaseStage, string>> = { reserved: '⏳ සූදානම් කරයි', ready: '✓ සූදානම්', dispatched: '🛵 මගදී', arrived: '🚪 දොරකඩ' };

/** The parts one visit (or one delivery) is for: those reserved together share a group, and so one purchase code. */
export const orderKeyOf = (p: MartPurchase) => p.purchase.groupId ?? p.purchase.id;

/**
 * A current order as a card on Activity: the shop, what needs the owner, the parts (each with its own status and check), the progress, and the next action on the card
 * (the code to show; checking a part once it is there). One card for the parts reserved together. Touching a part opens its full record.
 */
export const OrderPickupCard: React.FC<{
  /** The parts of one pickup or delivery that are still going. */
  parts: MartPurchase[];
  now: number;
  onDetails: (purchaseId: string) => void;
  onInspect: (p: MartPurchase) => void;
  onShowCode: () => void;
  onChat: (p: MartPurchase) => void;
  onCancel: (p: MartPurchase) => void;
}> = ({ parts, now, onDetails, onInspect, onShowCode, onChat, onCancel }) => {
  // Until the money or the part has moved, the order can be called off.
  const cancellable = parts.every((p) => (p.purchase.fulfilment === 'delivery' ? p.stage === 'reserved' && !p.delivery?.paidAt : p.stage === 'reserved' || p.stage === 'ready'));
  const { coords } = useUserLocation();
  const first = parts[0];
  const shopInfo = first.offer.shop;
  const shop = martShop(shopInfo.id);
  const delivery = first.purchase.fulfilment === 'delivery';
  const steps = delivery ? DELIVERY : PICKUP;
  // The card stands at its least advanced part.
  const step = Math.max(0, Math.min(...parts.map((p) => steps.indexOf(p.stage)).filter((i) => i >= 0)));
  // While the order waits on the owner, the step says so and their box above carries the details.
  const owed = parts.find(awaitsOwner);
  const stepLabel = owed ? (owed.delivery?.payWay === 'transfer' && !owed.delivery.paidAt ? 'ඔබේ transfer එක තුරු' : 'ඔබ Flash book කරන තුරු') : steps[step] === 'reserved' && first.delivery?.flash?.bookedAt ? 'රියදුරු එනතුරු' : (delivery ? DELIVERY_LABEL : PICKUP_LABEL)[steps[step]];
  const checkable = parts.filter((p) => p.stage === 'ready' || p.stage === 'arrived');
  const holdLeft = Math.min(...parts.map((p) => p.purchase.reservedUntil)) - now;
  const holdOver = !delivery && holdLeft <= 0;
  const attention = holdOver
    ? 'තබා ගන්නා කාලය ඉකුත් විය'
    : checkable.length
      ? delivery
        ? 'රියදුරු පැමිණ ඇත · පරීක්ෂා කරන්න'
        : checkable.length === parts.length
          ? 'සූදානම් · ගොස් පරීක්ෂා කරන්න'
          : `කොටස් ${checkable.length}ක් සූදානම්`
      : null;
  const total = parts.reduce((t, p) => t + p.offer.total, 0);
  const unpriced = parts.some((p) => !p.offer.total);
  const fee = delivery ? parts.reduce((t, p) => t + (p.delivery?.fee ?? 0), 0) : 0;
  const vehicle = first.brief.vehicle;
  const oneVehicle = parts.every((p) => p.brief.vehicle.plate === vehicle.plate);
  const single = parts.length === 1;
  const showCode = !delivery;

  return (
    <SwipeCard style={styles.card} onOpen={() => onDetails(first.purchase.id)}>
      <View style={styles.inner}>
        <View style={styles.head}>
          <View style={requestStyles.avatar}>
            <Text style={requestStyles.avatarText}>{shopInfo.name.charAt(0)}</Text>
          </View>
          <View style={requestStyles.flex1}>
            <ProfileName shop={shopInfo.name}  style={requestStyles.shopName} numberOfLines={2}>
              {shopInfo.name}
            </ProfileName>
            <Text style={requestStyles.rating} numberOfLines={2}>
              <Text style={requestStyles.stars}>★</Text> {shopInfo.rating.toFixed(1)} · {delivery ? (first.delivery?.toGarage || first.delivery?.toPlace ? `${first.delivery.toGarage ?? first.delivery.toPlace} වෙත බෙදාහැරීම` : 'බෙදාහැරීම') : 'කවුන්ටරයෙන් ගැනීම'}
            </Text>
          </View>
          <ChatBubbleButton onPress={() => onChat(first)} label={`Chat with ${shopInfo.name}`} />
        </View>

        {!!attention && (
          <View style={[styles.attention, holdOver && styles.attentionBad]}>
            <Text style={[styles.attentionText, holdOver && styles.attentionTextBad]}>{attention}</Text>
          </View>
        )}

        {/* The next action comes before the list, so the code is reached without scrolling past the parts. */}
        {(showCode || (single && checkable.length > 0)) && (
          <View style={styles.actions}>
            {showCode && (
              <Pressable style={[requestStyles.action, styles.main, styles.codeButton]} onPress={onShowCode} accessibilityRole="button" accessibilityLabel={`Show the code for ${shopInfo.name}`}>
                <Text style={[requestStyles.actionText, styles.codeText]} numberOfLines={1}>🔑 කේතය පෙන්වන්න</Text>
              </Pressable>
            )}
            {single && checkable.length > 0 && (
              <Pressable style={[requestStyles.action, requestStyles.actionMain, styles.main, styles.half]} onPress={() => onInspect(first)} accessibilityRole="button" accessibilityLabel={`Check ${first.brief.name}`}>
                <Text style={[requestStyles.actionText, requestStyles.actionMainText]} numberOfLines={1}>🔍 පරීක්ෂා කරන්න</Text>
              </Pressable>
            )}
          </View>
        )}

        {owed && <TransferStep purchase={owed} />}

        <View style={styles.box}>
          {parts.map((p) => (
            <View key={p.purchase.id} style={styles.part}>
              <Pressable style={styles.partRow} onPress={() => onDetails(p.purchase.id)} accessibilityRole="button" accessibilityLabel={`Order ${p.brief.name}`}>
                <View style={requestStyles.flex1}>
                  <Text style={styles.partName} numberOfLines={2}>
                    {p.brief.name} ×{p.offer.qty}
                  </Text>
                  <Text style={requestStyles.billSub}>
                    {p.offer.partType}
                    {single ? '' : ` · ${PART_STATE[p.stage] ?? ''}`}
                  </Text>
                  {!oneVehicle && <Text style={requestStyles.billSub}>{p.brief.vehicle.name} · {p.brief.vehicle.plate}</Text>}
                </View>
                <Text style={styles.partPrice}>{p.offer.total ? money(p.offer.total) : 'කවුන්ටරයේදී'}</Text>
              </Pressable>
              {!single && (p.stage === 'ready' || p.stage === 'arrived') && (
                <Pressable style={[requestStyles.action, styles.partCheck]} onPress={() => onInspect(p)} accessibilityRole="button" accessibilityLabel={`Check ${p.brief.name}`}>
                  <Text style={requestStyles.actionText}>🔍 මේ කොටස පරීක්ෂා කරන්න</Text>
                </Pressable>
              )}
            </View>
          ))}
          {(!single || fee > 0) && (
            <>
              <View style={requestStyles.rule} />
              <View style={styles.totalRow}>
                <Text style={requestStyles.priceLabel}>{fee > 0 ? 'මුළු · බෙදාහැරීම සමඟ' : `කොටස් ${parts.length} · එකතුව`}</Text>
                <Text style={styles.total}>{total ? `${money(total + fee)}${unpriced ? ' +' : ''}` : 'කවුන්ටරයේදී'}</Text>
              </View>
            </>
          )}
          {oneVehicle && (
            <View style={styles.vehicle}>
              <LkPlate plate={vehicle.plate} small />
              <Text style={requestStyles.muted} numberOfLines={1}>
                {vehicle.name}
              </Text>
            </View>
          )}
        </View>

        <View accessibilityLabel={`Order progress ${step + 1} of ${steps.length}`}>
          <View style={styles.bars}>
            {steps.map((s, i) => (
              <View key={s} style={[styles.bar, i < step && styles.barDone, i === step && styles.barNow]} />
            ))}
          </View>
          <Text style={requestStyles.muted}>
            පියවර {step + 1}/{steps.length} · <Text style={styles.stepNow}>{stepLabel}</Text>
          </Text>
        </View>

        {delivery && first.delivery && !owed && (
          <View style={styles.rider}>
            <Text style={[requestStyles.muted, requestStyles.flex1]}>
              {first.stage === 'reserved' ? preparingText(first) : `🛵 ${riderText(first, now)}`}
              {first.delivery.fee ? ` · බෙදාහැරීම ${money(first.delivery.fee)}` : ''}
            </Text>
            {!!first.delivery.rider.phone && first.stage !== 'reserved' && (
            <Pressable style={styles.call} onPress={() => Linking.openURL(`tel:${first.delivery!.rider.phone}`)} accessibilityRole="button" accessibilityLabel="Call the rider">
              <Text style={requestStyles.link}>📞 අමතන්න</Text>
            </Pressable>
            )}
          </View>
        )}

        {/* The rule before the money: nothing is paid until the part has been looked at. */}
        <View style={styles.note}>
          {!delivery && !holdOver && <Text style={styles.hold}>🔒 වෙළඳසැල තවත් {countdown(holdLeft)} තබා ගනී</Text>}
          {holdOver && <Text style={styles.holdBad}>වෙළඳසැල හා සම්බන්ධ වන්න</Text>}
          <Text style={requestStyles.muted}>{!delivery ? 'කොටස පරීක්ෂා කර කවුන්ටරයේ ගෙවන්න' : first.delivery?.payWay === 'transfer' ? (first.delivery.toGarage ? 'ගරාජය කොටස පරීක්ෂා කරයි' : 'ලැබුණු විට කොටස පරීක්ෂා කරන්න') : 'ලැබුණු විට කොටස පරීක්ෂා කර ගෙවන්න'}</Text>
        </View>

        <View style={styles.foot}>
          {!delivery && !!shop ? (
            <Pressable style={styles.call} onPress={() => Linking.openURL(directionsUrl(shop.coords, coords))} accessibilityRole="button" accessibilityLabel={`Directions to ${shopInfo.name}`}>
              <Text style={requestStyles.link}>🗺️ දිශාවන්</Text>
            </Pressable>
          ) : (
            <View />
          )}
          <Pressable style={styles.call} onPress={() => onDetails(first.purchase.id)} accessibilityRole="button" accessibilityLabel={`Order details ${shopInfo.name}`}>
            <Text style={requestStyles.link}>විස්තර ›</Text>
          </Pressable>
        </View>
        {cancellable && (
          <Pressable style={styles.cancel} onPress={() => onCancel(parts[0])} accessibilityRole="button" accessibilityLabel={`Cancel the order at ${shopInfo.name}`}>
            <Text style={styles.cancelText}>ඇණවුම අවලංගු කරන්න</Text>
          </Pressable>
        )}
      </View>
    </SwipeCard>
  );
};

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  return StyleSheet.create({
    cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    cancelText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    card: { backgroundColor: Colors.bgCard, borderRadius: 26, borderWidth: 1, borderColor: dark ? Colors.borderColor : '#f3f4f6', shadowColor: martInk(), shadowOffset: { width: 0, height: 10 }, shadowOpacity: dark ? 0.4 : 0.16, shadowRadius: 22, elevation: 6 },
    inner: { gap: 12, padding: 14 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    chat: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? 'rgba(141, 177, 255, 0.16)' : martSwap('#eff6ff') },
    attention: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    attentionBad: { backgroundColor: 'rgba(239, 68, 68, 0.12)' },
    attentionText: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyBold, color: '#b45309' },
    attentionTextBad: { color: Colors.errorText },
    box: { gap: 4, padding: 12, borderRadius: 16, backgroundColor: Colors.subtleFill },
    part: { gap: 6 },
    partRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, minHeight: 44, paddingVertical: 2 },
    partName: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    partPrice: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    // The shared button grows along a row; under a part it keeps its own height.
    partCheck: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', alignSelf: 'stretch', marginBottom: 8 },
    totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    total: { fontSize: 18, fontFamily: FONTS.titleBold, color: Colors.success },
    vehicle: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    bars: { flexDirection: 'row', gap: 4, marginBottom: 6 },
    bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: dark ? Colors.borderColor : '#dfe3ea' },
    barDone: { backgroundColor: '#059669' },
    barNow: { backgroundColor: '#d97706' },
    stepNow: { fontFamily: FONTS.bodyBold, color: '#b45309' },
    rider: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    actions: { flexDirection: 'row', gap: 8 },
    main: { borderRadius: 24, height: 48 },
    half: { flex: 1, paddingHorizontal: 4 },
    codeButton: { flex: 1.15, paddingHorizontal: 4, backgroundColor: dark ? 'rgba(16, 185, 129, 0.2)' : '#bbf7d0' },
    codeText: { color: dark ? Colors.textMain : '#15803d' },
    note: { gap: 2 },
    hold: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    holdBad: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    call: { minHeight: 44, justifyContent: 'center' },
  });
});
