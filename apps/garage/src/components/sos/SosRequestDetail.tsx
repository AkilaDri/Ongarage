import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { breakdownInfo, Colors, FONTS, GoogleMap, navy, projectToMap, softCard, softFill, themedStyles, zoomToFit } from '@ongarage/shared';
import { money } from '../../utils/format';
import { useGarage } from '../../context/GarageContext';
import { timeOf } from '../../utils/homeWhen';
import { BreakdownArt } from '../BreakdownArt';
import { Sheet } from '../Sheet';
import type { SOSRequest } from '../../types';
import { SOS_RED } from './SosRequestCard';
import { sosWaiting } from '../../utils/sosClock';
import { useRoute } from '../../utils/roadRoute';
import { approxLocation } from './sosSpot';

/**
 * One SOS request in full, opened from a card. Top to bottom, in the order the garage decides: what is wrong (with the
 * customer's words), where and how long to get there, what the visit pays, who can go. The call-out fee is read-only
 * (OnGarage sets it); the customer's name and phone come after accepting.
 * Accept is asked once: a solo owner goes straight to the trip, a team owner to choosing the technician.
 */
export const SosRequestDetail: React.FC<{
  visible: boolean;
  request: SOSRequest | null;
  now: number;
  blocked: boolean;
  blockedReason?: string | null;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
  onClose: () => void;
}> = ({ visible, request: r, now, blocked, blockedReason, onAccept, onDecline, onClose }) => {
  const { hasTeam } = useGarage();
  const footer = r ? (
    <View style={styles.footer}>
      {blocked && <Text style={styles.hint}>{blockedReason || 'සියලු කාර්මිකයන් SOS රැකියාවල — එකක් අවසන් වූ පසු නව ඉල්ලීමක් භාර ගත හැක.'}</Text>}
      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Decline SOS request"
          onPress={() => onDecline(r.id)}
          style={styles.secondary}
        >
          <Text style={styles.secondaryText}>ප්‍රතික්ෂේප</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Accept this SOS request"
          accessibilityState={{ disabled: blocked }}
          disabled={blocked}
          onPress={() => onAccept(r.id)}
          style={({ pressed }) => [styles.primary, blocked && styles.off, pressed && !blocked && styles.pressed]}
        >
          <Text style={styles.primaryText}>{hasTeam ? 'පිළිගෙන යවන්න' : 'පිළිගෙන යන්න'}</Text>
        </Pressable>
      </View>
    </View>
  ) : undefined;

  return (
    <Sheet visible={visible} title="SOS ඉල්ලීම" onClose={onClose} footer={footer}>
      {r && <Body r={r} now={now} />}
    </Sheet>
  );
};

/** A booking this close is pointed out before the SOS is accepted. */
const CLASH_MS = 2 * 60 * 60 * 1000;
const MAP_H = 120;

