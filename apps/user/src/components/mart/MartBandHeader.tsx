import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { SegmentTabs, pageHeaderBlue, themedStyles } from '@ongarage/shared';
import { VehicleChip } from '../VehicleChip';
import { OnMartLogo } from './OnMartLogo';
import { pageBg } from '../../utils/material';

/** Space that opens above the page's tabs as the vehicle row folds, so the pinned tabs do not touch the sections' line. */
export const MART_FOLD_GAP = 8;

/** The height of the logo's row above OnMart's sections. */
export const MART_LOGO_ROW = 48;

/**
 * The header of OnMart's Requests, Orders and On Feed: the OnMart logo, OnMart's sections under it, then the vehicle and icons, then the page's own tabs in the white bar
 * on the line where Bids has its tabs, with its chips under them. As the list scrolls (`fold` 0 to 1) the logo and vehicle rows fold away; the rest stays pinned.
 */
export function MartBandHeader<T extends string>({ noVehicle, sections, fold, titleH, onTitleHeight, tabs, tab, onTabChange, icons, children }: {
  /** The page has no vehicle selector, so no vehicle row. */
  noVehicle?: boolean;
  /** OnMart's section tabs. */
  sections: React.ReactNode;
  fold: Animated.Value;
  /** The vehicle row's measured height (0 until measured). */
  titleH: number;
  onTitleHeight: (h: number) => void;
  /** The page's own lists (Received, Pending ...), drawn as the Bids page's tabs. */
  tabs?: { id: T; label: string; count?: number }[];
  tab?: T;
  onTabChange?: (tab: T) => void;
  /** Icons at the end of the vehicle row. */
  icons?: React.ReactNode;
  /** The page's chip row, under the tabs. */
  children?: React.ReactNode;
}) {
  return (
    <>
    <View style={styles.band}>
      {/* As on Home: the logo at the top right, over everything. It folds away with the vehicle row. */}
      <Animated.View style={{ overflow: 'hidden', opacity: fold.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), height: fold.interpolate({ inputRange: [0, 1], outputRange: [MART_LOGO_ROW, 0] }) }}>
        <View style={styles.logoRow}>
          <OnMartLogo />
        </View>
      </Animated.View>
      {sections}
      {!noVehicle && (
        <Animated.View style={{ overflow: 'hidden', opacity: fold.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), height: titleH ? fold.interpolate({ inputRange: [0, 1], outputRange: [titleH, 0] }) : undefined }}>
          <View style={styles.titleRow} onLayout={(e) => onTitleHeight(Math.round(e.nativeEvent.layout.height))}>
            <View style={styles.spacer} />
            <VehicleChip onBlue single />
            <View style={styles.icons}>{icons}</View>
          </View>
        </Animated.View>
      )}
      <Animated.View style={[styles.nav, { marginTop: noVehicle ? MART_FOLD_GAP : fold.interpolate({ inputRange: [0, 1], outputRange: [0, MART_FOLD_GAP] }) }]}>
        {/* A tab is always chosen: one list is always shown. */}
        {!!tabs && tab !== undefined && <SegmentTabs pills equal radius={12} items={tabs} value={tab} onChange={(id) => onTabChange?.(id)} />}
      </Animated.View>
    </View>
    {/* The page's chips sit on the page itself, under the blue band, as pills. */}
    {!!children && <View style={styles.chipStrip}>{children}</View>}
    </>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    band: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6, backgroundColor: pageHeaderBlue().from },
    titleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 8, paddingBottom: 4, minHeight: 48 },
    spacer: { flex: 1 },
    // The logo ends 24 from the screen's edge, as Home's does.
    logoRow: { height: MART_LOGO_ROW, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 14 },
    icons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    nav: { marginBottom: 10 },
    chipStrip: { backgroundColor: pageBg(), paddingBottom: 8 },
  })
);
