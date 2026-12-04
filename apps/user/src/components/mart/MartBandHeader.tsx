import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { FONTS, pageHeaderBlue, SegmentTabs, themedStyles } from '@ongarage/shared';
import { VehicleChip } from '../VehicleChip';

/**
 * The header of OnMart's Requests and Orders, measured as the Bids and Activity ones: a blue band with the title row (and the vehicle) over the tab pills and the chips.
 * As the list scrolls (`fold` 0 to 1) the title row folds away; the tabs and chips stay pinned.
 */
export function MartBandHeader<T extends string>({ title, fold, titleH, onTitleHeight, tabs, tab, onTabChange, icons, children }: {
  title: string;
  fold: Animated.Value;
  /** The title row's measured height (0 until measured). */
  titleH: number;
  onTitleHeight: (h: number) => void;
  tabs: { id: T; label: string; count?: number }[];
  tab: T;
  onTabChange: (tab: T) => void;
  /** Icons at the end of the title row. */
  icons?: React.ReactNode;
  /** The chips under the tabs. */
  children?: React.ReactNode;
}) {
  return (
    <Animated.View style={[styles.band, { paddingTop: fold.interpolate({ inputRange: [0, 1], outputRange: [46, 12] }) }]}>
      <Animated.View style={{ overflow: 'hidden', opacity: fold.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), height: titleH ? fold.interpolate({ inputRange: [0, 1], outputRange: [titleH, 0] }) : undefined }}>
        <View style={styles.titleRow} onLayout={(e) => onTitleHeight(Math.round(e.nativeEvent.layout.height))}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
          <VehicleChip onBlue />
          {!!icons && <View style={styles.icons}>{icons}</View>}
        </View>
      </Animated.View>
      <View style={styles.nav}>
        <SegmentTabs pills equal radius={12} items={tabs} value={tab} onChange={onTabChange} />
        {children}
      </View>
    </Animated.View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    band: { paddingHorizontal: 10, paddingBottom: 6, backgroundColor: pageHeaderBlue().from },
    titleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 8, paddingBottom: 14, minHeight: 44 },
    title: { flex: 1, fontSize: 19, lineHeight: 24, fontFamily: FONTS.titleBold, color: '#ffffff' },
    icons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    nav: { marginBottom: 10 },
  })
);
