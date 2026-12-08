import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Sheet } from './Sheet';
import { Colors, FONTS, getThemeMode, themedStyles, VehicleIcon3D } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';
import { useWorkshops } from '../context/WorkshopContext';
import { useBookings } from '../context/BookingsContext';
import { MOCK_GARAGES } from '../constants/mockData';
import { openBookingFor } from '../utils/bookingBridge';
import { nextServiceFor, SERVICE_CATEGORY_ID, serviceBookingFor, serviceKindLabel } from '../utils/serviceDue';
import { formatDate, money } from '../utils/format';
import { elevation1, outline } from '../utils/material';

const DAY = 24 * 60 * 60 * 1000;
const TONE = { overdue: '#dc2626', due: '#dc2626', soon: '#d97706', ok: '#059669', booked: '#1e3a8a' };
const ORDER = { overdue: 0, due: 1, soon: 2, ok: 3 };
const BOOKING_TEXT = { requested: '⏳ යවා ඇත', proposed: '⚠️ නව වෙලාවක්', confirmed: '✓ වෙන් කළා' } as const;

/** A dial: the ring is the share of the time between two services that has gone by; what it surrounds is passed in. */
const Ring: React.FC<{ size: number; stroke: number; share: number; color: string; children: React.ReactNode }> = ({ size, stroke, share, color, children }) => {
  const r = (size - stroke) / 2;
  const round = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeOpacity={0.18} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${round * share} ${round}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </View>
  );
};

/**
 * Every vehicle's next service in one place, the most urgent first, so the owner need not open each vehicle to find out.
 * A vehicle with a service booking shows that booking in place of the button.
 */
