import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS, themedStyles } from '@ongarage/shared';

/**
 * Whether a garage is open, on its card's photo: a white pill with a green dot and the word (never the colour alone). A closed garage's photo is dimmed
 * and the pill is dark, so it can be skipped without reading. Put it right after the photo, inside the photo's box.
 */
export const OpenTag: React.FC<{ open: boolean }> = ({ open }) => (
  <>
    {!open && <View style={styles.dim} pointerEvents="none" />}
    <View style={[styles.pill, !open && styles.pillClosed]} pointerEvents="none" accessibilityLabel={open ? 'Open now' : 'Closed'}>
      {open && <View style={styles.dot} />}
      <Text style={[styles.text, !open && styles.textClosed]}>{open ? 'විවෘතයි' : 'වසා ඇත'}</Text>
    </View>
  </>
);

// Fixed colours: it sits on a photo, in either theme.
const styles = themedStyles(() =>
  StyleSheet.create({
    dim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(15, 23, 42, 0.76)' },
    pill: { position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: '#ffffff' },
    pillClosed: { backgroundColor: '#0f172a' },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#16a34a' },
    text: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodySemiBold, color: '#137333' },
    textClosed: { color: '#ffffff' },
  })
);
