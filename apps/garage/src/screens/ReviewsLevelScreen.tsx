import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, navy, softFill, themedStyles } from '@ongarage/shared';
import { PageBand } from '../components/PageBand';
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
      <PageBand title="Reviews සහ මට්ටම" />
      <View style={styles.segWrap}>
        {TABS.map((t) => (
          <Pressable key={t.id} style={[styles.pill, tab === t.id && styles.pillOn]} onPress={() => setTab(t.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }} accessibilityLabel={t.a11y}>
            <Text style={[styles.pillText, tab === t.id && styles.pillTextOn]}>{t.label}</Text>
          </Pressable>
        ))}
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
    segWrap: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
    pill: { height: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 22, backgroundColor: softFill() },
    pillOn: { backgroundColor: navy() },
    pillText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    pillTextOn: { color: '#ffffff' },
    body: { padding: 16, paddingBottom: 32 },
  })
);
