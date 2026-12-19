import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, pageHeaderBlue, themedStyles } from '@ongarage/shared';
import { HomeHeaderButtons } from '../components/HomeHeaderButtons';
import { MyShopSummary, type MyShopCounts } from '../components/home/MyShopSummary';

// No shop data reaches the garage app yet: the parts shop runs in the OnMart Shop app (not built). Zeros until it does.
const NO_SHOP_DATA: MyShopCounts = { requests: 0, pickups: 0, lowStock: 0 };

/** My Shop: the garage's own parts shop, summarised here; the full back office is the OnMart Shop app. Opened from the drawer when the parts shop is on. */
export const MyShopScreen: React.FC = () => (
  <View style={styles.flex1}>
    <View style={styles.band}>
      <HomeHeaderButtons onLight />
      <Text style={styles.title}>මගේ වෙළඳසැල</Text>
      <Text style={styles.sub}>OnMart · කොටස් විකුණුම්</Text>
    </View>
    <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
      <MyShopSummary counts={NO_SHOP_DATA} />
    </ScrollView>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    band: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, backgroundColor: pageHeaderBlue().from },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff', marginTop: 8 },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#ffffff', opacity: 0.85 },
    body: { paddingBottom: 24 },
  })
);
