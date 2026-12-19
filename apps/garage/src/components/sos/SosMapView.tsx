import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  breakdownInfo,
  Colors,
  FONTS,
  GoogleMap,
  navy,
  offsetCoordinate,
  softCard,
  softFill,
  softShadow,
  themedStyles,
  type LatLng,
  type Project,
} from '@ongarage/shared';
import { BreakdownArt } from '../BreakdownArt';
import type { SOSRequest } from '../../types';
import { SosMapPin } from './SosMapPin';

export type SosView = 'list' | 'map';

/** The optional view switch above the request list: list (the default) or map. */
export const SosViewToggle: React.FC<{ value: SosView; onChange: (v: SosView) => void }> = ({ value, onChange }) => (
  <View style={styles.toggle} accessibilityRole="tablist">
    {(['list', 'map'] as SosView[]).map((v) => {
      const on = value === v;
      return (
        <Pressable
          key={v}
          accessibilityRole="tab"
          accessibilityLabel={v === 'list' ? 'Show requests as a list' : 'Show requests on a map'}
          accessibilityState={{ selected: on }}
          onPress={() => onChange(v)}
          style={[styles.seg, on && styles.segOn]}
        >
          <Text style={[styles.segText, on && styles.segTextOn]}>{v === 'list' ? 'ලැයිස්තුව' : 'සිතියම'}</Text>
        </Pressable>
      );
    })}
  </View>
);

/** The bottom tab bar overlays the screen; the strip sits 16 px above it. */
const NAV_H = 72;

/** A stable number in [0, 1) from a text and a salt (FNV-1a), so a request always lands on the same spot. */
const hashUnit = (text: string, salt: number) => {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
};

/**
 * Where a request is drawn on the map before accept: a fixed spot up to about
 * 300 m from the true location, so the exact address is not shown. Same spot every time.
 */
export const approxLocation = (r: SOSRequest): LatLng =>
  offsetCoordinate(r.location.coords, 0.3 * Math.sqrt(hashUnit(r.id, 1)), 360 * hashUnit(r.id, 2));

/** Time since arrival in the short Sinhala form for the bottom strip ('තත්පර 48', 'මිනි. 3'). */
const shortSince = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return s < 60 ? `තත්පර ${s}` : `මිනි. ${Math.floor(s / 60)}`;
};

/** Zoom at which the request range covers about 40% of the shorter side of the map. */
const zoomFor = (minDim: number, coverageKm: number, lat: number) => {
  const target = (0.4 * minDim * 156543.03 * Math.cos((lat * Math.PI) / 180)) / (coverageKm * 1000);
  return Math.max(10, Math.min(16, Math.floor(Math.log2(target))));
};

/** The zoom that fits every point inside the map (about 80% of its width), so no pin sits at the edge. */
const fitZoom = (points: LatLng[], width: number) => {
  const lngs = points.map((p) => p.longitude);
  const span = Math.max(0.004, Math.max(...lngs) - Math.min(...lngs));
  const z = Math.floor(Math.log2((0.8 * width * 360) / (256 * span)));
  return Math.max(10, Math.min(16, z));
};

const noop = () => undefined;

/**
 * The full-screen map of SOS requests (the optional map view). Pins sit at
 * approximate spots, the newest is red, the garage is a navy dot inside a dashed
 * range circle, and a bottom strip lists the requests in list order. Tapping a pin
 * or a strip item selects it and opens its detail through `onSelect`.
 * `requests` is already filtered (range and vehicle) and in list order.
 */
