import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS, themedStyles } from '@ongarage/shared';
import { MART_TABS } from '../../constants/martTabs';
import { useMart } from '../../context/MartContext';
import type { MartSegment } from '../../screens/MartScreen';
import { MART_FOREST, MART_LIME } from './martPalette';

/** OnMart's four sections (Shops, Requests, On Feed, Orders) in the owner app's order (the garage's bottom bar and its OnGarage middle button are gone). */
const SECTIONS: { id: MartSegment; label: string; accessibilityLabel: string }[] = MART_TABS.filter((t) => t.id !== 'ongarage').map((t) => ({
  id: t.id as MartSegment,
  label: t.label,
  accessibilityLabel: t.accessibilityLabel ?? t.label,
}));

/**
 * OnMart's four sections as white words on the forest band, under its header, the same as the owner app: the open one has a lime line under it,
 * and each carries what is new on it (a count badge in lime).
 */
export const MartTopTabs: React.FC<{ section: MartSegment; onSection: (next: MartSegment) => void }> = ({ section, onSection }) => {
  const { attention } = useMart();
  const news: Partial<Record<MartSegment, number>> = { mine: attention.requests, wall: attention.wall, orders: attention.orders };
  return (
    <View style={styles.row} accessibilityRole="tablist">
      <View pointerEvents="none" style={styles.rule} />
      {SECTIONS.map((t) => {
        const on = t.id === section;
        const count = news[t.id] ?? 0;
        return (
          <Pressable key={t.id} style={styles.tab} onPress={() => onSection(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.accessibilityLabel}>
            <View style={styles.word}>
              <Text style={[plain.label, on && plain.labelOn]} numberOfLines={1}>
                {t.label}
              </Text>
              {count > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{count}</Text>
                </View>
              )}
            </View>
            {on && <View style={styles.line} />}
          </Pressable>
        );
      })}
    </View>
  );
};

// One weight for every word (the open one is only brighter), so no word moves when a section opens.
const styles = themedStyles(() =>
  StyleSheet.create({
    row: { flexDirection: 'row', backgroundColor: MART_FOREST, paddingHorizontal: 16, paddingBottom: 8 },
    rule: { position: 'absolute', left: 16, right: 16, bottom: 8, height: 1, backgroundColor: 'rgba(255, 255, 255, 0.18)' },
    tab: { flexGrow: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
    word: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    line: { position: 'absolute', left: 10, right: 10, bottom: 0, height: 3, borderRadius: 2, backgroundColor: MART_LIME },
    badge: { minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_LIME },
    badgeText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#111827' },
  })
);

// Not themed, so the shared pass does not enlarge the words: the owner app's section words are 14 px, regular, the open one only whiter.
const plain = StyleSheet.create({
  label: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: 'rgba(255, 255, 255, 0.78)' },
  labelOn: { color: '#ffffff' },
});
