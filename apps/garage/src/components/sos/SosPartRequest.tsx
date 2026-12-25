import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, DEFAULT_SOS_PART, FONTS, Icon, PartTypeChip, softCard, softFill, sosPartFor, sosPartPrice, sosPartShops, themedStyles, type BreakdownId, type SosPartOrder } from '@ongarage/shared';
import { money } from '../../utils/format';
import type { Dispatch } from '../../types';

// Alternatives offered next to the breakdown's own part.
const ALTERNATIVE_PARTS = [DEFAULT_SOS_PART, 'Headlight', 'Fan belt'];

/** Test only (dev builds): a part whose name starts with 'defer' is put aside by the simulated owner. */
const TEST_PARTS = __DEV__ ? [{ name: 'defer test part', price: 500 }] : [];

export type PartOption = { id: string; name: string; price: number };

const STATE_LABEL = { asked: 'පිළිතුර බලා සිටී', owner: 'පාරිභෝගිකයා ගනී', bring: 'ඔබ ගේන්න', ordered: 'ඇණවුම් කළා', deferred: 'පසුවට' } as const;

/** The breakdown's part first, then two alternatives (plus the dev-only test part). Same names and prices as the owner app. */
export const partOptionsFor = (breakdown: BreakdownId): PartOption[] => {
  const primary = sosPartFor(breakdown);
  const alternatives = ALTERNATIVE_PARTS.filter((n) => n !== primary).slice(0, 2);
  return [primary, ...alternatives].map((name) => ({ id: name, name, price: sosPartPrice(name) })).concat(TEST_PARTS.map((p) => ({ id: p.name, ...p })));
};

/**
 * 'කොටසක් අවශ්‍යයි' card in the SOS repairing step: the technician picks a part and the owner's
 * answer shows here (they buy it, the garage brings it and picks the shop, or later). The owner's answer itself is simulated in
 * GarageContext (simulatePartAnswer); this card only shows the state.
 */
