import React, { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { pageHeaderBlue, themedStyles } from '@ongarage/shared';
import { pageBg } from '../utils/material';

/**
 * A page's chip row under its blue band. As the list scrolls (`progress` 0 to 1) the chips fade and fold away completely, so the owner reads the
 * list with the tabs only; they come back at the top of the list. `onHeight` reports the unfolded height, so the caller can fold the list's scroll by the
 * same amount as the band loses (no gap opens between the band and the first card).
 */
export const FoldingChips: React.FC<{ progress: Animated.Value; onHeight?: (h: number) => void; children: React.ReactNode }> = ({ progress, onHeight, children }) => {
  const [h, setH] = useState(0);
  return (
    <View style={styles.blue}>
      <Animated.View style={[styles.clip, h ? { height: progress.interpolate({ inputRange: [0, 1], outputRange: [h, 0], extrapolate: 'clamp' }) } : null]}>
        <Animated.View
          style={[styles.chips, { opacity: progress.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' }) }]}
          onLayout={(e) => {
            const next = Math.round(e.nativeEvent.layout.height);
            // Only the unfolded height counts; measured while the row is still whole.
            if (next !== h && (!h || next > h)) {
              setH(next);
              onHeight?.(next);
            }
          }}
        >
          {children}
        </Animated.View>
      </Animated.View>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    blue: { backgroundColor: pageHeaderBlue().from },
    clip: { overflow: 'hidden' },
    chips: { backgroundColor: pageBg(), paddingBottom: 8 },
  })
);
