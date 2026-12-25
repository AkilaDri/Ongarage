import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  breakdownInfo,
  Colors,
  FONTS,
  GarageLineIcon,
  GoogleMap,
  mapPointToLatLng,
  navy,
  projectToMap,
  softCard,
  softFill,
  softShadow,
  themedStyles,
  type LatLng,
  type Project,
} from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { BreakdownArt } from '../BreakdownArt';
import type { SOSRequest } from '../../types';
import { money } from '../../utils/format';
import { useRoute } from '../../utils/roadRoute';
import { sosWaiting } from '../../utils/sosClock';
import { SosViewButton } from './SosHeader';
import { SosMapPin } from './SosMapPin';
import { SOS_RED } from './SosRequestCard';
import { approxLocation } from './sosSpot';

export type SosView = 'list' | 'map';

const MIN_ZOOM = 10;
const MAX_ZOOM = 17;
const BOTTOM = 16;

/** The centre and zoom that show the garage and every spot in the part of the map above the cards. */
const frame = (garage: LatLng, spots: LatLng[], width: number, height: number, cover: number) => {
  const all = [garage, ...spots];
  const lats = all.map((p) => p.latitude);
  const lngs = all.map((p) => p.longitude);
  const mid = { latitude: (Math.min(...lats) + Math.max(...lats)) / 2, longitude: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
  let zoom = 14;
  while (zoom > MIN_ZOOM) {
    const at = all.map((p) => projectToMap(p, mid, zoom, width, height));
    const xs = at.map((p) => p.x);
    const ys = at.map((p) => p.y);
    // Room is kept at the sides for the buttons and labels.
    if (Math.max(...xs) - Math.min(...xs) <= width * 0.65 && Math.max(...ys) - Math.min(...ys) <= (height - cover) * 0.65) break;
    zoom -= 1;
  }
  return { center: mapPointToLatLng(width / 2, height / 2 + cover / 2, mid, zoom, width, height), zoom };
};

/**
 * The map of SOS requests (the optional map view). The garage has a labelled marker; each request a pin with its
 * distance, at an approximate spot. The selected request (the nearest, to begin with) shows its road route and a card;
 * swiping the cards or tapping a pin selects another. The card's button opens the request (`onOpen`).
 * `requests` is already filtered (range and vehicle) and in list order.
 */
export const SosMapView: React.FC<{
  requests: SOSRequest[];
  now: number;
  center: LatLng;
  coverageKm: number;
  vehicleHidden: boolean;
  full: boolean;
  onFull: (full: boolean) => void;
  onOpen: (r: SOSRequest) => void;
  onClearVehicles: () => void;
  onList: () => void;
  /** A short-lived bar (undo) shown above the list button. */
  footer?: React.ReactNode;
}> = ({ requests, now, center, coverageKm, vehicleHidden, full, onFull, onOpen, onClearVehicles, onList, footer }) => {
  const { team, crew, hasTeam } = useGarage();
  const insets = useSafeAreaInsets();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [cardH, setCardH] = useState(176);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = requests.find((r) => r.id === selectedId) ?? requests[0] ?? null;
  const index = selected ? requests.indexOf(selected) : 0;
  // Once a request is shown it stays chosen: a new, nearer one does not move the map away from it.
  useEffect(() => {
    if (selected && selected.id !== selectedId) setSelectedId(selected.id);
  }, [selected?.id, selectedId]);
  const spot = selected ? approxLocation(selected) : null;
  const route = useRoute(center, spot, selected?.distanceKm ?? 1);
  const cover = selected ? cardH + BOTTOM : 0;

  const [view, setView] = useState({ center, zoom: 13 });
  const fit = () => {
    if (box.width > 0) setView(frame(center, requests.map(approxLocation), box.width, box.height, cover));
  };
  // All requests are framed together when the map opens or changes size, not on every tick, so a moved map stays where it was put.
  useEffect(fit, [requests.length > 0, box.width, box.height, cover, center.latitude, center.longitude]);
  // Choosing another request leaves the map still, so the next pin stays under the finger. It is framed again only if the chosen pin is out of sight.
  useEffect(() => {
    if (!spot || box.width === 0) return;
    const p = projectToMap(spot, view.center, view.zoom, box.width, box.height);
    if (p.x < 24 || p.x > box.width - 24 || p.y < 24 || p.y > box.height - cover - 24) fit();
  }, [selected?.id]);

  const step = box.width - 40 + 8;
  const cards = useRef<ScrollView>(null);
  useEffect(() => {
    if (box.width > 0) cards.current?.scrollTo({ x: index * step, animated: false });
  }, [selected?.id, index, box.width]);

  const free = team.filter((m) => !crew.onJobIds.includes(m.id)).length;
  const zoomBy = (d: number) => setView((v) => ({ ...v, zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, v.zoom + d)) }));

  const overlay = (project: Project, shown: { center: LatLng; zoom: number }) => {
    const at = (p: LatLng) => projectToMap(p, shown.center, shown.zoom, box.width, box.height);
    const line = spot ? (route.points ?? [center, spot]).map((p) => `${at(p).x},${at(p).y}`).join(' ') : '';
    const garage = project(center);
    // The selected pin is drawn last, on top of the others.
    const ordered = [...requests.filter((r) => r.id !== selected?.id), ...(selected ? [selected] : [])];
    return (
      <View style={styles.overlay} pointerEvents="box-none">
        {!!line && box.width > 0 && (
          <View style={styles.overlay} pointerEvents="none">
            <Svg width={box.width} height={box.height}>
              {route.points && <Polyline points={line} fill="none" stroke="#ffffff" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />}
              <Polyline points={line} fill="none" stroke="#1c69d4" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={route.points ? undefined : '8 8'} />
            </Svg>
          </View>
        )}
        {garage && (
          <View style={[styles.garage, { left: garage.x - 80, top: garage.y - 22 }]} pointerEvents="none" accessibilityLabel="Your garage">
            <View style={styles.garageDisc}>
              <GarageLineIcon active={false} size={24} color="#ffffff" />
            </View>
            <View style={styles.garagePill}>
              <Text style={styles.garageText}>ඔබේ ගරාජය</Text>
            </View>
          </View>
        )}
        {ordered.map((r) => {
          const p = project(approxLocation(r));
          if (!p) return null;
          const on = r.id === selected?.id;
          // The label goes above the pin when the garage's marker is just under it.
          const labelUp = !!garage && Math.abs(garage.x - p.x) < 100 && garage.y > p.y - 8 && garage.y - p.y < 88;
          return (
            <SosMapPin
              key={r.id}
              x={p.x}
              y={p.y}
              breakdownId={r.breakdownId}
              label={on ? `ආසන්න · මිනි. ~${route.min}` : `${r.distanceKm} km`}
              selected={on}
              labelUp={labelUp}
              accessibilityLabel={`Show SOS request on map from ${r.customer.name}`}
              onPress={() => setSelectedId(r.id)}
            />
          );
        })}
      </View>
    );
  };

  const control = (label: string, text: string, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.control, pressed && styles.pressed]}>
      <Text style={styles.controlText}>{text}</Text>
    </Pressable>
  );
  const top = 12 + (full ? insets.top : 0);
  const above = cover + 12;

  return (
    <View style={styles.box} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      <GoogleMap style={styles.map} center={view.center} zoom={view.zoom} fallbackColor={Colors.bgCard} onRegionChange={(c, zoom) => setView({ center: c, zoom })} renderOverlay={overlay} />

      {/* The page header says the range; in full screen there is no header. */}
      {full && (
        <View style={[styles.range, { top }]} pointerEvents="none">
          <Text style={styles.rangeText}>{coverageKm} km ඇතුළත</Text>
        </View>
      )}
      <View style={[styles.stack, { top }]}>{control(full ? 'Close full screen map' : 'Open full screen map', full ? '✕' : '⤢', () => onFull(!full))}</View>
      <View style={[styles.stack, { bottom: above }]}>
        {control('Zoom in', '+', () => zoomBy(1))}
        {control('Zoom out', '−', () => zoomBy(-1))}
        {control('Show my garage and all requests', '◎', fit)}
      </View>
      {!full && (
        <View style={[styles.listButton, { bottom: above }]}>
          <SosViewButton to="list" onPress={onList} />
        </View>
      )}
      {!full && !!footer && <View style={[styles.footer, { bottom: above + 56 }]}>{footer}</View>}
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

      {requests.length > 0 && box.width > 0 && (
        <ScrollView
          ref={cards}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={step}
          decelerationRate="fast"
          style={styles.cards}
          contentContainerStyle={styles.cardsRow}
          scrollEventThrottle={64}
          onScroll={(e) => {
            const next = requests[Math.round(e.nativeEvent.contentOffset.x / step)];
            if (next && next.id !== selected?.id) setSelectedId(next.id);
          }}
        >
          {requests.map((r) => {
            const on = r.id === selected?.id;
            const info = breakdownInfo(r.breakdownId);
            const wait = sosWaiting(r.requestedAt, now);
            return (
              <View key={r.id} style={[styles.card, { width: box.width - 40 }]} onLayout={on ? (e) => setCardH(Math.round(e.nativeEvent.layout.height)) : undefined}>
                <View style={styles.row}>
                  <BreakdownArt id={r.breakdownId} size={40} />
                  <View style={styles.flex1}>
                    <View style={styles.row}>
                      <Text style={[styles.name, styles.flex1]} numberOfLines={1}>{info.label}</Text>
                      <View style={[styles.wait, wait.long && styles.waitLong]}>
                        <Text style={[styles.waitText, wait.long && styles.waitTextLong]}>{wait.text}</Text>
                      </View>
                    </View>
                    <Text style={styles.sub} numberOfLines={1}>{[r.vehicle.name, r.vehicle.type].filter(Boolean).join(' · ')}</Text>
                  </View>
                </View>
                <View style={[styles.row, styles.facts]}>
                  <Text style={styles.way}>{on ? `මිනි. ~${route.min} · ${r.distanceKm} km` : `${r.distanceKm} km`}</Text>
                  <Text style={styles.fee}>{r.calloutFee == null ? 'රු. —' : money(r.calloutFee)}</Text>
                </View>
                {hasTeam && <Text style={[styles.team, styles.gapTop]}>{`නිදහස් කාර්මිකයන් ${free}`}</Text>}
                <Pressable accessibilityRole="button" accessibilityLabel="Open this SOS request" onPress={() => onOpen(r)} style={({ pressed }) => [styles.open, pressed && styles.pressed]}>
                  <Text style={styles.openText}>බලා පිළිගන්න</Text>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex1: { flex: 1 },
      pressed: { opacity: 0.85 },
      box: { flex: 1, overflow: 'hidden', backgroundColor: Colors.bgCard },
      map: { flex: 1 },
      overlay: { ...StyleSheet.absoluteFill },

      garage: { position: 'absolute', width: 160, alignItems: 'center', gap: 4 },
      garageDisc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: navy(), borderWidth: 3, borderColor: '#ffffff' },
      garagePill: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: navy() },
      garageText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#ffffff' },

      range: { position: 'absolute', left: 12, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: Colors.bgCard, ...softShadow() },
      rangeText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      stack: { position: 'absolute', right: 12, gap: 8 },
      listButton: { position: 'absolute', left: 12 },
      footer: { position: 'absolute', left: 16, right: 72 },
      control: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, ...softShadow() },
      controlText: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.textMain },

      emptyWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 24 },
      emptyCard: { ...softCard(), borderRadius: 22, padding: 16, gap: 8, alignItems: 'center', maxWidth: 300 },
      emptyTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain, textAlign: 'center' },
      emptySub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
      clear: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', alignItems: 'center', backgroundColor: softFill() },
      clearText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },

      cards: { position: 'absolute', left: 0, right: 0, bottom: BOTTOM, flexGrow: 0 },
      cardsRow: { paddingHorizontal: 12, gap: 8, alignItems: 'flex-end', paddingRight: 28 },
      // No gap on the card itself: the shared card rule would widen it to 24.
      card: { ...softCard(), borderRadius: 22, padding: 16 },
      row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
      facts: { justifyContent: 'space-between', marginTop: 8 },
      gapTop: { marginTop: 4 },
      name: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      wait: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#fef3c7' },
      waitText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#92400e' },
      waitLong: { backgroundColor: '#fce8e6' },
      waitTextLong: { color: '#b91c1c' },
      way: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      fee: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.success },
      team: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      open: { minHeight: 48, borderRadius: 24, marginTop: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: SOS_RED },
      openText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    }),
  { exactType: true }
);
