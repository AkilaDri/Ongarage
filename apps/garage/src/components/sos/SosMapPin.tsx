import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Colors, navy, themedStyles } from '@ongarage/shared';
import { BreakdownArt } from '../BreakdownArt';
import { SOS_RED } from './SosRequestCard';

/**
 * One request on the map: a round disc with the breakdown's art (44 px touch
 * target). The time is in the bottom strip, so the pin stays small and does not collide. The newest request is the
 * only red pin; the others are neutral. The selected pin is larger with a navy ring.
 * (x, y) is the disc's centre, already projected by the map.
 */
export const SosMapPin: React.FC<{
  x: number;
  y: number;
  breakdownId: string;
  newest: boolean;
  selected: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}> = ({ x, y, breakdownId, newest, selected, accessibilityLabel, onPress }) => (
  <View style={[styles.wrap, { left: x - 22, top: y - 22 }]} pointerEvents="box-none">
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ selected }} onPress={onPress} style={styles.touch}>
      <View style={[styles.disc, newest && styles.discNewest, selected && styles.discSelected]}>
        <BreakdownArt id={breakdownId} size={30} />
      </View>
    </Pressable>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { position: 'absolute', width: 44, height: 44 },
    touch: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    disc: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.bgCard,
      borderWidth: 2,
      borderColor: Colors.textMain,
    },
    discNewest: { backgroundColor: SOS_RED, borderColor: '#ffffff' },
    discSelected: { borderColor: navy(), borderWidth: 3, transform: [{ scale: 1.15 }] },
  })
);
