import React, { createContext, useContext } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Icon, themedStyles } from '@ongarage/shared';
import type { TabId } from '../constants/tabs';

/** What the header buttons do: App provides these (open the menu drawer, go to Home). */
const HomeNavContext = createContext<{ openDrawer: () => void; goHome: () => void; goTo: (tab: TabId) => void }>({ openDrawer: () => {}, goHome: () => {}, goTo: () => {} });
export const useHomeNav = () => useContext(HomeNavContext);
export const HomeNavProvider = HomeNavContext.Provider;

/** The start of every page header except Home: a back arrow to Home. The side menu opens from the avatar on Home. */
export const HomeHeaderButtons: React.FC<{ onLight?: boolean }> = ({ onLight }) => {
  const { goHome } = useContext(HomeNavContext);
  return (
    <Pressable style={[styles.back, onLight && styles.backLight]} onPress={goHome} accessibilityRole="button" accessibilityLabel="Go to Home">
      <Icon name="arrow-left" size={24} color={onLight ? '#0e2a5c' : '#ffffff'} />
    </Pressable>
  );
};

const styles = themedStyles(() => StyleSheet.create({
  back: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  backLight: { backgroundColor: '#e6eefb' },
}));
