import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, LevelBadge, softCard, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { useNotice } from '../../context/NoticeContext';
import type { HomeDest } from '../../constants/homeLayout';
import { DRAWER_GROUPS, type DrawerGroup, type DrawerItem } from './drawerItems';

/**
 * The garage's menu: identity, search, recent places, then the places in groups (Messages alone at the top, then Work, Money, OnMart,
 * My Shop when the parts shop is on, Garage, and Help and Settings at the bottom). A place with no screen yet is dimmed ("ඉක්මනින්").
 */
export const GarageDrawer: React.FC<{ visible: boolean; onClose: () => void; onGo: (d: HomeDest | 'home') => void; recent: HomeDest[] }> = ({ visible, onClose, onGo, recent }) => {
  const { profile, level, rating, reviews } = useGarage();
  const { notify } = useNotice();
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  // My Shop is only in the menu while the garage's parts shop is switched on.
  const groups: DrawerGroup[] = useMemo(() => DRAWER_GROUPS.filter((g) => !g.needsPartsShop || !!profile.sellsParts), [profile.sellsParts]);
  const allItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const matches = useMemo(() => (term ? allItems.filter((i) => i.label.toLowerCase().includes(term) || i.en.toLowerCase().includes(term)) : []), [term, allItems]);
  const recentItems = recent.map((d) => allItems.find((i) => i.dest === d)).filter(Boolean).slice(0, 3) as DrawerItem[];
  const open = (i: DrawerItem) => {
    if (!i.dest) {
      notify({ icon: i.emoji, title: i.label, body: 'ඉක්මනින් එනවා', tone: 'primary' });
      return;
    }
    setQ('');
    onClose();
    onGo(i.dest);
  };
  const row = (i: DrawerItem, label: string) => (
    <Pressable key={i.id} style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => open(i)} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={styles.rowEmoji}>{i.emoji}</Text>
      <View style={styles.rowBody}>
        <Text style={[styles.rowText, !i.dest && styles.dimText]} numberOfLines={1}>
          {i.label}
        </Text>
        {!i.dest && <Text style={styles.soonText}>ඉක්මනින්</Text>}
      </View>
    </Pressable>
  );
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.panel}>
          <View style={styles.head}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{profile.name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()}</Text>
            </View>
            <View style={styles.headText}>
              <Text style={styles.name} numberOfLines={1}>
                {profile.name}
              </Text>
              <Text style={styles.sub}>OnGarage ගරාජය</Text>
            </View>
            <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close menu">
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          <Pressable style={({ pressed }) => [styles.standing, pressed && styles.pressed]} onPress={() => { onClose(); onGo('reviews'); }} accessibilityRole="button" accessibilityLabel="Open reviews and level">
            <View><LevelBadge level={level.id} compact /></View>
            <Text style={[styles.rowText, styles.rowBody]}>★ {rating.average.toFixed(1)} <Text style={styles.sub}>· Reviews {reviews.length}</Text></Text>
            <Text style={styles.sub}>›</Text>
          </Pressable>
          <View style={styles.search}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput style={styles.searchInput} placeholder="මෙනුවේ සොයන්න" placeholderTextColor={Colors.textMuted} value={q} onChangeText={setQ} accessibilityLabel="Search the menu" />
          </View>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {term ? (
              matches.length === 0 ? (
                <Text style={styles.empty}>කිසිවක් හමු නොවීය</Text>
              ) : (
                <View style={styles.card}>{matches.map((i) => row(i, `Menu: ${i.en}`))}</View>
              )
            ) : (
              <>
                {recentItems.length > 0 && (
                  <>
                    <Text style={styles.sec}>මෑතකදී</Text>
                    <View style={styles.card}>{recentItems.map((i) => row(i, `Menu recent: ${i.en}`))}</View>
                  </>
                )}
                {groups.map((g) => (
                  <View key={g.id}>
                    <Text style={styles.sec}>{g.heading}</Text>
                    <View style={styles.card}>{g.items.map((i) => row(i, `Menu: ${i.en}`))}</View>
                  </View>
                ))}
                <Text style={styles.version}>Version 1.0.0</Text>
              </>
            )}
          </ScrollView>
        </View>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close menu backdrop" />
      </View>
    </Modal>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    root: { flex: 1, flexDirection: 'row' },
    scrim: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)' },
    panel: { width: '88%', maxWidth: 364, backgroundColor: Colors.bgBody, borderTopRightRadius: 26, borderBottomRightRadius: 26, paddingTop: 48, overflow: 'hidden' },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12 },
    avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fcd535', borderWidth: 3, borderColor: '#0e2a5c', alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
    headText: { flex: 1 },
    name: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    closeText: { fontSize: 17, lineHeight: 24, color: Colors.textMuted },
    standing: { marginHorizontal: 16, marginBottom: 8, minHeight: 48, paddingHorizontal: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, ...softCard() },
    search: { marginHorizontal: 16, height: 44, borderRadius: 22, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, ...softCard() },
    searchIcon: { fontSize: 15, lineHeight: 22 },
    searchInput: { flex: 1, fontSize: 15, fontFamily: FONTS.bodyRegular, color: Colors.textMain, padding: 0 },
    body: { paddingBottom: 16 },
    sec: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: Colors.textMuted, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 6 },
    card: { marginHorizontal: 16, borderRadius: 16, overflow: 'hidden', ...softCard() },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 8, paddingHorizontal: 14 },
    pressed: { opacity: 0.6 },
    rowEmoji: { fontSize: 20, lineHeight: 28 },
    rowBody: { flex: 1 },
    rowText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    dimText: { opacity: 0.5 },
    soonText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    empty: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', padding: 32 },
    version: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', marginTop: 16 },
  })
);
