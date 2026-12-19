import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS } from '@ongarage/shared';
import { MART_TABS, type MartSegment } from '../../constants/tabs';
import { useOwnerCounts } from '../OwnerNav';
import { bandInk, onYellowBand, martSwap } from '../../utils/martInk';

/**
 * OnMart's main sections at the top of each of its pages' blue header (the bottom bar stays OnGarage's): words with a yellow line under the open one,
 * so they do not look like the page's own tabs in the white bar below. Each carries what is new on it.
 */
export const MartSectionTabs: React.FC<{ section: MartSegment; onSection: (next: MartSegment) => void }> = ({ section, onSection }) => {
  const counts = useOwnerCounts();
  const news: Partial<Record<MartSegment, number>> = { mine: counts.mart.requests, wall: counts.mart.wall, orders: counts.mart.orders };
  return (
    <View style={styles.row}>
      <View pointerEvents="none" style={[styles.rule, onYellowBand() && { backgroundColor: bandInk(0.2) }]} />
      {MART_TABS.filter((t) => t.id !== 'ongarage').map((t) => {
        const id = t.id as MartSegment;
        const on = id === section;
        const count = news[id] ?? 0;
        return (
          <Pressable key={id} style={styles.tab} onPress={() => onSection(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.accessibilityLabel}>
            <View style={styles.word}>
              <Text style={[styles.label, on && styles.labelOn, onYellowBand() && { color: bandInk(on ? 1 : 0.8) }]} numberOfLines={1}>
                {t.label}
              </Text>
              {count > 0 && (
                <View style={[styles.badge, onYellowBand() && { backgroundColor: martSwap('#fcd535') }]}>
                  <Text style={[styles.badgeText, onYellowBand() && { color: '#1e293b' }]}>{count}</Text>
                </View>
              )}
            </View>
            {on && <View style={[styles.line, onYellowBand() && { backgroundColor: martSwap('#fcd535') }]} />}
          </Pressable>
        );
      })}
    </View>
  );
};

// Always on the blue band, so the colours are fixed. One weight chosen or not, so no word moves.
const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginHorizontal: 8, marginBottom: 0, paddingBottom: 8 },
  // The thin line sits 8 px above the foot of the green, so the open tab's line has a little green behind it.
  rule: { position: 'absolute', left: 0, right: 0, bottom: 8, height: 1, backgroundColor: 'rgba(255, 255, 255, 0.2)' },
  tab: { flexGrow: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  word: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  label: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: 'rgba(255, 255, 255, 0.72)' },
  labelOn: { color: '#ffffff' },
  line: { position: 'absolute', left: 10, right: 10, bottom: 0, height: 3, borderRadius: 2, backgroundColor: martSwap('#fcd535') },
  badge: { minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: martSwap('#fcd535') },
  badgeText: { fontSize: 12, fontFamily: FONTS.bodyBold, color: '#111827' },
});
