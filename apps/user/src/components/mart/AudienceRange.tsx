import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, SEARCH_RINGS, shopsInRing, shopsNear, themedStyles, type MartAudience, type SearchRing } from '@ongarage/shared';
import { useUserLocation } from '../../context/LocationContext';
import { RangeSlider } from './RangeSlider';

/** The short names of the search ranges (EnquirySheet re-exports it). */
export const RING_SHORT: Record<SearchRing, string> = { nearby: '10 km', wider: '50 km', nationwide: 'මුළු ලංකාව' };

/**
 * How far the nearby shops are asked. It sits below the three audience choices, so they keep their size and place whichever is picked;
 * On Feed only has no range, and says so in the same spot.
 */
export const AudienceRange: React.FC<{ audience: MartAudience; ring: SearchRing; onRing: (r: SearchRing) => void }> = ({ audience, ring, onRing }) => {
  const user = useUserLocation();
  const shops = (r: SearchRing) => shopsInRing(shopsNear(user.coords), r).length;
  return (
    <View style={styles.box}>
      {audience === 'wall' ? (
        <Text style={styles.help}>🌍 On Feed එකට දුර තෝරන්න අවශ්‍ය නැත.</Text>
      ) : (
        <>
          <Text style={styles.head}>වෙළඳසැල් කොච්චර දුරටද?</Text>
          <Text style={styles.help} numberOfLines={2}>📍 {user.address} · වෙළඳසැල් {shops(ring)}ක්</Text>
          <RangeSlider stops={SEARCH_RINGS.map((r) => ({ key: r.ring, label: RING_SHORT[r.ring], count: `${shops(r.ring)}ක්` }))} index={SEARCH_RINGS.findIndex((r) => r.ring === ring)} onChange={(i) => onRing(SEARCH_RINGS[i].ring)} />
        </>
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { gap: 8, paddingTop: 16, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e8eaed' },
    head: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    help: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
  })
);
