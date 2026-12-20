import React, { createContext, useContext } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS, HomeLineIcon, themedStyles } from '@ongarage/shared';
import type { TabId } from '../constants/tabs';
import { useGarage } from '../context/GarageContext';

/** What the header buttons do: App provides these (open the menu drawer, go to Home). */
const HomeNavContext = createContext<{ openDrawer: () => void; goHome: () => void; goTo: (tab: TabId) => void }>({ openDrawer: () => {}, goHome: () => {}, goTo: () => {} });
export const useHomeNav = () => useContext(HomeNavContext);
export const HomeNavProvider = HomeNavContext.Provider;

/** The start of every page header except Home: the garage avatar with the menu badge, then a round Home button. */
export const HomeHeaderButtons: React.FC<{ onLight?: boolean }> = ({ onLight }) => {
  const { openDrawer, goHome } = useContext(HomeNavContext);
  const { profile } = useGarage();
  const initials = profile.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  return (
    <View style={styles.row}>
      <Pressable style={styles.avatar} onPress={openDrawer} accessibilityRole="button" accessibilityLabel="Open menu">
        {profile.photo ? <Image source={{ uri: profile.photo }} style={styles.photo} /> : <Text style={styles.avatarText}>{initials}</Text>}
        <View style={styles.burger}><Text style={styles.burgerText}>≡</Text></View>
      </Pressable>
      <Pressable style={[styles.home, onLight && styles.homeLight]} onPress={goHome} accessibilityRole="button" accessibilityLabel="Go to Home">
        <HomeLineIcon active size={24} color={onLight ? '#0e2a5c' : '#ffffff'} />
      </Pressable>
    </View>
  );
};

const styles = themedStyles(() => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fcd535', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 13, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
  burger: { position: 'absolute', right: -4, bottom: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#0e2a5c', borderWidth: 1.5, borderColor: '#fcd535', alignItems: 'center', justifyContent: 'center' },
  burgerText: { fontSize: 12, lineHeight: 14, color: '#ffffff', fontFamily: FONTS.bodyBold },
  photo: { width: 44, height: 44, borderRadius: 22 },
  homeLight: { backgroundColor: '#e6eefb' },
  home: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
}));
