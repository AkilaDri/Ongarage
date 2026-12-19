import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, softCard, themedStyles } from '@ongarage/shared';
import { money } from '../../utils/format';

/**
 * The mock-up's first card: the open / closed title, the range and call-out
 * fee line, and a switch on the right (green when on). The whole card is the
 * target (at least 44px).
 */
export const SosSwitchRow: React.FC<{
  isOpen: boolean;
  coverageKm: number;
  feeShown: number | null;
  onToggle: () => void;
}> = ({ isOpen, coverageKm, feeShown, onToggle }) => (
  <Pressable
    accessibilityRole="switch"
    accessibilityLabel="SOS open switch"
    accessibilityState={{ checked: isOpen }}
    onPress={onToggle}
    style={({ pressed }) => [styles.row, isOpen && styles.rowOn, pressed && styles.pressed]}
  >
    <View style={styles.text}>
      <Text style={styles.title}>{isOpen ? 'SOS ලබා ගනිමින්' : 'SOS නවත්වා ඇත'}</Text>
      <Text style={styles.helper} numberOfLines={1}>
        {`පරාසය ${coverageKm} km · ඇමතුම් ගාස්තුව ${feeShown == null ? 'රු. —' : money(feeShown)}`}
      </Text>
    </View>
    <View style={[styles.track, isOpen && styles.trackOn]}>
      <View style={[styles.thumb, isOpen && styles.thumbOn]} />
    </View>
  </Pressable>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    row: { ...softCard(), flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 16, borderRadius: 22 },
    // The mock-up's mint tint while SOS is open.
    rowOn: { backgroundColor: '#dcf5e3' },
    pressed: { opacity: 0.85 },
    text: { flex: 1, gap: 4 },
    title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    helper: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    track: { width: 52, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center', backgroundColor: Colors.subtleBorder },
    trackOn: { backgroundColor: Colors.success },
    thumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', alignSelf: 'flex-start' },
    thumbOn: { alignSelf: 'flex-end' },
  })
);
