import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { sosPriceTotal, Colors, FONTS, PhotoStrip, pickPhotos, softCard, softFill, themedStyles, VoiceNoteField, type SosPrice } from '@ongarage/shared';
import { money } from '../../utils/format';

/** What the technician types before sending; lines without a price are left out. */
export const emptyPrice = (): SosPrice => ({ id: `sp-${Date.now()}`, note: '', lines: [{ label: 'වැඩ කුලිය', price: 0 }] });

/** Why the draft cannot be sent yet (null = it can). */
export const priceBlock = (p: SosPrice, approved?: number): string | null =>
  !p.note.trim() && !p.voice ? 'දෝෂය කියන්න හෝ ලියන්න' : !p.lines.some((l) => l.price > 0) ? 'මිලක් ඇතුළත් කරන්න' : sosPriceTotal(p) === approved ? 'මිල වෙනස් වී නැත' : null;

/** The short roadside price form: what is wrong (voice or text), photos, and the price lines. */
export const SosPriceForm: React.FC<{ draft: SosPrice; onChange: (p: SosPrice) => void; onBack: () => void }> = ({ draft, onChange, onBack }) => {
  const set = (change: Partial<SosPrice>) => onChange({ ...draft, ...change });
  const setLine = (i: number, change: Partial<SosPrice['lines'][number]>) => set({ lines: draft.lines.map((l, j) => (j === i ? { ...l, ...change } : l)) });
  const photos = draft.photos ?? [];
  return (
    <>
      <Pressable style={styles.link} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back without sending">
        <Text style={styles.linkText}>‹ ආපසු</Text>
      </Pressable>
      <Text style={styles.heading}>මොකක්ද දෝෂය?</Text>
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
        <Pressable style={styles.link} onPress={() => set({ lines: [...draft.lines, { label: '', price: 0 }] })} accessibilityRole="button" accessibilityLabel="Add an item">
          <Text style={styles.linkText}>+ තව අයිතමයක්</Text>
        </Pressable>
        <View style={styles.line}>
          <Text style={[styles.total, styles.flex]}>අලුත්වැඩියා මිල</Text>
          <Text style={styles.total}>{money(draft.lines.reduce((s, l) => s + l.price, 0))}</Text>
        </View>
      </View>
    </>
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
      total: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    }),
  { exactType: true }
);