export const SosPartRequest: React.FC<{
  dispatch: Dispatch;
  onRequest: (part: PartOption) => void;
  onOrder: (order: SosPartOrder) => void;
}> = ({ dispatch, onRequest, onOrder }) => {
  const options = partOptionsFor(dispatch.request.breakdownId);
  const [picked, setPicked] = useState(options[0].id);
  const req = dispatch.partRequest;
  const asked = req?.status === 'asked';
  // The part list is folded until it is wanted: the repair step's own tasks and button come first.
  const [open, setOpen] = useState(false);
  const canAsk = !req || req.status === 'deferred' || req.status === 'owner';
  const chosen = options.find((o) => o.id === picked) ?? options[0];
  // Shops that can bring the part; none near, the technician's own stock at the reference price.
  const offers: SosPartOrder[] =
    req?.status === 'bring'
      ? sosPartShops(dispatch.request.location.coords, req.name)
          .slice(0, 3)
          .map((r) => r.order)
      : [];
  if (req?.status === 'bring' && !offers.length) offers.push({ shopId: 'own', shopName: 'ඔබේ තොගය', mode: 'delivery', unit: req.price, fee: 0, total: req.price, etaMin: 0 });
  const [shopId, setShopId] = useState('');
  const offer = offers.find((o) => o.shopId === shopId) ?? offers[0];

  return (
    <View style={styles.card}>
      {req && (
        <View style={styles.stateRow}>
          <Text style={[styles.stateLabel, (req.status === 'owner' || req.status === 'ordered') && styles.stateLabelApproved]}>{STATE_LABEL[req.status]}</Text>
          <Text style={styles.stateName}>
            {req.name} · {req.order ? money(req.order.total) : `${money(req.price)} පමණ`}
          </Text>
          {!!req.order && <Text style={styles.stateNote}>{`${req.order.shopName}${req.order.etaMin ? ` · මිනිත්තු ${req.order.etaMin} ක් පමණ` : ''}`}</Text>}
          <PartTypeChip type={req.order?.partType} compact />
          {req.status === 'owner' && <Text style={styles.stateNote}>වෙළඳසැලට පාරිභෝගිකයා ගෙවයි. ඔබේ SOS බිලට එකතු නොවේ.</Text>}
          {req.status === 'ordered' && <Text style={styles.stateNote}>මෙම මුදල SOS බිලට එකතු විය.</Text>}
          {req.status === 'deferred' && <Text style={styles.stateNote}>පාරිභෝගිකයා පසුවට තැබුවා. බිලට එකතු නොවේ.</Text>}
        </View>
      )}

      {!!offer && (
        <>
          <View style={styles.options}>
            {offers.map((o) => {
              const on = o.shopId === offer.shopId;
              return (
                <Pressable
                  key={o.shopId}
                  style={[styles.option, on && styles.optionOn]}
                  onPress={() => setShopId(o.shopId)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pick shop ${o.shopName}`}
                  accessibilityState={{ selected: on }}
                >
                  <View style={styles.offer}>
                    <Text style={[styles.optionName, on && styles.optionNameOn]}>{`${o.shopName}${o.etaMin ? ` · මිනි. ${o.etaMin}` : ''}`}</Text>
                    <PartTypeChip type={o.partType} compact />
                  </View>
                  <Text style={[styles.optionPrice, on && styles.optionNameOn]}>{money(o.total)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.askBtn} onPress={() => onOrder(offer)} accessibilityRole="button" accessibilityLabel="Order the part">
            <Text style={styles.askText}>{money(offer.total)} ට ඇණවුම් කරන්න</Text>
          </Pressable>
          <Text style={styles.hint}>මිලට ප්‍රවාහන ගාස්තුව ඇතුළත්. ඔබ වෙළඳසැලට ගෙවයි; SOS බිලෙන් ලැබේ.</Text>
        </>
      )}

      {canAsk && (
        <Pressable style={styles.foldRow} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel="Request a part" accessibilityState={{ expanded: open }}>
          <Text style={styles.title}>{req ? '🔩 තවත් කොටසක් අවශ්‍යයි' : '🔩 කොටසක් අවශ්‍යයි'}</Text>
          <View style={open && styles.flipped}>
            <Icon name="chevron-down" size={20} color={Colors.textMuted} />
          </View>
        </Pressable>
      )}

      {canAsk && open && (
        <>
          <View style={styles.options}>
            {options.map((o) => {
              const on = o.id === picked;
              return (
                <Pressable
                  key={o.id}
                  style={[styles.option, on && styles.optionOn]}
                  onPress={() => setPicked(o.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pick part ${o.name}`}
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.optionName, on && styles.optionNameOn]}>{o.name}</Text>
                  <Text style={[styles.optionPrice, on && styles.optionNameOn]}>{money(o.price)} පමණ</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.askBtn} onPress={() => {
              setOpen(false);
              onRequest(chosen);
            }} accessibilityRole="button" accessibilityLabel="Ask customer to approve the part">
            <Text style={styles.askText}>🔩 පාරිභෝගිකයාගෙන් අනුමැතිය ඉල්ලන්න</Text>
          </Pressable>
        </>
      )}
      {asked && <Text style={styles.hint}>පාරිභෝගිකයාගේ පිළිතුර එන තෙක් අලුත්වැඩියාව දිගටම කරගෙන යන්න පුළුවන්.</Text>}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { ...softCard(), borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
    foldRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    flipped: { transform: [{ rotate: '180deg' }] },
    title: { flexShrink: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    stateRow: { borderRadius: 12, padding: 12, gap: 4, backgroundColor: softFill() },
    stateLabel: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.primary },
    stateLabelApproved: { color: Colors.successText },
    stateName: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    stateNote: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    options: { gap: 8 },
    option: {
      minHeight: 44,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      backgroundColor: softFill(),
    },
    optionOn: { backgroundColor: Colors.primary },
    optionName: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain, flexShrink: 1 },
    optionPrice: { flexShrink: 0, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    optionNameOn: { color: '#ffffff' },
    askBtn: { minHeight: 44, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary },
    askText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff', textAlign: 'center' },
    offer: { flexShrink: 1, gap: 4 },
    hint: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
  })
);
