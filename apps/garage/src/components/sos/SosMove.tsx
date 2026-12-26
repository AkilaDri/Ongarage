import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, ONGARAGE_TOW_ESTIMATE, SOS_CONDITION_SIDES, softCard, softFill, sosTowNow, sosTowOnBill, themedStyles, type SosMove, type SosTow } from '@ongarage/shared';
import { money } from '../../utils/format';

/** What the technician has chosen and typed before asking the owner. `open` is false while choosing the way. */
export type MoveDraft = { move: SosMove | null; open: boolean; fee: string; name: string; phone: string };

export const emptyMove = (): MoveDraft => ({ move: null, open: false, fee: '', name: '', phone: '' });

export const towOf = (d: MoveDraft): SosTow => ({
  id: `tow-${Date.now()}`,
  move: d.move!,
  fee: d.move === 'onGarage' ? ONGARAGE_TOW_ESTIMATE : d.move === 'drive' ? 0 : Number(d.fee) || 0,
  ...(d.move === 'contactTow' ? { contactName: d.name.trim(), contactPhone: d.phone.trim() } : {}),
});

const WAYS: { move: SosMove; icon: string; title: string; sub: string; label: string }[] = [
  { move: 'drive', icon: '🚗', title: 'මම ධාවනය කරගෙන යමි', sub: 'අමතර ගාස්තුවක් නැත', label: 'I will drive it' },
  { move: 'ownTow', icon: '🛻', title: 'අපේ ටෝ වාහනයෙන්', sub: 'අවසන් බිලට එකතු වේ', label: 'Our tow truck' },
  { move: 'contactTow', icon: '📞', title: 'මා දන්නා ටෝ සේවාවක්', sub: 'හිමිකරු දැන්ම ඔවුන්ට ගෙවයි', label: 'A tow service I know' },
  { move: 'onGarage', icon: '🚚', title: 'OnGarage ටෝ සේවාව', sub: 'ටෝ රථයක් නැත්නම්', label: 'OnGarage tow' },
];

const Row: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <View style={styles.row}>
    <Text style={[strong ? styles.strong : styles.text, styles.flex]}>{label}</Text>
    <Text style={[styles.strong, strong && { color: Colors.success }]}>{value}</Text>
  </View>
);

/** What moving it costs the owner: now, and on the bill at the end. */
export const TowCosts: React.FC<{ tow: SosTow; callout: number; paid?: boolean }> = ({ tow, callout, paid }) => (
  <View style={styles.card}>
    {tow.move === 'drive' && <Row label="ගරාජයට ධාවනය" value="ගාස්තුවක් නැත" />}
    {tow.move === 'ownTow' && <Row label="ටෝ ගාස්තුව (පසුව)" value={money(sosTowOnBill(tow))} />}
    {tow.move === 'contactTow' && <Row label={`ටෝ ගාස්තුව · ${tow.contactName || 'ටෝ සේවාව'} වෙත`} value={money(tow.fee)} />}
    {tow.move === 'onGarage' && <Row label="ඇස්තමේන්තු ටෝ ගාස්තුව (ටෝ රථයට)" value={money(tow.fee)} />}
    <Row label="පැමිණීමේ ගාස්තුව (පසුව)" value={money(callout)} />
    <View style={styles.divider} />
    <Row label={paid ? 'ගෙවූ බව දන්වා ඇත' : 'දැන් ගෙවන මුදල'} value={money(sosTowNow(tow))} strong />
    <Text style={styles.text}>පැමිණීමේ ගාස්තුව අලුත්වැඩියාවෙන් පසු අවසන් බිල සමඟ ගෙවයි.</Text>
  </View>
);

