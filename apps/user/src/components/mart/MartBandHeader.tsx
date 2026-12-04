import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { pageHeaderBlue, themedStyles } from '@ongarage/shared';
import { VehicleChip } from '../VehicleChip';
import { UnderTabs } from './UnderTabs';

/**
 * The header of OnMart's Requests and Orders: a blue band with OnMart's sections, the vehicle row, then the page's own underlined tabs.
 * As the list scrolls (`fold` 0 to 1) the vehicle row folds away; the sections and tabs stay pinned.
 */
export function MartBandHeader<T extends string>({ sections, fold, titleH, onTitleHeight, tabs, tab, onTabChange, icons, children }: {
  /** OnMart's section tabs. */
  sections: React.ReactNode;
  fold: Animated.Value;
  /** The vehicle row's measured height (0 until measured). */
  titleH: number;
  onTitleHeight: (h: number) => void;
  tabs: { id: T; label: string; count?: number }[];
  tab: T;
  onTabChange: (tab: T) => void;
  /** Icons at the end of the vehicle row. */
  icons?: React.ReactNode;
  /** Anything more under the tabs. */
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.band}>
      {sections}
      <Animated.View style={{ overflow: 'hidden', opacity: fold.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), height: titleH ? fold.interpolate({ inputRange: [0, 1], outputRange: [titleH, 0] }) : undefined }}>
        <View style={styles.titleRow} onLayout={(e) => onTitleHeight(Math.round(e.nativeEvent.layout.height))}>
          <VehicleChip onBlue />
          <View style={styles.flex1} />
          {!!icons && <View style={styles.icons}>{icons}</View>}
        </View>
      </Animated.View>
      <View style={styles.nav}>
        <UnderTabs items={tabs} value={tab} onChange={onTabChange} />
        {children}
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    band: { paddingHorizontal: 10, paddingTop: 4, paddingBottom: 6, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, backgroundColor: pageHeaderBlue().from },
    titleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 8, paddingVertical: 4, minHeight: 52 },
    flex1: { flex: 1 },
    icons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    nav: { marginBottom: 2 },
  })
);
