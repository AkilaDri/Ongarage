import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Colors, FONTS, softCard, softFill, ThemeToggle, themedStyles, useTheme } from '@ongarage/shared';
import { useHomeNav } from '../components/HomeHeaderButtons';
import { PageBand } from '../components/PageBand';
import { HOME_PRESETS } from '../constants/homeLayout';
import { useHomeLayout } from '../context/HomeLayoutContext';
import { useGarage } from '../context/GarageContext';
import { useNotice } from '../context/NoticeContext';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

type NotifKey = 'sos' | 'booking' | 'payment';
const NOTIFS: { key: NotifKey; label: string; accessibilityLabel: string }[] = [
  { key: 'sos', label: 'SOS ඉල්ලීම්', accessibilityLabel: 'SOS request notifications' },
  { key: 'booking', label: 'වෙන්කිරීම් ඉල්ලීම්', accessibilityLabel: 'Booking request notifications' },
  { key: 'payment', label: 'ගෙවීම් මතක් කිරීම්', accessibilityLabel: 'Payment reminder notifications' },
];

/** Settings: account (read-only for now), appearance, language, notifications and about. */
export const SettingsScreen: React.FC = () => {
  const { profile } = useGarage();
  const { isDark, toggle } = useTheme();
  const { goHome, goTo } = useHomeNav();
  const { setEditing, askKind, delegates, setKind } = useHomeLayout();
  const { notify } = useNotice();
  // NOT SAVED YET: the notification switches live only in this screen's state; no backend or storage persists them.
  const [notifs, setNotifs] = useState<Record<NotifKey, boolean>>({ sos: true, booking: true, payment: true });

  return (
    <View style={styles.flex1}>
      <PageBand title="සැකසුම් සහ මනාපයන්" />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.section}>දැනුම්දීම්</Text>
        <View style={styles.card}>
          {NOTIFS.map((n, i) => (
            <View key={n.key} style={[styles.row, i > 0 && styles.divider]}>
              <Text style={styles.label}>{n.label}</Text>
              <View style={styles.switchBox}><Switch
                value={notifs[n.key]}
                onValueChange={(v) => setNotifs((prev) => ({ ...prev, [n.key]: v }))}
                trackColor={{ false: Colors.subtleBorder, true: Colors.success }}
                thumbColor="#ffffff"
                accessibilityLabel={n.accessibilityLabel}
              /></View>
            </View>
          ))}
        </View>

        <Text style={styles.section}>ගිණුම</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.label}>ගරාජ් නම</Text>
              <Text style={styles.value}>{profile.name}</Text>
            </View>
          </View>
          <View style={[styles.row, styles.divider]}>
            <View style={styles.rowText}>
              <Text style={styles.label}>දුරකථන අංකය</Text>
              <Text style={styles.value}>{profile.phone}</Text>
            </View>
          </View>
          <View style={[styles.row, styles.divider]}>
            <View style={styles.rowText}>
              <Text style={styles.label}>ලිපිනය</Text>
              <Text style={styles.value}>{profile.address}</Text>
            </View>
          </View>
          <Pressable style={({ pressed }) => [styles.row, styles.divider, pressed && styles.pressed]} onPress={() => notify({ icon: '🏦', title: 'ගෙවීම් ගිණුම', body: 'ගෙවීම් ගිණුම් සැකසුම ඉක්මනින් එනවා', tone: 'primary' })} accessibilityRole="button" accessibilityLabel="Payout account">
            <Text style={styles.label}>ගෙවීම් ගිණුම</Text>
            <Text style={styles.value}>Commercial Bank ···4521 ›</Text>
          </Pressable>
          <Pressable style={({ pressed }) => [styles.row, styles.divider, pressed && styles.pressed]} onPress={() => goTo('garage')} accessibilityRole="button" accessibilityLabel="Edit garage profile">
            <Text style={styles.label}>ගරාජ පැතිකඩ සංස්කරණය</Text>
            <Text style={styles.check}>›</Text>
          </Pressable>
        </View>

        {/* The question asked once on Home; here it can be answered again, for example when the first mechanic joins. */}
        <Text style={styles.section}>කාර්මිකයන්ට මුළු රැකියා පවරනවද?</Text>
        <View style={styles.card} accessibilityRole="radiogroup">
          {(['team', 'solo'] as const).map((p, i) => {
            const on = !askKind && delegates === (p === 'team');
            return (
              <Pressable key={p} style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && styles.pressed]} onPress={() => !on && setKind(p === 'team')} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`Garage kind: ${p}`}>
                <Text style={styles.label}>{HOME_PRESETS[p].ask}</Text>
                {on && <Text style={styles.check}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.note}>“ඔව්” නම්, SOS එකකට යන්නේ කවුදැයි ඔබෙන් අසයි. මුල් පිටුවත් ඒ අනුව සැකසේ.</Text>

        <Text style={styles.section}>පෙනුම</Text>
        <View style={styles.card}>
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            onPress={toggle}
            accessibilityRole="switch"
            accessibilityState={{ checked: isDark }}
            accessibilityLabel="Toggle theme"
          >
            <Text style={styles.label}>{isDark ? 'අඳුරු මාදිලිය' : 'ආලෝක මාදිලිය'}</Text>
            <ThemeToggle isDark={isDark} onToggle={toggle} />
          </Pressable>
        </View>

        <Text style={styles.section}>මුල් පිටුව</Text>
        <View style={styles.card}>
          <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => { setEditing(true); goHome(); }} accessibilityRole="button" accessibilityLabel="Change Home layout">
            <Text style={styles.label}>මුල් පිටුවේ පිරිසැලසුම වෙනස් කරන්න</Text>
            <Text style={styles.check}>›</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>භාෂාව</Text>
        <View style={styles.card}>
          <View style={styles.row} accessibilityRole="radio" accessibilityState={{ selected: true }} accessibilityLabel="Sinhala, selected">
            <Text style={styles.label}>සිංහල</Text>
            <Text style={styles.check}>✓</Text>
          </View>
          <View style={[styles.row, styles.divider, styles.dim]} accessible accessibilityLabel="English, coming soon">
            <Text style={styles.label}>English</Text>
            <Text style={styles.soon}>ඉක්මනින්</Text>
          </View>
        </View>

        <Text style={styles.section}>ගැන</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>app අනුවාදය</Text>
            <Text style={styles.value}>{APP_VERSION}</Text>
          </View>
          <View style={[styles.row, styles.divider]}>
            <Text style={styles.label}>OnGarage ගැන</Text>
            <Text style={styles.value}>ගරාජ් හිමියන් සඳහා</Text>
          </View>
        </View>
        <Pressable style={styles.signOut} onPress={() => notify({ icon: '👋', title: 'ගිණුමෙන් ඉවත් වන්න', body: 'ඉවත් විය (demo): තවම පිවිසුමක් නැත', tone: 'primary' })} accessibilityRole="button" accessibilityLabel="Sign out">
          <Text style={styles.signOutText}>ගිණුමෙන් ඉවත් වන්න</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    body: { padding: 16, paddingBottom: 32, gap: 8 },
    section: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginTop: 16, marginLeft: 4 },
    note: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginHorizontal: 4 },
    card: { ...softCard(), borderRadius: 16, overflow: 'hidden' },
    row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
    divider: { borderTopWidth: 1, borderTopColor: Colors.borderColor },
    rowText: { flex: 1, gap: 4 },
    label: { flexShrink: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    value: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    soon: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, backgroundColor: softFill(), borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    check: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.primary },
    switchBox: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    signOut: { minHeight: 44, marginTop: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 22, ...softCard() },
    signOutText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.error },
    dim: { opacity: 0.5 },
    pressed: { opacity: 0.85 },
  })
);
