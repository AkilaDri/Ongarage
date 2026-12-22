import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, pickPhotos, softCard, softFill, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { FACILITIES, VEHICLE_MAKES } from '../../constants/profileOptions';

const MAX_PHOTOS = 4;

const toggled = (list: string[] | undefined, id: string) => ((list ?? []).includes(id) ? (list ?? []).filter((x) => x !== id) : [...(list ?? []), id]);

/** Cover and photos, facilities, makes served and certificates: the garage's public profile sections (session-only). */
export const ProfileSections: React.FC = () => {
  const { profile, updateProfile } = useGarage();
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const cover = profile.photos[0] ?? profile.photo;
  const certs = profile.certificates ?? [];

  const addPhotos = async () => {
    const room = MAX_PHOTOS - profile.photos.length;
    if (room <= 0) return;
    const got = await pickPhotos(room);
    if (got.length) updateProfile({ photos: [...profile.photos, ...got].slice(0, MAX_PHOTOS) });
  };
  const addCert = () => {
    const t = title.trim();
    if (!t) return;
    updateProfile({ certificates: [...certs, { id: `c-${Date.now()}`, title: t, year: year.trim() || undefined }] });
    setTitle('');
    setYear('');
  };

  return (
    <>
      <Text style={styles.label}>ආවරණය සහ ඡායාරූප</Text>
      <View style={styles.card}>
        <View style={styles.cover}>
          {!!cover && <Image source={{ uri: cover }} style={styles.coverImg} resizeMode="cover" />}
          <View style={styles.coverShade} />
          <View style={styles.coverText}>
            <Text style={styles.coverName} numberOfLines={1}>{profile.name}</Text>
            <View style={[styles.status, profile.published ? styles.statusOn : styles.statusWarn]}>
              <Text style={[styles.statusText, { color: profile.published ? Colors.successText : Colors.warning }]}>
                {profile.published ? 'ප්‍රකාශිතයි' : 'වෙනස්කම් ප්‍රකාශ වී නැත'}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.thumbs}>
          {profile.photos.slice(0, MAX_PHOTOS).map((uri, i) => (
            <Image key={`${uri}-${i}`} source={{ uri }} style={styles.thumb} />
          ))}
          {profile.photos.length < MAX_PHOTOS && (
            <Pressable style={styles.addTile} onPress={addPhotos} accessibilityRole="button" accessibilityLabel="Add garage photos">
              <Text style={styles.addPlus}>+</Text>
            </Pressable>
          )}
        </View>
      </View>

      <Text style={styles.label}>පහසුකම්</Text>
      <View style={styles.card}>
        <View style={styles.chips}>
          {FACILITIES.map((f) => {
            const on = (profile.facilities ?? []).includes(f.id);
            return (
              <Pressable key={f.id} style={[styles.chip, on && styles.chipOn]} onPress={() => updateProfile({ facilities: toggled(profile.facilities, f.id) })} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Toggle facility ${f.id === 'wifi' ? 'Wi-Fi' : f.id}`}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Text style={styles.label}>සේවා කරන වාහන වර්ග</Text>
      <View style={styles.card}>
        <View style={styles.chips}>
          {VEHICLE_MAKES.map((m) => {
            const on = (profile.makes ?? []).includes(m);
            return (
              <Pressable key={m} style={[styles.chip, on && styles.chipOn]} onPress={() => updateProfile({ makes: toggled(profile.makes, m) })} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Toggle make ${m}`}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{m}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Text style={styles.label}>සහතික</Text>
      <View style={styles.card}>
        {certs.length === 0 && <Text style={styles.empty}>තවම සහතික එකතු කර නැත.</Text>}
        {certs.map((c) => (
          <View key={c.id} style={styles.certRow}>
            <View style={styles.flex1}>
              <Text style={styles.certTitle}>{c.title}</Text>
              {!!c.year && <Text style={styles.certYear}>{c.year}</Text>}
            </View>
            <Pressable style={styles.remove} onPress={() => updateProfile({ certificates: certs.filter((x) => x.id !== c.id) })} accessibilityRole="button" accessibilityLabel={`Remove certificate ${c.title}`}>
              <Text style={styles.removeText}>✕</Text>
            </Pressable>
          </View>
        ))}
        <View style={styles.addRow}>
          <TextInput style={[styles.input, styles.flex1]} value={title} onChangeText={setTitle} placeholder="සහතිකයේ නම" placeholderTextColor={Colors.textMuted} accessibilityLabel="Certificate name" />
          <TextInput style={[styles.input, styles.yearInput]} value={year} onChangeText={setYear} placeholder="වසර" placeholderTextColor={Colors.textMuted} keyboardType="number-pad" maxLength={4} accessibilityLabel="Certificate year" />
          <Pressable style={[styles.addBtn, !title.trim() && styles.addOff]} onPress={addCert} disabled={!title.trim()} accessibilityRole="button" accessibilityLabel="Add certificate">
            <Text style={styles.addBtnText}>එක් කරන්න</Text>
          </Pressable>
        </View>
      </View>
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    label: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 4 },
    card: { ...softCard(), borderRadius: 22, padding: 16, gap: 12 },
    cover: { height: 140, borderRadius: 16, overflow: 'hidden', backgroundColor: '#0e2a5c', justifyContent: 'flex-end' },
    coverImg: { ...StyleSheet.absoluteFillObject },
    coverShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(14, 42, 92, 0.45)' },
    coverText: { padding: 12, gap: 8, alignItems: 'flex-start' },
    coverName: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: '#ffffff' },
    status: { paddingHorizontal: 12, minHeight: 24, borderRadius: 12, justifyContent: 'center', backgroundColor: Colors.bgCard },
    statusOn: {},
    statusWarn: {},
    statusText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold },
    thumbs: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    thumb: { width: 56, height: 56, borderRadius: 12, backgroundColor: softFill() },
    addTile: { width: 56, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
    addPlus: { fontSize: 24, lineHeight: 32, color: Colors.primary },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: softFill() },
    chipOn: { backgroundColor: '#0e2a5c' },
    chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#ffffff' },
    empty: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    certRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
    certTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    certYear: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    removeText: { fontSize: 15, lineHeight: 22, color: Colors.textMuted },
    addRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    input: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, backgroundColor: softFill(), color: Colors.textMain, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular },
    yearInput: { width: 64, textAlign: 'center' },
    addBtn: { minHeight: 44, paddingHorizontal: 12, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary },
    addOff: { opacity: 0.4 },
    addBtnText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  })
);