export const SosMapView: React.FC<{
  requests: SOSRequest[];
  now: number;
  center: LatLng;
  coverageKm: number;
  selectedId: string | null;
  vehicleHidden: boolean;
  onSelect: (r: SOSRequest) => void;
  onClearVehicles: () => void;
}> = ({ requests, now, center, coverageKm, selectedId, vehicleHidden, onSelect, onClearVehicles }) => {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const minDim = Math.min(box.width, box.height);
  // Frame every request and the garage together; a selected request is centred when it is tapped.
  const spots = requests.map(approxLocation);
  const everything = [center, ...spots];
  const midLat = (Math.max(...everything.map((p) => p.latitude)) + Math.min(...everything.map((p) => p.latitude))) / 2;
  const midLng = (Math.max(...everything.map((p) => p.longitude)) + Math.min(...everything.map((p) => p.longitude))) / 2;
  // Zoom to the garage's range (the circle fills about 40% of the map), but never so close that a request falls off the edge.
  const zoom = box.width > 0 && minDim > 0 ? Math.min(zoomFor(minDim, coverageKm, center.latitude), fitZoom(everything, box.width)) : 13;

  // The newest request is the only red pin, and it is drawn on top of the others.
  let newest: SOSRequest | null = null;
  for (const r of requests) if (!newest || r.requestedAt > newest.requestedAt) newest = r;

  const selected = requests.find((r) => r.id === selectedId) ?? null;
  // Centre on the selected request's approximate spot, or on the garage.
  const focus = selected ? approxLocation(selected) : { latitude: midLat, longitude: midLng };

  const overlay = (project: Project) => {
    const garage = project(center);
    const edge = project(offsetCoordinate(center, coverageKm, 90));
    const radius = garage && edge ? Math.hypot(edge.x - garage.x, edge.y - garage.y) : 0;
    // Draw order: the others, then the newest, then the selected one, so the important pins are never hidden.
    const rest = requests.filter((r) => r.id !== selectedId && r.id !== newest?.id);
    const ordered = [...rest, ...(newest && newest.id !== selectedId ? [newest] : []), ...(selected ? [selected] : [])];
    return (
      <View style={styles.overlay} pointerEvents="box-none">
        {garage && radius > 0 && (
          <View
            pointerEvents="none"
            style={[styles.range, { left: garage.x - radius, top: garage.y - radius, width: radius * 2, height: radius * 2, borderRadius: radius }]}
          >
            <View style={[StyleSheet.absoluteFill, styles.rangeFill]} />
          </View>
        )}
        {garage && <View accessibilityLabel="Your garage" style={[styles.dot, { left: garage.x - 6, top: garage.y - 6 }]} pointerEvents="none" />}
        {ordered.map((r) => {
          const p = project(approxLocation(r));
          if (!p) return null;
          return (
            <SosMapPin
              key={r.id}
              x={p.x}
              y={p.y}
              breakdownId={r.breakdownId}
              newest={newest !== null && r.id === newest.id}
              selected={r.id === selectedId}
              accessibilityLabel={`Open SOS request on map from ${r.customer.name}`}
              onPress={() => onSelect(r)}
            />
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.box} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      <GoogleMap
        style={styles.map}
        center={focus}
        zoom={zoom}
        fallbackColor={Colors.bgCard}
        onRegionChange={noop}
        renderOverlay={overlay}
      />

      {requests.length === 0 && (
        <View style={styles.emptyWrap} pointerEvents="box-none">
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>ඔබේ ප්‍රදේශයේ ඉල්ලීම් නැත</Text>
            <Text style={styles.emptySub}>පරාසය {coverageKm} km</Text>
            {vehicleHidden && (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear vehicle filter on map" onPress={onClearVehicles} style={styles.clear}>
                <Text style={styles.clearText}>වාහන පෙරහන ඉවත් කරන්න</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {requests.length > 0 && (
        <View style={styles.strip}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stripScroll} contentContainerStyle={styles.stripRow}>
            {requests.map((r) => {
              const on = r.id === selectedId;
              const label = breakdownInfo(r.breakdownId).label;
              return (
                <Pressable
                  key={r.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Select SOS request ${label}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => onSelect(r)}
                  style={styles.item}
                >
                  <View style={[styles.disc, on && styles.discOn]}>
                    <BreakdownArt id={r.breakdownId} size={30} />
                  </View>
                  <Text style={styles.itemTime}>{shortSince(now - r.requestedAt)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    toggle: { flexDirection: 'row', alignSelf: 'flex-start', padding: 3, borderRadius: 26, backgroundColor: softFill(), gap: 2, flexShrink: 0 },
    seg: { minHeight: 44, minWidth: 72, paddingHorizontal: 10, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    segOn: { backgroundColor: navy() },
    segText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    segTextOn: { color: '#ffffff' },

    box: { flex: 1, overflow: 'hidden', backgroundColor: Colors.bgCard },
    map: { flex: 1 },
    overlay: { ...StyleSheet.absoluteFillObject },
    range: { position: 'absolute', borderWidth: 2, borderStyle: 'dashed', borderColor: navy(), overflow: 'hidden' },
    rangeFill: { backgroundColor: navy(), opacity: 0.08 },
    dot: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: navy(), borderWidth: 2, borderColor: '#ffffff' },

    emptyWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 24 },
    emptyCard: { ...softCard(), borderRadius: 22, padding: 16, gap: 8, alignItems: 'center', maxWidth: 300 },
    emptyTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain, textAlign: 'center' },
    emptySub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    clear: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', alignItems: 'center', backgroundColor: softFill() },
    clearText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },

    strip: { position: 'absolute', left: 0, right: 0, bottom: NAV_H + 16 },
    stripScroll: { flexGrow: 0 },
    stripRow: { paddingHorizontal: 16, gap: 8 },
    item: { minWidth: 64, alignItems: 'center', gap: 4 },
    disc: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.bgCard,
      borderWidth: 2,
      borderColor: 'transparent',
      ...softShadow(),
    },
    discOn: { borderColor: navy(), borderWidth: 3 },
    itemTime: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, backgroundColor: Colors.bgCard, paddingHorizontal: 8, borderRadius: 8, overflow: 'hidden' },
  })
);