export const ServiceDueCard: React.FC<{ onViewBooking: () => void; /** For a vehicle whose last garage is no longer listed. */ onFindGarage: (vehicleId: string) => void }> = ({ onViewBooking, onFindGarage }) => {
  const { vehicles } = useVehicles();
  const { workshops } = useWorkshops();
  const { bookings } = useBookings();
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = vehicles
    .map((v) => ({ v, next: nextServiceFor(v.id, workshops), booking: serviceBookingFor(v.id, bookings, workshops) }))
    .filter((r) => r.next || r.booking)
    // Booked vehicles need nothing from the owner (unless a new time is waiting for an answer), so they go below the ones that do.
    .sort((a, b) => rank(a) - rank(b) || (a.next?.reminder.daysLeft ?? 999) - (b.next?.reminder.daysLeft ?? 999));
  function rank(r: { next?: ReturnType<typeof nextServiceFor>; booking?: { status: string } }) {
    if (r.booking) return r.booking.status === 'proposed' ? -1 : 2.5;
    return r.next ? ORDER[r.next.reminder.state] : 4;
  }
  if (!rows.length) return null;
  const urgent = rows.filter((r) => !r.booking && r.next && r.next.reminder.state !== 'ok').length;

  const view = ({ v, next, booking }: (typeof rows)[number]) => {
    const state = next?.reminder.state;
    const dueAt = next?.service.nextServiceAt;
    const share = booking || state === 'due' || state === 'overdue' ? 1 : next && dueAt ? Math.min(1, Math.max(0.06, (Date.now() - next.record.at) / Math.max(DAY, dueAt - next.record.at))) : 0.06;
    const color = booking ? (booking.status === 'confirmed' ? TONE.booked : TONE.soon) : TONE[state ?? 'ok'];
    const short = booking ? BOOKING_TEXT[booking.status as keyof typeof BOOKING_TEXT] : state === 'soon' ? `දින ${next?.reminder.daysLeft ?? '—'}කින්` : state === 'due' ? 'අද' : state === 'overdue' ? 'ප්‍රමාදයි' : dueAt ? formatDate(dueAt) : 'හරි';
    return { v, next, booking, state, dueAt, share, color, short };
  };
  const open = rows.find((r) => r.v.id === openId);
  const detail = open && view(open);
  const garage = detail?.next && MOCK_GARAGES.find((g) => g.name === detail.next?.record.garage);
  const bookedAt = detail?.booking && (detail.booking.scheduledAt ?? detail.booking.proposal?.at ?? detail.booking.preferredAt);
  const days = detail?.next?.reminder.daysLeft;
  const km = (n?: number) => (n ? `${n.toLocaleString('en-US')} km` : '');
  // The last visit's own record: what was paid and the warranty on it.
  const last = detail?.next ? workshops[detail.next.record.id] : undefined;
  const paid = last && (last.progress.handover?.bill.total ?? last.agreedPrice);
  const warrantyUntil = last?.progress.warrantyUntil;
  const ago = detail?.next ? Math.max(0, Math.floor((Date.now() - detail.next.record.at) / DAY)) : 0;
  const fact = (label: string, value: string, more?: string) => (
    <View style={styles.factRow}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.flex1}>
        <Text style={styles.fact}>{value}</Text>
        {!!more && <Text style={styles.sub}>{more}</Text>}
      </View>
    </View>
  );
  /** Closes the pop-up first, so what opens next is not underneath it. */
  const leave = (then: () => void) => {
    setOpenId(null);
    then();
  };

  return (
    <View style={styles.card} accessibilityLabel="Upcoming services">
      <Text style={styles.heading}>{urgent ? `ඊළඟ සේවා · ${urgent}ක් ඉක්මනින්` : 'ඊළඟ සේවා'}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dials}>
        {rows.map((r) => {
          const d = view(r);
          return (
            <Pressable key={d.v.id} style={({ pressed }) => [styles.dial, pressed && styles.pressed]} onPress={() => setOpenId(d.v.id)} accessibilityRole="button" accessibilityLabel={`Service of ${d.v.name}`}>
              <Ring size={68} stroke={5} share={d.share} color={d.color}>
                <VehicleIcon3D type={d.v.type} size={38} />
              </Ring>
              <Text style={styles.name} numberOfLines={1}>{d.v.name}</Text>
              <Text style={[styles.short, { color: d.color }]} numberOfLines={1}>{d.short}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Sheet visible={!!detail} title={detail?.v.name ?? ''} subtitle={detail?.v.plate} onClose={() => setOpenId(null)}>
        {detail && (
          <View style={styles.body}>
            {/* First the answer: when, and what is due */}
            <View style={styles.hero}>
              <Ring size={72} stroke={6} share={detail.share} color={detail.color}>
                <VehicleIcon3D type={detail.v.type} size={40} />
              </Ring>
              <View style={styles.flex1}>
                <Text style={[styles.big, { color: detail.color }]}>
                  {detail.booking ? detail.short : days === undefined ? detail.short : days < 0 ? `දින ${-days}ක් ප්‍රමාදයි` : days === 0 ? 'සේවාව අදයි' : `තව දින ${days}යි`}
                </Text>
                {detail.next && (
                  <>
                    <Text style={styles.fact}>{serviceKindLabel(detail.next.service.kind)}</Text>
                    <Text style={styles.sub}>{[detail.dueAt ? formatDate(detail.dueAt) : '', km(detail.next.service.nextServiceKm)].filter(Boolean).join(' හෝ ')}</Text>
                  </>
                )}
              </View>
            </View>
            {/* Then what happened last time, to decide where to go and what to expect */}
            {detail.next && (
              <View style={styles.facts}>
                <Text style={styles.factsTitle}>අවසන් වරට</Text>
                {fact('දිනය', `${formatDate(detail.next.record.at)} · දින ${ago}කට පෙර`, km(detail.next.service.mileageKm))}
                {fact('ගරාජය', detail.next.record.garage, garage ? `★ ${garage.rating} (${garage.reviews}) · ${garage.distance} km` : 'දැනට යෙදුමෙන් වෙන් කළ නොහැක')}
                {!!paid && fact('ගෙවීම', money(paid), warrantyUntil && warrantyUntil > Date.now() ? `🛡️ වගකීම ${formatDate(warrantyUntil)} දක්වා` : undefined)}
                {!!detail.next.service.notes && fact('සටහන', detail.next.service.notes)}
              </View>
            )}
            {detail.booking && bookedAt ? (
              <Pressable style={styles.button} onPress={() => leave(onViewBooking)} accessibilityRole="button" accessibilityLabel={`Service booking for ${detail.v.name}`}>
                <Text style={styles.buttonText}>වෙන්කිරීම බලන්න ›</Text>
                <Text style={styles.buttonSub}>{formatDate(bookedAt)} · {detail.booking.garage.name}</Text>
              </Pressable>
            ) : detail.next ? (
              <Pressable
                style={styles.button}
                onPress={() => leave(() => (garage ? openBookingFor(garage.id, SERVICE_CATEGORY_ID, { vehicleId: detail.v.id, service: serviceKindLabel(detail.next!.service.kind), routine: true, due: detail.dueAt ? { at: detail.dueAt, km: detail.next!.service.nextServiceKm } : undefined }) : onFindGarage(detail.v.id)))}
                accessibilityRole="button"
                accessibilityLabel={garage ? `Book the service for ${detail.v.name}` : `Find a garage for ${detail.v.name}`}
              >
                <Text style={styles.buttonText}>{garage ? 'වෙලාවක් වෙන් කරන්න' : 'වෙනත් ගරාජයක් තෝරන්න'}</Text>
                {!!garage && <Text style={styles.buttonSub}>{garage.name}</Text>}
              </Pressable>
            ) : null}
          </View>
        )}
      </Sheet>
    </View>
  );
};

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  const ink = dark ? '#8db1ff' : '#1e3a8a';
  return StyleSheet.create({
    card: { backgroundColor: Colors.bgCard, borderRadius: 20, borderWidth: 1, borderColor: outline(), ...elevation1(), paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
    heading: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, marginBottom: 4 },
    dials: { gap: 8, paddingVertical: 6 },
    dial: { width: 76, alignItems: 'center', gap: 2 },
    pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
    name: { fontSize: 12, lineHeight: 18, marginTop: 4, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    short: { fontSize: 11.5, lineHeight: 18, fontFamily: FONTS.bodySemiBold },
    body: { gap: 14 },
    flex1: { flex: 1 },
    hero: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    big: { fontSize: 20, lineHeight: 30, fontFamily: FONTS.titleBold },
    facts: { borderRadius: 16, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard, paddingHorizontal: 14, paddingVertical: 10 },
    factsTitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMuted, marginBottom: 2 },
    factRow: { flexDirection: 'row', gap: 10, paddingVertical: 5 },
    label: { width: 64, fontSize: 13, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    fact: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    button: { minHeight: 48, paddingVertical: 6, paddingHorizontal: 16, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? 'rgba(141, 177, 255, 0.16)' : '#dbeafe', borderWidth: 1.5, borderColor: '#facc15' },
    buttonText: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: ink },
    buttonSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: ink },
  });
});
