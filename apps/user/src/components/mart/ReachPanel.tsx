import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, GoogleMap, shopsNear, themedStyles, type LatLng } from '@ongarage/shared';
import { outline } from '../../utils/material';
import { martInk, martSwap } from '../../utils/martInk';

// The search range of a part request on a map (opened from a request card's range row).

const REACH_STEP = 5;
/** The range goes up in 5 km steps to 50 km, then in 25 km steps to 200 km, then the whole country. */
const REACH_MAX = 200;
/** Zoom that keeps a circle of this radius about 40% of the map's height. */
const reachZoom = (km: number | 'all', height: number) => (km === 'all' ? 6 : Math.max(6, Math.min(13, Math.floor(Math.log2((155 * height * 0.4) / km)))));
const MARK: Record<'good' | 'bad' | 'look' | 'wait', string> = { good: '#188038', bad: '#d93025', look: '#f9ab00', wait: '#9aa0a6' };

/** The map with the circle and the shops (no controls). */
const ReachCanvas: React.FC<{ coords: LatLng; status: Record<string, 'good' | 'bad' | 'look' | 'wait'>; km: number | 'all'; height: number }> = ({ coords, status, km, height }) => {
  const shops = useMemo(() => shopsNear(coords), [coords]);
  const reach = km === 'all' ? Infinity : km;
  const zoom = reachZoom(km, height);
  const radiusPx = km === 'all' ? 0 : (km * 1000) / ((156543.03392 * Math.cos((coords.latitude * Math.PI) / 180)) / 2 ** zoom);
  return (
    <GoogleMap
      center={coords}
      zoom={zoom}
      style={{ height, borderRadius: 10 }}
      renderOverlay={(project) => {
          const me = project(coords);
          return (
            <>
              {!!me && km !== 'all' && <View pointerEvents="none" style={[styles.reachCircle, { left: me.x - radiusPx, top: me.y - radiusPx, width: radiusPx * 2, height: radiusPx * 2, borderRadius: radiusPx }]} />}
              {!!me && <View pointerEvents="none" style={[styles.reachMe, { left: me.x - 7, top: me.y - 7 }]} />}
              {shops.map((x) => {
                const p = project(x.coords);
                if (!p) return null;
                const known = status[x.id];
                const color = known ? MARK[known] : x.distanceKm <= reach ? martInk() : '#bdc1c6';
                return <View key={x.id} pointerEvents="none" style={[styles.reachShop, { left: p.x - 6, top: p.y - 6, backgroundColor: color }]} />;
              })}
            </>
          );
        }}
    />
  );
};

/**
 * The search range on a map, under the shops the request reached: a circle around the owner that the owner sizes to what they need (− / + 5 km, or the whole country), the shops
 * in it (green has the part, red has none, amber is looking, grey has not answered, blue are new ones the wider range would ask), and one button that searches that far for the
 * parts nobody has. Past 50 km the message goes to every shop in Sri Lanka.
 */
export const ReachPanel: React.FC<{ coords: LatLng; status: Record<string, 'good' | 'bad' | 'look' | 'wait'>; current: number | 'all'; searchCount: number; onApply: (km: number | 'all') => void }> = ({ coords, status, current, searchCount, onApply }) => {
  const [km, setKm] = useState<number | 'all'>(current);
  useEffect(() => setKm(current), [current]);
  const shops = useMemo(() => shopsNear(coords), [coords]);
  const reach = km === 'all' ? Infinity : km;
  const inRange = shops.filter((x) => x.distanceKm <= reach);
  const fresh = inRange.filter((x) => !(x.id in status));
  const wider = km === 'all' ? current !== 'all' : current === 'all' ? false : km > current;
  const less = () => setKm((k) => (k === 'all' ? REACH_MAX : k > 50 ? Math.max(50, k - 25) : Math.max(REACH_STEP, k - REACH_STEP)));
  const more = () => setKm((k) => (k === 'all' ? 'all' : k >= REACH_MAX ? 'all' : k >= 50 ? k + 25 : k + REACH_STEP));
  const label = km === 'all' ? 'මුළු ලංකාව' : `${km} km`;
  const can = searchCount > 0 && wider;
  return (
    <View style={styles.reach} accessibilityLabel="Search range map">
      <Text style={styles.answeredHead}>🗺️ සෙවුම් පරාසය</Text>
      <ReachCanvas coords={coords} status={status} km={km} height={240} />
      <View style={styles.reachRow}>
        <Pressable style={styles.reachStep} onPress={less} accessibilityLabel="Smaller range"><Text style={styles.reachStepText}>−</Text></Pressable>
        <Text style={styles.reachKm}>{label}</Text>
        <Pressable style={styles.reachStep} onPress={more} accessibilityLabel="Bigger range"><Text style={styles.reachStepText}>+</Text></Pressable>
      </View>
      <Text style={styles.small}>
        මෙම පරාසයේ වෙළඳසැල් {inRange.length}ක් · ඉල්ලීම නොලැබුණු අලුත් {fresh.length}ක්{km === 'all' ? ' · 200 km ට වඩා වැඩි නිසා මුළු ලංකාවේම වෙළඳසැල් වලට පණිවිඩය යයි' : ''}
      </Text>
      <Text style={styles.small}>● කොළ: ඇත · ● රතු: නැත · ● කහ: සොයමින් · ● අළු: පිළිතුරු බලා සිටී · ● නිල්: අලුතින් අසන</Text>
      <Pressable style={[styles.reachChip, !can && { opacity: 0.45 }]} disabled={!can} onPress={() => onApply(km)} accessibilityLabel="Search this range">
        <Text style={styles.reachText}>{searchCount === 0 ? 'සොයාගන්න අමාරු කොටස් නැත' : wider ? `🔭 ${label} දක්වා සොයන්න\nනැති\u00a0කොටස්\u00a0${searchCount}` : 'පරාසය දැනට ඇති එකට වඩා වැඩි කරන්න'}</Text>
      </Pressable>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    answeredHead: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    reach: { gap: 6, paddingVertical: 7, paddingHorizontal: 6, borderRadius: 16, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.1)' : martSwap('#eaf1fc'), borderWidth: 1, borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.25)' : martSwap('#bcd3f4') },
    reachChip: { alignSelf: 'stretch', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, minHeight: 44, justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : martSwap('#bcd3f4'), backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : martSwap('#eaf1fc') },
    reachCircle: { position: 'absolute', borderWidth: 2, borderColor: martInk(), backgroundColor: martSwap('rgba(26, 115, 232, 0.14)') },
    reachKm: { minWidth: 110, textAlign: 'center', fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
    reachMe: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: martInk(), borderWidth: 2, borderColor: '#ffffff' },
    reachRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
    reachShop: { position: 'absolute', width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: '#ffffff' },
    reachStep: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
    reachStepText: { fontSize: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain, lineHeight: 24 },
    reachText: { textAlign: 'center', lineHeight: 20, fontSize: 13, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : martInk() },
    small: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 17 },
  })
);
