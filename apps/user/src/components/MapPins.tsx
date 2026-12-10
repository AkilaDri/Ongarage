import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, themedStyles } from '@ongarage/shared';

/**
 * A map pin the way OnGarage draws its garages: a small label above the spot, a pointer whose tip sits on the place,
 * and a dot in the top corner (green open, red closed). `x` / `y` are the spot's screen position.
 */
export const MapPin: React.FC<{ x: number; y: number; label: string; open: boolean; picked?: boolean; /** `price`: the label is what the shop charges (green); `plain`: a small grey pin for a shop that can only be asked. */ tone?: 'price' | 'plain'; onPress: () => void; accessibilityLabel: string }> = ({ x, y, label, open, picked, tone, onPress, accessibilityLabel }) => (
  <Pressable style={[styles.pin, { left: x, top: y }, tone === 'price' && styles.pinPrice, tone === 'plain' && styles.pinPlain, picked && styles.pinPicked]} onPress={onPress} hitSlop={8} accessibilityLabel={accessibilityLabel} accessibilityState={{ selected: !!picked }}>
    <Text style={[styles.label, tone === 'price' && styles.labelPrice, tone === 'plain' && styles.labelPlain, picked && styles.labelPicked]} numberOfLines={1}>
      {label}
    </Text>
    <View style={[styles.tip, tone === 'price' && styles.tipPrice, tone === 'plain' && styles.tipPlain, picked && styles.tipPicked]} pointerEvents="none" />
    <View style={[styles.dot, open ? styles.dotOpen : styles.dotClosed]} accessibilityLabel={open ? 'Open now' : 'Closed'} />
  </Pressable>
);

/** The search range drawn on the map: a circle around the spot, `radius` pixels out. */
export const RangeRing: React.FC<{ x: number; y: number; radius: number }> = ({ x, y, radius }) => (
  <View style={[styles.ring, { left: x - radius, top: y - radius, width: radius * 2, height: radius * 2, borderRadius: radius }]} pointerEvents="none" />
);

const styles = themedStyles(() =>
  StyleSheet.create({
    pin: {
      position: 'absolute',
      // Anchored by its bottom centre: the pointer's tip sits on the shop's coordinates, the label above it.
      transform: [{ translateX: '-50%' }, { translateY: '-100%' }, { translateY: -7 }],
      maxWidth: 120,
      backgroundColor: Colors.cardGlass,
      borderWidth: 1,
      borderColor: 'rgba(56, 189, 248, 0.6)',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 12,
    },
    pinPrice: { backgroundColor: '#047857', borderColor: '#047857', zIndex: 3, paddingVertical: 4 },
    labelPrice: { fontSize: 12, color: '#ffffff' },
    tipPrice: { borderTopColor: '#047857' },
    pinPlain: { backgroundColor: '#e5e7eb', borderColor: '#9ca3af', paddingHorizontal: 6 },
    labelPlain: { color: '#4b5563' },
    tipPlain: { borderTopColor: '#9ca3af' },
    pinPicked: { backgroundColor: '#1c69d4', borderColor: '#1c69d4', zIndex: 5, elevation: 5 },
    label: { fontSize: 10, fontWeight: '800', color: Colors.textMain },
    labelPicked: { color: '#ffffff' },
    tip: { position: 'absolute', bottom: -7, left: '50%', marginLeft: -6, width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 7, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: 'rgba(56, 189, 248, 0.9)' },
    tipPicked: { borderTopColor: '#1c69d4' },
    dot: { position: 'absolute', top: -4, right: -4, width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: '#ffffff' },
    dotOpen: { backgroundColor: '#16a34a' },
    dotClosed: { backgroundColor: '#dc2626' },
    ring: { position: 'absolute', borderWidth: 2, borderColor: 'rgba(26, 115, 232, 0.85)', backgroundColor: 'rgba(26, 115, 232, 0.07)' },
  })
);
