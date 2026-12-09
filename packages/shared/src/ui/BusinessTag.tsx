import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BUSINESS_TAG, type BusinessKind } from '../marketplace/businessKind';
import { Colors, themedStyles } from '../theme/colors';
import { FONTS } from '../theme/fonts';

const Wrench: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />
  </Svg>
);

const Box: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 8l-9-5-9 5v8l9 5 9-5z" />
    <Path d="M3.3 7.5L12 12l8.7-4.5M12 12v9" />
  </Svg>
);

/**
 * What kind of business this is, the same small tag on every card and profile: "Parts shop" (a box), "Garage" (a wrench) or "Garage · Parts" (both).
 * Text and icon together, never colour alone, so it reads without telling blues apart.
 */
export const BusinessTag: React.FC<{ kind: BusinessKind; size?: 'sm' | 'md' }> = ({ kind, size = 'sm' }) => {
  const tag = BUSINESS_TAG[kind];
  const icon = size === 'md' ? 15 : 13;
  const tone = kind === 'parts-shop' ? Colors.successText : kind === 'garage' ? Colors.primary : Colors.primary;
  return (
    <View style={[styles.tag, size === 'md' && styles.tagMd]} accessibilityLabel={`Business type: ${tag.label}`}>
      {kind !== 'parts-shop' && <Wrench size={icon} color={tone} />}
      {kind !== 'garage' && <Box size={icon} color={kind === 'garage-parts' ? Colors.successText : tone} />}
      <Text style={[styles.text, size === 'md' && styles.textMd, { color: tone }]} numberOfLines={1}>{tag.label}</Text>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, paddingHorizontal: 7, height: 22, borderRadius: 11, backgroundColor: Colors.subtleFill },
    tagMd: { height: 26, borderRadius: 13, paddingHorizontal: 10, gap: 5 },
    text: { fontSize: 11.5, lineHeight: 16, fontFamily: FONTS.bodySemiBold },
    textMd: { fontSize: 13, lineHeight: 19 },
  })
);
