import React from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, VoiceNoteField, pickPhotos, softCard, softFill, themedStyles, type VoiceNote } from '@ongarage/shared';

export type SosTold = { note: string; voice?: VoiceNote; photos: string[] };
export const NOTHING_TOLD: SosTold = { note: '', photos: [] };
const MAX_PHOTOS = 3;

/**
 * What the owner tells the mechanic about the breakdown: a voice message, photos and, before sending, a few words. All of it
 * is optional, so an SOS is never held back by it.
 */
export const SosTellCard: React.FC<{ title: string; hint?: string; value: SosTold; onChange: (v: SosTold) => void; /** The text field (before sending). */ withText?: boolean }> = ({ title, hint, value, onChange, withText }) => {
  const set = (p: Partial<SosTold>) => onChange({ ...value, ...p });
  const addPhotos = async () => {
    const picked = await pickPhotos(MAX_PHOTOS - value.photos.length);
    if (picked.length) set({ photos: [...value.photos, ...picked] });
  };
  return (
    <View style={styles.card}>
      <Text style={styles.title}>
        {title}
        {!!hint && <Text style={styles.hint}>{`  · ${hint}`}</Text>}
      </Text>
      <View style={value.voice ? styles.stack : styles.row}>
        <View style={value.voice ? undefined : styles.flex1}>
          <VoiceNoteField notes={value.voice ? [value.voice] : []} onChange={(n) => set({ voice: n[0] })} max={1} label="🎙️ කියන්න" />
        </View>
        {value.photos.length < MAX_PHOTOS && (
          <Pressable style={[styles.photoBtn, !value.voice && styles.flex1]} onPress={addPhotos} accessibilityRole="button" accessibilityLabel="Add breakdown photo">
            <Text style={styles.photoText}>📷 ඡායාරූප</Text>
          </Pressable>
        )}
      </View>
      {value.photos.length > 0 && (
        <View style={styles.photos}>
          {value.photos.map((uri, i) => (
            <View key={`${uri}-${i}`}>
              <Image source={{ uri }} style={styles.photo} accessibilityLabel={`Breakdown photo ${i + 1}`} />
              <Pressable style={styles.remove} onPress={() => set({ photos: value.photos.filter((_, x) => x !== i) })} accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`}>
                <Text style={styles.removeText}>✕</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
      {withText && (
        <TextInput
          style={styles.input}
          value={value.note}
          onChangeText={(note) => set({ note })}
          placeholder="හෝ ලියන්න…"
          placeholderTextColor={Colors.textMuted}
          multiline
          maxLength={200}
          accessibilityLabel="Describe the breakdown"
        />
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { ...softCard(), borderRadius: 16, padding: 16, gap: 12 },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    hint: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    row: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
    stack: { gap: 8 },
    flex1: { flex: 1 },
    photoBtn: { minHeight: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, backgroundColor: softFill() },
    photoText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    photo: { width: 96, height: 72, borderRadius: 12, backgroundColor: softFill() },
    remove: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    removeText: { width: 24, height: 24, borderRadius: 12, overflow: 'hidden', textAlign: 'center', fontSize: 12, lineHeight: 24, color: '#ffffff', backgroundColor: 'rgba(15,23,42,0.7)' },
    input: { minHeight: 44, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain, backgroundColor: softFill() },
  })
);
