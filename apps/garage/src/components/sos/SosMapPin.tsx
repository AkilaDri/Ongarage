import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, softShadow, themedStyles } from '@ongarage/shared';
import { BreakdownArt } from '../BreakdownArt';
import { SOS_RED } from './SosRequestCard';

const W = 160;

/**
 * One request on the map: a round disc with the breakdown's art (the disc and the label are one touch target) and a short label under it
 * (distance; for the selected one, "approximate" and the driving time). The selected pin is larger with a red ring.
 * (x, y) is the disc's centre, already projected by the map.
 */
export const SosMapPin: React.FC<{
  x: number;
  y: number;
  breakdownId: string;
  label: string;
  selected: boolean;
  labelUp?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}> = ({ x, y, breakdownId, label, selected, labelUp, accessibilityLabel, onPress }) => (
  <View style={[styles.wrap, { left: x - W / 2, top: y - (selected ? 26 : 22) - (labelUp ? 30 : 0) }]} pointerEvents="box-none">
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ selected }} onPress={onPress} style={[styles.touch, labelUp && styles.up]}>
      <View style={[styles.disc, selected && styles.discSelected]}>
        <BreakdownArt id={breakdownId} size={30} />
      </View>
      <View style={[styles.pill, selected && styles.pillSelected]}>
        <Text style={[styles.text, selected && styles.textSelected]} numberOfLines={1}>{label}</Text>
      </View>
    </Pressable>
  </View>
);

const styles = themedStyles(
  () =>
    StyleSheet.create({
      wrap: { position: 'absolute', width: W, alignItems: 'center' },
      touch: { minWidth: 44, minHeight: 44, alignItems: 'center', gap: 4 },
      up: { flexDirection: 'column-reverse' },
      disc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, borderWidth: 2, borderColor: Colors.textMain, ...softShadow() },
      discSelected: { width: 52, height: 52, borderRadius: 26, borderWidth: 4, borderColor: SOS_RED },
      pill: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: Colors.bgCard, ...softShadow() },
      pillSelected: { backgroundColor: SOS_RED },
      text: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      textSelected: { color: '#ffffff' },
    }),
  { exactType: true }
);