/** The way first, then what that way needs. */
export const SosMoveForm: React.FC<{ draft: MoveDraft; callout: number; garage: string; km: number; onChange: (d: MoveDraft) => void; onBack: () => void }> = ({ draft, callout, garage, km, onChange, onBack }) => {
  const set = (change: Partial<MoveDraft>) => onChange({ ...draft, ...change });
  const back = (
    <Pressable style={styles.link} onPress={() => (draft.open ? set({ open: false }) : onBack())} accessibilityRole="button" accessibilityLabel="Back without sending">
      <Text style={styles.linkText}>‹ ආපසු</Text>
    </Pressable>
  );
  if (!draft.open || !draft.move)
    return (
      <>
        {back}
        <Text style={styles.heading}>වාහනය ගෙන යන්නේ කෙසේද?</Text>
        {WAYS.map((w) => {
          const on = draft.move === w.move;
          return (
            <Pressable key={w.move} style={[styles.way, on && styles.wayOn]} onPress={() => set({ move: w.move })} accessibilityRole="button" accessibilityLabel={w.label} accessibilityState={{ selected: on }}>
              <View style={styles.disc}>
                <Text style={styles.discIcon}>{w.icon}</Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.strong}>{w.title}</Text>
                <Text style={styles.text}>{w.sub}</Text>
              </View>
            </Pressable>
          );
        })}
      </>
    );

  const tow = towOf(draft);
  const field = (label: string, value: string, key: 'fee' | 'name' | 'phone', a11y: string, placeholder: string) => (
    <View style={styles.row}>
      <Text style={[styles.text, styles.flex]}>{label}</Text>
      <TextInput
        style={[styles.input, key !== 'fee' && styles.wide]}
        value={value}
        onChangeText={(t) => set({ [key]: key === 'name' ? t : t.replace(key === 'fee' ? /[^0-9]/g : /[^0-9 +]/g, '') })}
        keyboardType={key === 'name' ? 'default' : key === 'fee' ? 'number-pad' : 'phone-pad'}
        maxLength={key === 'fee' ? 6 : 30}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        accessibilityLabel={a11y}
      />
    </View>
  );
  return (
    <>
      {back}
      {draft.move === 'ownTow' && <View style={styles.card}>{field('අපේ ටෝ ගාස්තුව (රු.)', draft.fee, 'fee', 'Tow price', '0')}</View>}
      {draft.move === 'contactTow' && (
        <View style={styles.card}>
          {field('නම', draft.name, 'name', 'Tow service name', 'ටෝ සේවාව')}
          {field('දුරකථනය', draft.phone, 'phone', 'Tow service phone', '07X XXX XXXX')}
          {field('ඔවුන්ගේ මිල (රු.)', draft.fee, 'fee', 'Tow price', '0')}
          <Text style={styles.text}>හිමිකරු මෙය ඔවුන්ට දැන්ම ගෙවයි. ඔබේ බිලට එකතු නොවේ.</Text>
        </View>
      )}
      {draft.move === 'onGarage' && (
        <View style={styles.card}>
          <Text style={styles.strong}>🚚 OnGarage ටෝ සේවාව</Text>
          <Text style={styles.text}>{`හිමිකරු තමන්ගේ App එකෙන් ටෝ රථයක් ගනී. ගමනාන්තය: ${garage}.`}</Text>
        </View>
      )}
      <TowCosts tow={tow} callout={callout} />
      {draft.move === 'drive' && (
        <View style={styles.card}>
          <Text style={styles.strong}>{`${garage} · ${km.toFixed(1)} km`}</Text>
          <Text style={styles.text}>වාහනය ආරක්ෂිතව ධාවනය කළ හැකි නම් පමණි.</Text>
        </View>
      )}
    </>
  );
};

/** One photo of each side before the vehicle moves: it protects both sides. */
export const ConditionPhotos: React.FC<{ photos: string[]; onAdd: (side: number) => void; renderPhoto: (uri: string) => React.ReactNode }> = ({ photos, onAdd, renderPhoto }) => (
  <>
    <Text style={styles.heading}>වාහනයේ තත්ත්වය ඡායාරූප ගන්න</Text>
    <Text style={styles.text}>ගෙන යාමට පෙර පැති 4. දෙපාර්ශවයම ආරක්ෂා වේ.</Text>
    <View style={styles.grid}>
      {SOS_CONDITION_SIDES.map((side, i) => (
        <Pressable key={`${side}-${photos[i] ? 'full' : 'empty'}`} style={[styles.tile, !photos[i] && styles.tileEmpty]} onPress={() => onAdd(i)} accessibilityRole="button" accessibilityLabel={`Photo ${i + 1} of the vehicle`}>
          {photos[i] ? renderPhoto(photos[i]) : null}
          <Text style={[styles.tileText, !!photos[i] && styles.tileTextOn]}>{photos[i] ? `${side} ✓` : `📷 ${side}`}</Text>
        </Pressable>
      ))}
    </View>
  </>
);

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex: { flex: 1 },
      card: { ...softCard(), borderRadius: 16, padding: 16, gap: 8 },
      row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
      divider: { height: 1, backgroundColor: Colors.subtleBorder },
      heading: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
      strong: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
      text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
      linkText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
      way: { ...softCard(), flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
      wayOn: { borderColor: Colors.primary },
      disc: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
      discIcon: { fontSize: 17 },
      input: { width: 112, minHeight: 44, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, textAlign: 'right', backgroundColor: softFill(), fontSize: 15, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
      wide: { width: 184 },
      grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
      tile: { width: '48%', flexGrow: 1, height: 96, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
      tileEmpty: { borderWidth: 2, borderStyle: 'dashed', borderColor: Colors.subtleBorder },
      tileText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      tileTextOn: { color: '#ffffff', backgroundColor: 'rgba(0, 0, 0, 0.55)', paddingHorizontal: 8, borderRadius: 8 },
    }),
  { exactType: true }
);
