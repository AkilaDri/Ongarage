import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FONTS, navy, softShadow, themedStyles } from '@ongarage/shared';

// The SOS page's header and its floating view button. Fixed colours: they sit on navy in both themes.

/**
 * The title with the number waiting, and under it one quiet line: whether SOS is on and how far. While vehicles are
 * filtered, an amber car and "4/6" follow (vehicle types taken, of all). Tapping the block opens the sheet that changes them.
 */
export const SosHeaderTitle: React.FC<{ on: boolean; count: number; coverageKm: number; /** "4/6" while vehicles are filtered, else empty. */ vehicles: string; onPress: () => void }> = ({ on, count, coverageKm, vehicles, onPress }) => (
  <Pressable style={styles.titles} onPress={onPress} accessibilityRole="button" accessibilityLabel="Change SOS distance and vehicles">
    <View style={styles.titleRow}>
      <Text style={styles.title} numberOfLines={1} accessibilityRole="header">SOS ඉල්ලීම්</Text>
      {on && count > 0 && (
        <View style={styles.count}>
          <Text style={styles.countText}>{count}</Text>
        </View>
      )}
    </View>
    <View style={styles.statusRow}>
      <View style={[styles.dot, !on && styles.dotOff]} />
      <Text style={[styles.status, !on && styles.statusWarn]} numberOfLines={1}>
        {on ? `බාර ගැනේ · ${coverageKm} km${vehicles ? ' ·' : ' ›'}` : `නවතා ඇත · ${coverageKm} km ›`}
      </Text>
      {on && !!vehicles && (
        <View style={styles.vehicles} accessibilityLabel={`Vehicle types taken ${vehicles}`}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M5 17H3v-5l2-5h14l2 5v5h-2M3 12h18M9 17h6M5 17a2 2 0 1 0 4 0M15 17a2 2 0 1 0 4 0" />
          </Svg>
          <Text style={[styles.status, styles.statusWarn]}>{`${vehicles} ›`}</Text>
        </View>
      )}
    </View>
  </Pressable>
);

/** Taking SOS or not, alone at the right of the header. */
export const SosHeaderSwitch: React.FC<{ on: boolean; onToggle: () => void }> = ({ on, onToggle }) => (
  <Pressable style={styles.hit} onPress={onToggle} accessibilityRole="switch" accessibilityLabel="Take SOS requests" accessibilityState={{ checked: on }}>
    <View style={[styles.track, on && styles.trackOn]}>
      <View style={styles.thumb} />
    </View>
  </Pressable>
);

/** The floating button to the other view, near the thumb. It names where it goes. */
export const SosViewButton: React.FC<{ to: 'list' | 'map'; onPress: () => void }> = ({ to, onPress }) => (
  <Pressable style={({ pressed }) => [styles.float, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={to === 'list' ? 'Show requests as a list' : 'Show requests on a map'}>
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={to === 'map' ? 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14' : 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'} />
    </Svg>
    <Text style={styles.floatText}>{to === 'map' ? 'සිතියම' : 'ලැයිස්තුව'}</Text>
  </Pressable>
);

const styles = themedStyles(
  () =>
    StyleSheet.create({
      titles: { flex: 1, minHeight: 48, justifyContent: 'center' },
      titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
      title: { flexShrink: 1, fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: '#ffffff' },
      count: { minWidth: 24, height: 24, paddingHorizontal: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#d92d20' },
      countText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
      dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22c55e' },
      dotOff: { backgroundColor: '#fbbf24' },
      status: { flexShrink: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: 'rgba(255,255,255,0.75)' },
      statusWarn: { color: '#fbbf24' },
      vehicles: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -4 },
      hit: { width: 52, minHeight: 48, justifyContent: 'center' },
      track: { width: 52, height: 32, borderRadius: 16, padding: 4, backgroundColor: '#64748b', alignItems: 'flex-start', justifyContent: 'center' },
      trackOn: { backgroundColor: '#16a34a', alignItems: 'flex-end' },
      thumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#ffffff' },
      float: { height: 48, paddingHorizontal: 20, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: navy(), ...softShadow() },
      floatText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      pressed: { opacity: 0.85 },
    }),
  { exactType: true }
);
