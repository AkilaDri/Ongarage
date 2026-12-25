import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS, pageHeaderBlue, themedStyles } from '@ongarage/shared';
import { pageBg } from '../utils/material';
import { HomeHeaderButtons } from './HomeHeaderButtons';

/** How far a PageBand folds away on scroll: the space above the title plus the title row. */
export const PAGE_BAND_FOLD = 24 + 48;

/**
 * The header of every garage page except Home, in Home's shape and sizes (docs/garage-home-variations/garage-page-header.html):
 * navy, a back arrow, a one-line title, an optional action on the right, and the page sheet curving up over the navy.
 * Anything passed as `children` (tabs, chips, a search field) sits inside the navy below the title row.
 * Use it as the first child of a screen. No subtitle: put extra words in the body.
 */
export const PageBand: React.FC<{ title: string; /** Replaces the one-line title, for a header that says more. */ titleContent?: React.ReactNode; right?: React.ReactNode; children?: React.ReactNode; /** 12 above and below the row (the SOS page). */ tight?: boolean }> = ({ title, titleContent, right, children, tight }) => (
  <View>
    <View style={[styles.band, !!children && styles.bandWithChildren, tight && styles.bandTight]}>
      <View style={styles.row}>
        <HomeHeaderButtons />
        {titleContent ?? <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} accessibilityRole="header">{title}</Text>}
        {right}
      </View>
      {children}
    </View>
    <View style={styles.cap} />
  </View>
);

const styles = themedStyles(
  () =>
    StyleSheet.create({
      band: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40, gap: 12, backgroundColor: pageHeaderBlue().from },
      bandWithChildren: { paddingBottom: 32 },
      bandTight: { paddingTop: 12, paddingBottom: 32 },
      row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
      title: { flex: 1, fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      cap: { height: 20, marginTop: -20, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: pageBg() },
    }),
  { exactType: true }
);
