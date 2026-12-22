import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS, pageHeaderBlue, themedStyles } from '@ongarage/shared';
import { HomeHeaderButtons } from './HomeHeaderButtons';

/**
 * The compact header band of the Bento design (docs/garage-home-variations/garage-bento-app.html):
 * navy, garage avatar + Home button + a one-line title (left aligned) + an optional action on the right,
 * rounded bottom corners. Anything passed as `children` (tabs, chips, a search field) sits inside the band below the title row.
 * Use it as the first child of a screen; the screen body below it is a normal view on the page background.
 * No subtitle: put extra words in the body.
 */
export const PageBand: React.FC<{ title: string; right?: React.ReactNode; children?: React.ReactNode }> = ({ title, right, children }) => (
  <View style={[styles.band, { borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }]}>
    <View style={styles.row}>
      <HomeHeaderButtons />
      <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} accessibilityRole="header">{title}</Text>
      {right}
    </View>
    {children}
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    band: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14, gap: 12, backgroundColor: pageHeaderBlue().from },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { flex: 1, fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  })
);
