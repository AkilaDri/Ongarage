import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, SegmentTabs, pageHeaderBlue, themedStyles } from '@ongarage/shared';
import { HomeHeaderButtons } from '../components/HomeHeaderButtons';
import { ReviewsTab } from '../components/reviews/ReviewsTab';
import { LevelTab } from '../components/reviews/LevelTab';
import { PerformanceTab } from '../components/reviews/PerformanceTab';

type Tab = 'reviews' | 'level' | 'performance';

const TABS: { id: Tab; label: string; a11y: string }[] = [
  { id: 'reviews', label: 'Reviews', a11y: 'Reviews' },
  { id: 'level', label: 'මට්ටම', a11y: 'Level' },
  { id: 'performance', label: 'කාර්ය සාධනය', a11y: 'Performance' },
];

/**
 * Reviews and level: the customer ratings with replies, the level ladder and its requirements, and the performance numbers
 * the app computes. Data comes from GarageContext; nothing here is invented.
 * Wire in App.tsx: `{tab === 'reviews' && <ReviewsLevelScreen />}` (the header buttons need the HomeNavProvider above it).
 */
export const ReviewsLevelScreen: React.FC = () => {
  const [tab, setTab] = useState<Tab>('reviews');
  return (
    <View style={styles.flex1}>
      <View style={styles.band}>
        <HomeHeaderButtons onLight />
        <Text style={styles.title}>Reviews සහ මට්ටම</Text>
        <Text style={styles.sub}>ගනුදෙනුකරුවන්ගේ ශ්‍රේණි, ඔබගේ මට්ටම සහ කාර්ය සාධනය</Text>
      </View>
      <View style={styles.segWrap}>
        <SegmentTabs pills items={TABS.map((t) => ({ id: t.id, label: t.label, a11y: t.a11y }))} value={tab} onChange={setTab} />
      </View>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {tab === 'reviews' && <ReviewsTab />}
        {tab === 'level' && <LevelTab />}
        {tab === 'performance' && <PerformanceTab />}
      </ScrollView>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    band: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, backgroundColor: pageHeaderBlue().from },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff', marginTop: 8 },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#ffffff', opacity: 0.85 },
    segWrap: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
    body: { padding: 16, paddingBottom: 32 },
  })
);