const Body: React.FC<{ r: SOSRequest; now: number }> = ({ r, now }) => {
  const { bookings, profile, team, crew, hasTeam } = useGarage();
  const clash = bookings
    .filter((b) => b.status === 'scheduled' && !b.progress?.receivedAt && b.scheduledAt >= now && b.scheduledAt - now <= CLASH_MS)
    .sort((a, b) => a.scheduledAt - b.scheduledAt)[0];
  const info = breakdownInfo(r.breakdownId);
  const free = team.filter((m) => !crew.onJobIds.includes(m.id));
  const wait = sosWaiting(r.requestedAt, now);
  // The same approximate spot as the SOS map: the exact one is for after accepting.
  const spot = approxLocation(r);
  const route = useRoute(profile.coords, spot, r.distanceKm);
  const [mapW, setMapW] = useState(0);
  const mid = {
    latitude: (profile.coords.latitude + spot.latitude) / 2,
    longitude: (profile.coords.longitude + spot.longitude) / 2,
  };
  return (
    <View style={styles.body}>
      <View style={styles.head}>
        <BreakdownArt id={r.breakdownId} size={48} />
        <View style={styles.flex1}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, styles.flex1]} numberOfLines={2}>{info.label}</Text>
            <View style={[styles.wait, wait.long && styles.waitLong]}>
              <Text style={[styles.waitText, wait.long && styles.waitTextLong]}>{wait.text}</Text>
            </View>
          </View>
          <Text style={styles.vehicle} numberOfLines={2}>{[r.vehicle.name, r.vehicle.type, r.vehicle.plate].filter(Boolean).join(' · ')}</Text>
        </View>
      </View>

      {!!r.note && (
        <View style={styles.noteBox}>
          <Text style={styles.note}>“{r.note}”</Text>
        </View>
      )}

      {!!clash && (
        <View style={styles.warn}>
          <Text style={styles.warnTitle}>{timeOf(clash.scheduledAt)} ට Booking එකක් තියෙනවා</Text>
          <Text style={styles.warnText}>{`${clash.customer.name} · ${clash.title} · තව මිනි. ${Math.round((clash.scheduledAt - now) / 60000)}`}</Text>
        </View>
      )}

      <View style={styles.mapCard}>
        <View style={styles.mapClip} onLayout={(e) => setMapW(e.nativeEvent.layout.width)}>
          <GoogleMap
            style={styles.map}
            center={mid}
            zoom={zoomToFit(r.distanceKm, mid.latitude, MAP_H)}
            fallbackColor={SOS_RED}
            renderOverlay={(project, shown) => {
              const g = project(profile.coords);
              const c = project(spot);
              const line = (route.points ?? [profile.coords, spot])
                .map((p) => projectToMap(p, shown.center, shown.zoom, mapW, MAP_H))
                .map((p) => `${p.x},${p.y}`)
                .join(' ');
              return (
                <>
                  {mapW > 0 && (
                    <View style={StyleSheet.absoluteFill} pointerEvents="none">
                      <Svg width={mapW} height={MAP_H}>
                        <Polyline points={line} fill="none" stroke="#1c69d4" strokeWidth={4} strokeLinejoin="round" strokeDasharray={route.points ? undefined : '8 8'} />
                      </Svg>
                    </View>
                  )}
                  {g && <View style={[styles.pin, styles.pinGarage, { left: g.x - 8, top: g.y - 8 }]} pointerEvents="none" />}
                  {c && <View style={[styles.pin, styles.pinCustomer, { left: c.x - 8, top: c.y - 8 }]} pointerEvents="none" />}
                </>
              );
            }}
          />
        </View>
        <View style={styles.place}>
          <View style={styles.flex1}>
            <Text style={styles.placeName} numberOfLines={2}>{r.location.address}</Text>
            <Text style={styles.sub}>{`${r.distanceKm} km · ගරාජයේ සිට · ආසන්න ස්ථානය`}</Text>
          </View>
          <Text style={styles.eta}>{`මිනි. ~${route.min}`}</Text>
        </View>
      </View>

      <View style={styles.money}>
        <Text style={styles.amount}>{r.calloutFee == null ? 'රු. —' : money(r.calloutFee)}</Text>
        <View style={styles.flex1}>
          <Text style={styles.moneyLabel}>පැමිණීමේ ගාස්තුව</Text>
          <Text style={styles.moneySub}>අලුත්වැඩියා ගාස්තුව වෙනම</Text>
        </View>
      </View>

      {hasTeam && free.length > 0 && (
        <View>
          <Text style={styles.teamTitle}>{`නිදහස් කාර්මිකයන් ${free.length}`}</Text>
          <Text style={styles.sub} numberOfLines={2}>{`${free.map((m) => m.name.split(' ')[0]).join(', ')} · ඊළඟ පියවරේදී තෝරන්න`}</Text>
        </View>
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    body: { gap: 12, paddingBottom: 8 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 4 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain },
    vehicle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    wait: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#fef3c7' },
    waitLong: { backgroundColor: '#fce8e6' },
    waitText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#92400e' },
    waitTextLong: { color: '#b91c1c' },
    noteBox: { ...softCard(), borderRadius: 16, padding: 16, borderLeftWidth: 4, borderLeftColor: SOS_RED },
    note: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    warn: { borderRadius: 16, padding: 16, backgroundColor: '#fff3dc' },
    warnTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#8a4b00' },
    warnText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#8a4b00' },
    mapCard: { ...softCard(), borderRadius: 22 },
    mapClip: { height: MAP_H, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
    map: { flex: 1 },
    pin: { position: 'absolute', width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: '#fff' },
    pinGarage: { backgroundColor: navy() },
    pinCustomer: { backgroundColor: SOS_RED },
    place: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
    placeName: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    eta: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    money: { ...softCard(), borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center' },
    amount: { marginRight: 16, fontSize: 24, lineHeight: 32, fontFamily: FONTS.titleBold, color: Colors.success },
    moneyLabel: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    moneySub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    teamTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    footer: { gap: 8 },
    buttons: { flexDirection: 'row', gap: 8 },
    secondary: { flex: 1, minHeight: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', backgroundColor: softFill() },
    secondaryText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    hint: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    primary: { flex: 1.4, minHeight: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', backgroundColor: SOS_RED },
    off: { opacity: 0.4 },
    pressed: { opacity: 0.85 },
    primaryText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#fff' },
  }),
  { exactType: true }
);
