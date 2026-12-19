import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS, themedStyles } from '@ongarage/shared';
import { HomeHeaderButtons } from '../HomeHeaderButtons';
import { ChatHeaderButton } from '../ChatHeaderButton';
import { MART_FOREST } from './martPalette';

/**
 * OnMart's page header, the owner app's OnMart header: the forest band with the title and subtitle in white, the garage's avatar and Home
 * button at the start and the ONCHAT pill at the end. Replaces the shared navy header on this page only.
 */
export const MartPageHeader: React.FC = () => (
  <View style={styles.band} accessibilityRole="header">
    <HomeHeaderButtons />
    <View style={styles.text}>
      <Text style={styles.title} numberOfLines={1}>OnMart</Text>
      <Text style={styles.subtitle} numberOfLines={1}>කොටස් වෙළඳපොළ</Text>
    </View>
    <ChatHeaderButton />
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    band: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: MART_FOREST, paddingLeft: 12, paddingRight: 12, paddingTop: 8, paddingBottom: 4 },
    text: { flex: 1, minWidth: 0 },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    subtitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: 'rgba(255, 255, 255, 0.82)' },
  })
);
