import { elevation1, outline, pageBg } from '../utils/material';
import { pickPhotos } from '@ongarage/shared';
import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, FONTS, getThemeMode, themedStyles } from '@ongarage/shared';
import { useProfile, validateField, type Gender, type OwnerProfile, type ProfileField } from '../context/ProfileContext';
import { useNotice } from '../context/NoticeContext';
import { Sheet } from '../components/Sheet';
import { FlowButton } from '../components/FlowButton';
import { Toast } from '../components/Toast';

const GENDERS: { id: Gender; label: string }[] = [
  { id: 'male', label: 'පුරුෂ' },
  { id: 'female', label: 'ස්ත්‍රී' },
  { id: 'other', label: 'වෙනත්' },
];
const genderLabel = (g: OwnerProfile['gender']) => GENDERS.find((x) => x.id === g)?.label ?? '';

type Editor =
  | { kind: 'text'; title: string; /** A line under the title saying what the details are used for. */ note?: string; fields: { field: ProfileField; label: string; keyboard?: 'default' | 'phone-pad' | 'email-address'; placeholder?: string }[] }
  | { kind: 'birthday' }
  | { kind: 'gender' };

/**
 * The owner's details on their own page: a completion bar, then one row per detail.
 * A row opens a small editor; everything saves on the device (a backend would hold it).
 */
