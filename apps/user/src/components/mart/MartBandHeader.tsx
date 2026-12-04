import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { FilterChips, FONTS, Icon, pageHeaderBlue, themedStyles, type IconName } from '@ongarage/shared';
import { VehicleChip } from '../VehicleChip';

// The Bids header's top padding, open and folded.
const OPEN_TOP = 46;
const FOLDED_TOP = 12;
/** How much shorter the folded band is, besides its title row. */
export const MART_FOLD_PAD = OPEN_TOP - FOLDED_TOP;

/**
 * The header of OnMart's Requests, Orders and On Feed, laid out as the Bids one: the title row (title, vehicle, icons), then OnMart's sections where Bids has its
 * tabs, then the page's own chips. As the list scrolls (`fold` 0 to 1) the title row folds away; the sections and chips stay pinned.
 */
export function MartBandHeader<T extends string>({ title, sections, fold, titleH, onTitleHeight, tabs, tab, onTabChange, icons, children }: {
  title: string;
  /** OnMart's section tabs. */
  sections: React.ReactNode;
  fold: Animated.Value;
  /** The title row's measured height (0 until measured). */
  titleH: number;
  onTitleHeight: (h: number) => void;
  /** The page's own lists (Received, Pending ...), drawn as the Bids page's chips. */
  tabs?: { id: T; label: string; count?: number; icon?: IconName }[];
  tab?: T;
  onTabChange?: (tab: T) => void;
  /** Icons at the end of the title row. */
  icons?: React.ReactNode;
  /** The page's own chip row, when it is not a list of `tabs`. */
  children?: React.ReactNode;
}) {
  return (
    <Animated.View style={[styles.band, { paddingTop: fold.interpolate({ inputRange: [0, 1], outputRange: [OPEN_TOP, FOLDED_TOP] }) }]}>
      <Animated.View style={{ overflow: 'hidden', opacity: fold.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), height: titleH ? fold.interpolate({ inputRange: [0, 1], outputRange: [titleH, 0] }) : undefined }}>
        <View style={styles.titleRow} onLayout={(e) => onTitleHeight(Math.round(e.nativeEvent.layout.height))}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{title}</Text>
          <VehicleChip onBlue />
          <View style={styles.icons}>{icons}</View>
        </View>
      </Animated.View>
      <View style={styles.nav}>
        {sections}
        {!!tabs && (
          <FilterChips
            plain
            onBlue
            radius={10}
            items={tabs.map((t) => {
              const glyph = t.icon;
              return { id: t.id, label: t.label, count: t.count, tone: 'blue' as const, icon: glyph ? (on: boolean) => <Icon name={glyph} size={16} color={on ? '#facc15' : '#ffffff'} /> : undefined };
            })}
            value={tab ?? null}
            // Touching the open chip again leaves it open: one list is always shown.
            onChange={(id) => id && onTabChange?.(id)}
          />
        )}
        {children}
      </View>
    </Animated.View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    // The Bids header's measures.
    band: { paddingHorizontal: 10, paddingBottom: 6, backgroundColor: pageHeaderBlue().from },
    titleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 8, paddingBottom: 14, minHeight: 44 },
    title: { flex: 1, fontSize: 19, lineHeight: 24, fontFamily: FONTS.titleBold, color: '#ffffff' },
    icons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    nav: { marginBottom: 10 },
  })
);
