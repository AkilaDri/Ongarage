import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, softCard, softFill, themedStyles, type BreakdownId } from '@ongarage/shared';
import { money } from '../../utils/format';
import type { Dispatch } from '../../types';

// The part the breakdown usually needs (the garage's copy of the owner app's PART_FOR_BREAKDOWN).
const PART_FOR_BREAKDOWN: Partial<Record<BreakdownId, string>> = {
  mechanical: 'Spark plug set',
  battery: 'Car battery',
  tire: 'Tyre (tubeless)',
  fuel: 'Fuel filter',
  overheating: 'Radiator hose',
  accident: 'Headlamp',
};
const DEFAULT_PART = 'Brake pad (front)';

// Typical shop prices (LKR) for the parts a technician can ask for on a roadside repair.
const PART_PRICE: Record<string, number> = {
  'Spark plug set': 2500,
  'Car battery': 18500,
  'Tyre (tubeless)': 15000,
  'Fuel filter': 1800,
  'Radiator hose': 1200,
  Headlamp: 4500,
  'Brake pad (front)': 6500,
  'Fan belt': 1500,
};
// Alternatives offered next to the breakdown's own part.
const ALTERNATIVE_PARTS = ['Brake pad (front)', 'Headlamp', 'Fan belt'];

/** Test only (dev builds): a part whose name starts with 'defer' is put aside by the simulated owner. */
const TEST_PARTS = __DEV__ ? [{ name: 'defer test part', price: 500 }] : [];

export type PartOption = { id: string; name: string; price: number };

/** The breakdown's part first, then two alternatives (plus the dev-only test part). */
export const partOptionsFor = (breakdown: BreakdownId): PartOption[] => {
  const primary = PART_FOR_BREAKDOWN[breakdown] ?? DEFAULT_PART;
  const alternatives = ALTERNATIVE_PARTS.filter((n) => n !== primary).slice(0, 2);
  return [primary, ...alternatives].map((name) => ({ id: name, name, price: PART_PRICE[name] ?? 0 })).concat(TEST_PARTS.map((p) => ({ id: p.name, ...p })));
};

/**
 * 'කොටසක් අවශ්‍යයි' card in the SOS repairing step: the technician picks a part and the owner's
 * answer shows here (asked, approved, or put aside). The owner's answer itself is simulated in
 * GarageContext (simulatePartAnswer); this card only shows the state.
 */
export const SosPartRequest: React.FC<{
  dispatch: Dispatch;
  onRequest: (part: PartOption) => void;
}> = ({ dispatch, onRequest }) => {
  const options = partOptionsFor(dispatch.request.breakdownId);
  const [picked, setPicked] = useState(options[0].id);
  const req = dispatch.partRequest;
  const asked = req?.status === 'asked';
  const chosen = options.find((o) => o.id === picked) ?? options[0];

  return (
    <View style={styles.card}>
      <Text style={styles.title}>කොටසක් අවශ්‍යයි</Text>

      {req && (
        <View style={styles.stateRow}>
          <Text style={[styles.stateLabel, req.status === 'approved' && styles.stateLabelApproved]}>{req.status === 'asked' ? 'අනුමැතිය බලා සිටී' : req.status === 'approved' ? 'අනුමත කළා' : 'පසුව කරන්න'}</Text>
          <Text style={styles.stateName}>
            {req.name} · {money(req.price)}
          </Text>
          {req.status === 'approved' && <Text style={styles.stateNote}>කොටස මෙම කාඩ්පතේ පේළියක් ලෙස පෙනේ.</Text>}
          {req.status === 'deferred' && <Text style={styles.stateNote}>පාරිභෝගිකයා පසුවට තැබුවා. අලුත්වැඩියාව දිගටම කරගෙන යන්න.</Text>}
        </View>
      )}

      {!asked && (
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
                  <Text style={[styles.optionPrice, on && styles.optionNameOn]}>{money(o.price)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.askBtn} onPress={() => onRequest(chosen)} accessibilityRole="button" accessibilityLabel="Ask customer to approve the part">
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
    card: { ...softCard(), borderRadius: 16, padding: 16, gap: 12 },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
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
      backgroundColor: softFill(),
    },
    optionOn: { backgroundColor: Colors.primary },
    optionName: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain, flexShrink: 1 },
    optionPrice: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    optionNameOn: { color: '#ffffff' },
    askBtn: { minHeight: 44, borderRadius: 999, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary },
    askText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    hint: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
  })
);
