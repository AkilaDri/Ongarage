import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { sosPartFor, sosPartPrice, sosPartShops, sosPriceTotal, Colors, FONTS, PhotoStrip, pickPhotos, softCard, softFill, themedStyles, VoiceNoteField, type BreakdownId, type LatLng, type SosPrice, type SosPricePart } from '@ongarage/shared';
import { money } from '../../utils/format';

/** Ready-made faults for each breakdown: one tap instead of typing by the roadside. */
const FAULTS: Record<string, string[]> = {
  battery: ['බැටරිය බැහැලා', 'බැටරිය නරක් වෙලා', 'Terminal කැඩිලා'],
  tire: ['ටයර් පංචර් වෙලා', 'ටයරය පුපුරලා', 'Valve එක කැඩිලා'],
  mechanical: ['එන්ජිම පණගන්නේ නැහැ', 'Spark plug නරක් වෙලා', 'Belt එක කැඩිලා'],
  fuel: ['ඉන්ධන ඉවරයි', 'Fuel filter අවහිරයි', 'වැරදි ඉන්ධන දමලා'],
  overheating: ['Coolant අඩුයි', 'Radiator hose පුපුරලා', 'Fan වැඩ කරන්නේ නැහැ'],
  accident: ['Headlight කැඩිලා', 'බොඩි හානි වෙලා', 'වීල් හානි වෙලා'],
};
const OTHER_FAULTS = ['Brake pads ගෙවිලා', 'වයර් කැඩිලා', 'Fuse එක පිච්චිලා'];

/** What the technician types before sending; lines without a price are left out. */
export const emptyPrice = (): SosPrice => ({ id: `sp-${Date.now()}`, note: '', lines: [{ label: 'වැඩ කුලිය', price: 0 }] });

/** Why the draft cannot be sent yet (null = it can). */
export const priceBlock = (p: SosPrice, approved?: number): string | null =>
  !p.note.trim() && !p.voice ? 'දෝෂය කියන්න හෝ ලියන්න' : !p.lines.some((l) => l.price > 0) ? (p.part ? 'වැඩ කුලිය ඇතුළත් කරන්න' : 'මිලක් ඇතුළත් කරන්න') : sosPriceTotal(p) === approved ? 'මිල වෙනස් වී නැත' : null;

/** A part a shop could not supply: the form opens on the other shops that have it. */
export type PartRetry = { name: string; shop?: string };

/** The short roadside price form: what is wrong (voice or text), photos, and the price lines. */
export const SosPriceForm: React.FC<{ draft: SosPrice; breakdownId: BreakdownId; coords: LatLng; retry?: PartRetry; onChange: (p: SosPrice) => void; onBack: () => void }> = ({ draft, breakdownId, coords, retry, onChange, onBack }) => {
  const set = (change: Partial<SosPrice>) => onChange({ ...draft, ...change });
  const setLine = (i: number, change: Partial<SosPrice['lines'][number]>) => set({ lines: draft.lines.map((l, j) => (j === i ? { ...l, ...change } : l)) });
  const photos = draft.photos ?? [];
  return (
    <>
      <Pressable style={styles.link} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back without sending">
        <Text style={styles.linkText}>‹ ආපසු</Text>
      </Pressable>
      <Text style={styles.heading}>මොකක්ද දෝෂය?</Text>
      <View style={styles.chips}>
        {(FAULTS[breakdownId] ?? OTHER_FAULTS).map((f) => (
          <Chip key={f} text={f} on={draft.note === f} label={`Fault ${f}`} onPress={() => set({ note: draft.note === f ? '' : f })} />
        ))}
      </View>
      <VoiceNoteField notes={draft.voice ? [draft.voice] : []} onChange={(n) => set({ voice: n[0] })} max={1} label="🎙️ කියන්න" />
      <TextInput
        style={styles.input}
        value={draft.note}
        onChangeText={(note) => set({ note })}
        placeholder="හෝ ලියන්න…"
        placeholderTextColor={Colors.textMuted}
        accessibilityLabel="What is wrong"
        multiline
      />
      <PhotoStrip photos={photos} height={72} onAdd={photos.length < 4 ? () => void pickPhotos(4 - photos.length).then((p) => p.length && set({ photos: [...photos, ...p] })) : undefined} addLabel="ඡායාරූපයක්" />
      <Text style={styles.heading}>මිල</Text>
      <View style={styles.card}>
        {draft.lines.map((l, i) => (
          <View key={i} style={styles.line}>
            {i === 0 ? (
              <Text style={[styles.label, styles.flex]}>{l.label}</Text>
            ) : (
              <TextInput style={[styles.input, styles.flex]} value={l.label} onChangeText={(label) => setLine(i, { label })} placeholder="අයිතමය" placeholderTextColor={Colors.textMuted} accessibilityLabel={`Item ${i} name`} />
            )}
            <Text style={styles.label}>රු.</Text>
            <TextInput
              style={[styles.input, styles.price]}
              value={l.price ? String(l.price) : ''}
              onChangeText={(t) => setLine(i, { price: Number(t.replace(/[^0-9]/g, '')) || 0 })}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="0"
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel={i === 0 ? 'Labour price' : `Item ${i} price`}
            />
          </View>
        ))}
        <PartField part={draft.part} breakdownId={breakdownId} coords={coords} retry={retry} onChange={(part) => set({ part })} />
        <Pressable style={styles.link} onPress={() => set({ lines: [...draft.lines, { label: '', price: 0 }] })} accessibilityRole="button" accessibilityLabel="Add an item">
          <Text style={styles.linkText}>+ තව අයිතමයක්</Text>
        </Pressable>
        <View style={styles.line}>
          <Text style={[styles.total, styles.flex]}>අලුත්වැඩියා මිල</Text>
          <Text style={styles.total}>{money(sosPriceTotal(draft))}</Text>
        </View>
      </View>
    </>
  );
};

