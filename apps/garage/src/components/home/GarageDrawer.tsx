import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, softCard, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { useNotice } from '../../context/NoticeContext';
import type { HomeDest } from '../../constants/homeLayout';
import { DRAWER_ITEMS, SETTINGS_ITEM, type DrawerItem } from './drawerItems';

/** The garage's menu ("launch" style of the mock-up): identity, search, recent places, then every place as a card. */
export const GarageDrawer: React.FC<{ visible: boolean; onClose: () => void; onGo: (d: HomeDest | 'home') => void; recent: HomeDest[] }> = ({ visible, onClose, onGo, recent }) => {
  const { profile } = useGarage();
  const { notify } = useNotice();
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const shown = useMemo(() => (term ? DRAWER_ITEMS.filter((i) => i.label.toLowerCase().includes(term) || i.en.toLowerCase().includes(term)) : DRAWER_ITEMS), [term]);
  const recentItems = recent.map((d) => DRAWER_ITEMS.find((i) => i.dest === d)).filter(Boolean).slice(0, 3) as DrawerItem[];
  const open = (i: DrawerItem) => {
    if (!i.dest) {
      notify({ icon: i.emoji, title: i.label, body: 'ඉක්මනින් එනවා', tone: 'primary' });
      return;
    }
    setQ('');
    onClose();
    onGo(i.dest);
  };
  const card = (i: DrawerItem) => (
    <Pressable key={i.id} style={[styles.card, !i.dest && styles.soon]} onPress={() => open(i)} accessibilityRole="button" accessibilityLabel={`Menu: ${i.en}`}>
      <Text style={styles.cardEmoji}>{i.emoji}</Text>
      <View style={styles.cardBody}>
        <Text style={styles.cardText} numberOfLines={2}>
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
          <View style={styles.search}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput style={styles.searchInput} placeholder="මෙනුවේ සොයන්න" placeholderTextColor={Colors.textMuted} value={q} onChangeText={setQ} accessibilityLabel="Search the menu" />
          </View>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {!term && recentItems.length > 0 && (
              <>
                <Text style={styles.sec}>මෑතකදී</Text>
                {recentItems.map((i) => (
                  <Pressable key={i.id} style={styles.row} onPress={() => open(i)} accessibilityRole="button" accessibilityLabel={`Menu recent: ${i.en}`}>
                    <Text style={styles.rowEmoji}>{i.emoji}</Text>
                    <Text style={styles.rowText} numberOfLines={1}>
                      {i.label}
                    </Text>
                  </Pressable>
                ))}
              </>
            )}
            {!term && <Text style={styles.sec}>සියල්ල</Text>}
            {shown.length === 0 ? <Text style={styles.empty}>කිසිවක් හමු නොවීය</Text> : <View style={styles.grid}>{shown.map(card)}</View>}
          </ScrollView>
          <View style={styles.foot}>
            {card(SETTINGS_ITEM)}
            <Text style={styles.version}>Version 1.0.0</Text>
          </View>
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
    search: { marginHorizontal: 16, height: 44, borderRadius: 22, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, ...softCard() },
    searchIcon: { fontSize: 15, lineHeight: 22 },
    searchInput: { flex: 1, fontSize: 15, fontFamily: FONTS.bodyRegular, color: Colors.textMain, padding: 0 },
    body: { paddingBottom: 16 },
    sec: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: Colors.textMuted, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 48, paddingHorizontal: 20 },
    rowEmoji: { fontSize: 20, lineHeight: 28 },
    rowText: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginTop: 8 },
    card: { width: '48%', flexGrow: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, ...softCard() },
    soon: { opacity: 0.5 },
    cardEmoji: { fontSize: 20, lineHeight: 28 },
    cardBody: { flex: 1 },
    cardText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    soonText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    empty: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', padding: 32 },
    foot: { paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8 },
    version: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', marginTop: 8 },
  })
);
