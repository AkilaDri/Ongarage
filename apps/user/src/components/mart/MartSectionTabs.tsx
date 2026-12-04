import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS } from '@ongarage/shared';
import { MART_TABS } from '../../constants/tabs';
import type { MartSegment } from '../../screens/MartScreen';
import { useOwnerCounts } from '../OwnerNav';

/**
 * OnMart's sections, at the top of each of its pages (the bottom bar stays OnGarage's). Underlined words on the blue band, one level above the
 * page's own pill tabs (Received / Pending / Expired), so the two rows are not read as the same choice.
 */
export const MartSectionTabs: React.FC<{ section: MartSegment; onSection: (next: MartSegment) => void }> = ({ section, onSection }) => {
  const counts = useOwnerCounts();
  const news: Partial<Record<MartSegment, number>> = { mine: counts.mart.requests, wall: counts.mart.wall, orders: counts.mart.orders };
  return (
    <View style={s.tabs} accessibilityRole="tablist">
      {MART_TABS.filter((t) => t.id !== 'ongarage').map((t) => {
        const id = t.id as MartSegment;
        const on = section === id;
        const n = news[id] ?? 0;
        return (
          <Pressable key={id} style={s.tab} onPress={() => onSection(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.accessibilityLabel ?? t.label}>
            <View style={s.word}>
              <Text style={[s.text, on && s.textOn]} numberOfLines={1}>
                {t.label}
              </Text>
              {n > 0 && (
                <View style={s.badge}>
                  <Text style={s.badgeText}>{n > 9 ? '9+' : n}</Text>
                </View>
              )}
            </View>
            <View style={[s.line, on && s.lineOn]} />
          </Pressable>
        );
      })}
    </View>
  );
};

// Plain styles: the band is the same fixed blue as Home's in either theme. One weight, so the words do not move when chosen.
const s = StyleSheet.create({
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, minHeight: 46, justifyContent: 'flex-end', alignItems: 'center', gap: 6 },
  word: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  text: { fontSize: 14.5, lineHeight: 21, fontFamily: FONTS.bodyBold, color: 'rgba(255, 255, 255, 0.7)' },
  textOn: { color: '#ffffff' },
  badge: { minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#facc15' },
  badgeText: { fontSize: 10.5, fontFamily: FONTS.bodyBold, color: '#111827' },
  line: { alignSelf: 'stretch', marginHorizontal: 10, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  lineOn: { backgroundColor: '#facc15' },
});