const Chip: React.FC<{ text: string; on: boolean; label: string; onPress: () => void }> = ({ text, on, label, onPress }) => (
  <Pressable style={[styles.chip, on && styles.chipOn]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }}>
    <Text style={[styles.chipText, on && styles.chipTextOn]}>{text}</Text>
  </Pressable>
);

const Row: React.FC<{ title: string; sub: string; value?: string; on?: boolean; label: string; onPress: () => void }> = ({ title, sub, value, on, label, onPress }) => (
  <Pressable style={[styles.option, on && styles.optionOn]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }}>
    <View style={styles.flex}>
      <Text style={[styles.optionTitle, on && styles.chipTextOn]}>{title}</Text>
      <Text style={[styles.optionSub, on && styles.chipTextOn]}>{sub}</Text>
    </View>
    {!!value && <Text style={[styles.optionTitle, on && styles.chipTextOn]}>{value}</Text>}
  </Pressable>
);

const PARTS = ['Battery 12V 45Ah', 'Tyre (tubeless)', 'Spark plugs (set)', 'Fuel filter', 'Radiator hose', 'Headlight', 'Fan belt', 'Brake pads (front)'];

/** The part inside the price: which part, then where it comes from. The customer approves it with the work, once. */
const PartField: React.FC<{ part?: SosPricePart; breakdownId: BreakdownId; coords: LatLng; retry?: PartRetry; onChange: (p?: SosPricePart) => void }> = ({ part, breakdownId, coords, retry, onChange }) => {
  // null = closed; '' = choosing the part; a name = choosing where it comes from.
  const [picking, setPicking] = useState<string | null>(retry?.name ?? null);
  const [fromMart, setFromMart] = useState(!!retry);
  const primary = sosPartFor(breakdownId);
  const close = () => {
    setPicking(null);
    setFromMart(false);
  };
  const pick = (p: SosPricePart) => {
    onChange(p);
    close();
  };

  if (part && picking === null)
    return (
      <View style={styles.partRow}>
        <View style={styles.line}>
          <View style={styles.flex}>
            <Text style={styles.label}>{part.name}</Text>
            <Text style={styles.optionSub}>{part.source === 'own' ? 'ඔබේ තොගයෙන්' : part.source === 'mart' ? `${part.shopName} · මිනි. ${part.etaMin}` : 'පාරිභෝගිකයා ගනී · බිලට එකතු නොවේ'}</Text>
          </View>
          {part.source === 'own' ? (
            <>
              <Text style={styles.label}>රු.</Text>
              <TextInput style={[styles.input, styles.price]} value={part.price ? String(part.price) : ''} onChangeText={(t) => onChange({ ...part, price: Number(t.replace(/[^0-9]/g, '')) || 0 })} keyboardType="number-pad" maxLength={6} placeholder="0" placeholderTextColor={Colors.textMuted} accessibilityLabel="Part price" />
            </>
          ) : (
            <Text style={styles.label}>{part.source === 'mart' ? money(part.price) : ''}</Text>
          )}
        </View>
        <Pressable style={styles.link} onPress={() => onChange(undefined)} accessibilityRole="button" accessibilityLabel="Remove the part">
          <Text style={styles.linkText}>කොටස ඉවත් කරන්න</Text>
        </Pressable>
      </View>
    );

  if (picking === null)
    return (
      <Pressable style={styles.link} onPress={() => setPicking('')} accessibilityRole="button" accessibilityLabel="Add a part">
        <Text style={styles.linkText}>+ කොටසක්</Text>
      </Pressable>
    );

  const offers = fromMart && picking ? sosPartShops(coords, picking).filter((o) => o.order.shopName !== retry?.shop).slice(0, 3) : [];
  return (
    <View style={styles.picker}>
      {!picking ? (
        <View style={styles.chips}>
          {[primary, ...PARTS.filter((n) => n !== primary)].map((n) => (
            <Chip key={n} text={n} on={false} label={`Pick part ${n}`} onPress={() => setPicking(n)} />
          ))}
        </View>
      ) : (
        <>
          <Text style={styles.heading}>{picking}</Text>
          {!fromMart ? (
            <>
              <Row title="🧰 මා ළඟ තිබේ" sub="මිල ඔබ ලියන්න" label="Part from my stock" onPress={() => pick({ name: picking, source: 'own', price: sosPartPrice(picking) })} />
              <Row title="🛵 OnMart එකෙන් ගේන්න" sub="වෙළඳසැලක් තෝරන්න" label="Part from OnMart" onPress={() => setFromMart(true)} />
              <Row title="🙋 පාරිභෝගිකයා ගනී" sub="ඔබේ බිලට එකතු නොවේ" label="Customer buys the part" onPress={() => pick({ name: picking, source: 'customer', price: sosPartPrice(picking) })} />
            </>
          ) : (
            <>
              <Text style={styles.optionSub}>{offers.length ? 'මිලට ප්‍රවාහනය ඇතුළත්' : 'ළඟ වෙළඳසැලක නැත. වෙනත් ක්‍රමයක් තෝරන්න.'}</Text>
              {offers.map(({ order }) => (
                <Row key={order.shopId} title={order.shopName} sub={`මිනි. ${order.etaMin} · ${order.partType ?? ''}`} value={money(order.total)} label={`Pick shop ${order.shopName}`} onPress={() => pick({ name: picking, source: 'mart', price: order.total, shopName: order.shopName, partType: order.partType, etaMin: order.etaMin })} />
              ))}
              <Pressable style={styles.link} onPress={() => setFromMart(false)} accessibilityRole="button" accessibilityLabel="Choose another source">
                <Text style={styles.linkText}>‹ වෙනත් ක්‍රමයක්</Text>
              </Pressable>
            </>
          )}
        </>
      )}
      <Pressable style={styles.link} onPress={close} accessibilityRole="button" accessibilityLabel="Cancel adding a part">
        <Text style={styles.linkText}>අවලංගු</Text>
      </Pressable>
    </View>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex: { flex: 1 },
      heading: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
      card: { ...softCard(), borderRadius: 16, padding: 16 },
      line: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
      label: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain, marginRight: 8 },
      input: { minHeight: 44, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: softFill(), fontSize: 15, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
      price: { width: 96, textAlign: 'right' },
      link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
      linkText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
      chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
      chip: { minHeight: 44, borderRadius: 999, paddingHorizontal: 16, flexGrow: 1, justifyContent: 'center', backgroundColor: softFill() },
      chipOn: { backgroundColor: Colors.primary },
      chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, textAlign: 'center' },
      chipTextOn: { color: '#ffffff' },
      partRow: { marginBottom: 8 },
      picker: { gap: 8, marginBottom: 8 },
      option: { minHeight: 48, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: softFill() },
      optionOn: { backgroundColor: Colors.primary },
      optionTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      optionSub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      total: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    }),
  { exactType: true }
);