export const EditProfileScreen: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => {
  const { profile, update, fullName, initials } = useProfile();
  const { notify } = useNotice();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [draft, setDraft] = useState<Partial<OwnerProfile>>({});
  const [error, setError] = useState('');
  // The birthday is typed as three parts (year, month, day) and stored as YYYY-MM-DD.
  const [bd, setBd] = useState({ y: '', m: '', d: '' });
  const [photoAsk, setPhotoAsk] = useState(false);
  const pickPhoto = () => void pickPhotos(1).then((ph) => ph[0] && update({ photo: ph[0] }));

  const open = (e: Editor) => {
    setDraft(e.kind === 'text' ? Object.fromEntries(e.fields.map((f) => [f.field, profile[f.field]])) : {});
    if (e.kind === 'birthday') {
      const [y = '', m = '', d = ''] = profile.birthday.split('-');
      setBd({ y, m, d });
    }
    setError('');
    setEditor(e);
  };
  const saveBirthday = () => {
    const { y, m, d } = bd;
    if (!y && !m && !d) {
      update({ birthday: '' });
      notify({ icon: '✓', title: 'සුරැකුවා', body: 'උපන් දිනය', tone: 'success' });
      return setEditor(null);
    }
    if (!y || !m || !d) return setError('වසර, මාසය සහ දිනය තුනම ඇතුළත් කරන්න.');
    const yy = Number(y), mm = Number(m), dd = Number(d);
    const real = new Date(yy, mm - 1, dd);
    if (!/^\d{4}$/.test(y) || yy < 1900 || real.getFullYear() !== yy || real.getMonth() !== mm - 1 || real.getDate() !== dd) return setError('මෙය වලංගු දිනයක් නොවේ.');
    if (real.getTime() > Date.now()) return setError('උපන් දිනය අනාගතයේ විය නොහැක.');
    update({ birthday: `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}` });
    notify({ icon: '✓', title: 'සුරැකුවා', body: 'උපන් දිනය', tone: 'success' });
    setEditor(null);
  };
  const save = () => {
    if (editor?.kind === 'birthday') return saveBirthday();
    if (editor?.kind !== 'text') return;
    for (const f of editor.fields) {
      const msg = validateField(f.field, String(draft[f.field] ?? ''));
      if (msg) {
        setError(msg);
        return;
      }
    }
    update(Object.fromEntries(editor.fields.map((f) => [f.field, String(draft[f.field] ?? '').trim()])));
    notify({ icon: '✓', title: 'සුරැකුවා', body: editor.title, tone: 'success' });
    setEditor(null);
  };

  const rows: { icon: string; label: string; value: string; empty: string; editor: Editor; accessibility: string }[] = [
    {
      icon: '👤',
      label: 'සම්පූර්ණ නම',
      value: fullName,
      empty: '',
      accessibility: 'Edit name',
      editor: { kind: 'text', title: 'සම්පූර්ණ නම', fields: [{ field: 'firstName', label: 'මුල් නම' }, { field: 'lastName', label: 'අවසාන නම' }] },
    },
    { icon: '📱', label: 'ජංගම දුරකථන අංකය', value: profile.phone, empty: 'ඔබගේ අංකය එක් කරන්න', accessibility: 'Edit phone', editor: { kind: 'text', title: 'ජංගම දුරකථන අංකය', fields: [{ field: 'phone', label: 'දුරකථන අංකය', keyboard: 'phone-pad', placeholder: '0771234567' }] } },
    { icon: '✉️', label: 'ඊමේල් ලිපිනය', value: profile.email, empty: 'ඔබගේ ඊමේල් එක් කරන්න', accessibility: 'Edit email', editor: { kind: 'text', title: 'ඊමේල් ලිපිනය', fields: [{ field: 'email', label: 'ඊමේල්', keyboard: 'email-address', placeholder: 'name@example.com' }] } },
    { icon: '🎂', label: 'උපන් දිනය', value: profile.birthday, empty: 'ඔබගේ උපන් දිනය එක් කරන්න', accessibility: 'Edit birthday', editor: { kind: 'birthday' } },
    { icon: '🚻', label: 'ස්ත්‍රී පුරුෂ භාවය', value: genderLabel(profile.gender), empty: 'ඔබගේ ස්ත්‍රී පුරුෂ භාවය තෝරන්න', accessibility: 'Edit gender', editor: { kind: 'gender' } },
  ];
  const prefs: typeof rows = [
    {
      icon: '🚨',
      label: 'හදිසි සම්බන්ධතාව',
      value: profile.emergencyName ? `${profile.emergencyName} · ${profile.emergencyPhone}` : '',
      empty: 'හදිසි සම්බන්ධතාවක් එක් කරන්න',
      accessibility: 'Edit emergency contact',
      editor: { kind: 'text', title: 'හදිසි සම්බන්ධතාව', note: 'SOS එකකදී මෙම අංකය අමතන්න හෝ ඔබේ ස්ථානය යවන්න පුළුවන්. ඔබ බොත්තම ඔබන විට පමණක් යයි.', fields: [{ field: 'emergencyName', label: 'නම' }, { field: 'emergencyPhone', label: 'දුරකථන අංකය', keyboard: 'phone-pad', placeholder: '0771234567' }] },
    },
  ];

  const row = (r: (typeof rows)[number]) => (
    <Pressable key={r.label} style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => open(r.editor)} accessibilityLabel={r.accessibility}>
      <Text style={styles.rowIcon}>{r.icon}</Text>
      <View style={styles.flex1}>
        <Text style={styles.rowLabel}>{r.label}</Text>
        <Text style={[styles.rowValue, !r.value && styles.rowEmpty]} numberOfLines={1}>
          {r.value || r.empty}
        </Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close profile">
            <Text style={styles.back}>←</Text>
          </Pressable>
          <Text style={styles.title}>ඔබගේ පැතිකඩ</Text>
          <View style={styles.backSpace} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
          <Text style={styles.section}>ඔබගේ තොරතුරු</Text>
          <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => (profile.photo ? setPhotoAsk(true) : pickPhoto())} accessibilityLabel="Toggle profile photo">
            {profile.photo ? <Image source={{ uri: profile.photo }} style={styles.avatar} /> : <View style={[styles.avatar, styles.avatarEmpty]}><Text style={styles.avatarText}>{initials}</Text></View>}
            <View style={styles.flex1}>
              <Text style={styles.rowValue}>{profile.photo ? 'පැතිකඩ පින්තූරය වෙනස් කරන්න' : 'පැතිකඩ පින්තූරය එක් කරන්න'}</Text>
            </View>
            {!profile.photo && <View style={styles.dot} />}
          </Pressable>
          {rows.map(row)}

          <Text style={styles.section}>ඔබේ මනාපයන්</Text>
          {prefs.map(row)}
        </ScrollView>

        <Sheet visible={photoAsk} title="පැතිකඩ පින්තූරය" noClose onClose={() => setPhotoAsk(false)}>
          <FlowButton label="වෙනත් පින්තූරයක් තෝරන්න" variant="primary" onPress={() => { setPhotoAsk(false); pickPhoto(); }} />
          <FlowButton label="පින්තූරය ඉවත් කරන්න" variant="ghost" onPress={() => { setPhotoAsk(false); update({ photo: '' }); }} />
        </Sheet>

        <Sheet
          visible={!!editor}
          title={editor?.kind === 'text' ? editor.title : editor?.kind === 'birthday' ? 'උපන් දිනය' : 'ස්ත්‍රී පුරුෂ භාවය'}
          onClose={() => setEditor(null)}
          footer={editor?.kind === 'text' || editor?.kind === 'birthday' ? <FlowButton label="සුරකින්න" a11y="Save" onPress={save} /> : undefined}
        >
          {editor?.kind === 'text' && !!editor.note && <Text style={styles.editNote}>{editor.note}</Text>}
          {editor?.kind === 'text' &&
            editor.fields.map((f) => (
              <View key={f.field} style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <TextInput
                  style={styles.input}
                  value={String(draft[f.field] ?? '')}
                  onChangeText={(t) => {
                    setDraft((d) => ({ ...d, [f.field]: t }));
                    setError('');
                  }}
                  keyboardType={f.keyboard ?? 'default'}
                  autoCapitalize={f.field === 'email' ? 'none' : 'words'}
                  placeholder={f.placeholder}
                  placeholderTextColor={Colors.textMuted}
                  accessibilityLabel={`Field ${f.field}`}
                />
              </View>
            ))}
          {editor?.kind === 'birthday' && (
            <View style={styles.dateRow}>
              {([{ k: 'y', label: 'වසර', ph: '1995', max: 4, flex: 1.6 }, { k: 'm', label: 'මාසය', ph: '08', max: 2, flex: 1 }, { k: 'd', label: 'දිනය', ph: '21', max: 2, flex: 1 }] as const).map((f) => (
                <View key={f.k} style={[styles.fieldBox, { flex: f.flex }]}>
                  <Text style={styles.fieldLabel}>{f.label}</Text>
                  <TextInput
                    style={[styles.input, styles.dateInput]}
                    value={bd[f.k]}
                    onChangeText={(t) => {
                      setBd((b) => ({ ...b, [f.k]: t.replace(/\D/g, '').slice(0, f.max) }));
                      setError('');
                    }}
                    keyboardType="number-pad"
                    maxLength={f.max}
                    placeholder={f.ph}
                    placeholderTextColor={Colors.textMuted}
                    accessibilityLabel={`Field birthday ${f.k === 'y' ? 'year' : f.k === 'm' ? 'month' : 'day'}`}
                  />
                </View>
              ))}
            </View>
          )}
          {(editor?.kind === 'text' || editor?.kind === 'birthday') && !!error && <Text style={styles.error}>{error}</Text>}
          {editor?.kind === 'gender' && (
            <View style={styles.chips}>
              {GENDERS.map((g) => (
                <Pressable
                  key={g.id}
                  style={[styles.chip, profile.gender === g.id && styles.chipOn]}
                  onPress={() => {
                    update({ gender: g.id });
                    setEditor(null);
                  }}
                  accessibilityLabel={`Gender ${g.id}`}
                >
                  <Text style={[styles.chipText, profile.gender === g.id && styles.chipTextOn]}>{g.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </Sheet>
        <Toast topOffset={40} />
      </SafeAreaView>
    </Modal>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    container: { flex: 1, backgroundColor: pageBg() },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, minHeight: 56, backgroundColor: Colors.bgCard, borderBottomWidth: 1, borderBottomColor: outline(), ...elevation1() },
    back: { fontSize: 24, color: Colors.textMain },
    backSpace: { width: 24 },
    title: { fontSize: 18, fontFamily: FONTS.titleBold, color: Colors.textMain },
    body: { paddingBottom: 40 },
    progressBox: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc', paddingHorizontal: 18, paddingVertical: 14, gap: 10 },
    progressText: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, lineHeight: 18 },
    track: { height: 6, borderRadius: 3, backgroundColor: Colors.subtleFill, overflow: 'hidden' },
    fill: { height: 6, borderRadius: 3, backgroundColor: Colors.primary },
    progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    progressCount: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    secure: { fontSize: 10.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    section: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 14, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e8eaed' },
    pressed: { backgroundColor: Colors.bgCardHover },
    rowIcon: { fontSize: 20, width: 28, textAlign: 'center' },
    rowLabel: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    rowValue: { fontSize: 15, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, marginTop: 2 },
    rowEmpty: { color: Colors.textSoft, fontFamily: FONTS.bodyMedium },
    chevron: { fontSize: 22, color: Colors.textMuted },
    avatar: { width: 36, height: 36, borderRadius: 18 },
    avatarEmpty: { backgroundColor: Colors.subtleFill, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 13, fontWeight: '800', color: Colors.textMuted },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
    fieldBox: { gap: 6 },
    dateRow: { flexDirection: 'row', gap: 10 },
    dateInput: { textAlign: 'center' },
    editNote: { fontSize: 13.5, lineHeight: 21, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    fieldLabel: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    input: { height: 52, paddingHorizontal: 16, borderRadius: 8, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), color: Colors.textMain, fontSize: 15, fontFamily: FONTS.bodyMedium },
    error: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, lineHeight: 17 },
    chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    chip: { paddingHorizontal: 18, height: 36, justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
    chipOn: { borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#bcd3f4', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc' },
    chipText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
  })
);
