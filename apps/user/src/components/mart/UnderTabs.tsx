import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS } from '@ongarage/shared';

/** A page's own lists under OnMart's section tabs: underlined words on the blue band, a lighter level, so the two rows are not read as the same choice. */
export function UnderTabs<T extends string>({ items, value, onChange }: { items: { id: T; label: string; count?: number }[]; value: T; onChange: (id: T) => void }) {
  return (
    <View style={s.tabs} accessibilityRole="tablist">
      {items.map((t) => {
        const on = t.id === value;
        return (
          <Pressable key={t.id} style={s.tab} onPress={() => onChange(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}>
            <View style={s.word}>
              <Text style={[s.text, on && s.textOn]} numberOfLines={1}>
                {t.label}
              </Text>
              {!!t.count && t.count > 0 && (
                <View style={s.badge}>
                  <Text style={s.badgeText}>{t.count > 9 ? '9+' : t.count}</Text>
                </View>
              )}
            </View>
            <View style={[s.line, on && s.lineOn]} />
          </Pressable>
        );
      })}
    </View>
  );
}

// Plain styles: the band is the same fixed blue in either theme. One weight, so the words do not move when chosen.
const s = StyleSheet.create({
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, minHeight: 44, justifyContent: 'flex-end', alignItems: 'center', gap: 6 },
  word: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  text: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: 'rgba(255, 255, 255, 0.7)' },
  textOn: { color: '#ffffff' },
  badge: { minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#facc15' },
  badgeText: { fontSize: 10.5, fontFamily: FONTS.bodyBold, color: '#111827' },
  line: { alignSelf: 'stretch', marginHorizontal: 16, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  lineOn: { backgroundColor: '#facc15' },
});
