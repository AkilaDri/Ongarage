import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Sheet } from './Sheet';
import { ServiceDueAlert } from './ServiceDueAlert';
import { Colors, FONTS, getThemeMode, themedStyles, VehicleIcon3D } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';
import { useWorkshops } from '../context/WorkshopContext';
import { useBookings } from '../context/BookingsContext';
import { MOCK_GARAGES } from '../constants/mockData';
import { openBookingFor } from '../utils/bookingBridge';
import { nextServiceFor, SERVICE_CATEGORY_ID, serviceBookingFor, serviceKindLabel } from '../utils/serviceDue';
import { formatDate, money } from '../utils/format';
import { elevation1, outline } from '../utils/material';
import { ProfileName } from './ProfileName';

const DAY = 24 * 60 * 60 * 1000;
const TONE = { overdue: '#dc2626', due: '#dc2626', soon: '#d97706', ok: '#059669', booked: '#0e2a5c' };
const ORDER = { overdue: 0, due: 1, soon: 2, ok: 3 };
const STAGGER = 0.22; // seconds between one vehicle and the next popping in
const POP = 0.4; // seconds one vehicle takes to pop in
const HOLD = 3; // seconds the late ones stay in focus
const EASE_IN = [0, 0.25, 0.5, 0.75, 1];
const EASE_OUT = EASE_IN.map((x) => 1 - (1 - x) ** 3);
const BOOKING_TEXT = { requested: '⏳ යවා ඇත', proposed: '⚠️ නව වෙලාවක්', confirmed: '✓ වෙන් කළා' } as const;

/** The vehicle with a bar under it: the share of the time between two services that has gone by, in the colour of its state. */
const Due: React.FC<{ type: string; size: number; share: number; color: string }> = ({ type, size, share, color }) => (
  <View style={{ width: size, alignItems: 'center', gap: 4 }}>
    <VehicleIcon3D type={type} size={size} />
    <View style={{ width: size * 0.7, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: `${color}2e` }}>
      <View style={{ width: `${share * 100}%`, height: 4, backgroundColor: color }} />
    </View>
  </View>
);

/**
 * Every vehicle's next service in one place, the most urgent first, so the owner need not open each vehicle to find out.
 * A vehicle with a service booking shows that booking in place of the button.
 */
export const ServiceDueCard: React.FC<{ onViewBooking: () => void; /** For a vehicle whose last garage is no longer listed. */ onFindGarage: (vehicleId: string) => void }> = ({ onViewBooking, onFindGarage }) => {
  const { vehicles } = useVehicles();
  const { workshops } = useWorkshops();
  const { bookings } = useBookings();
  const [openId, setOpenId] = useState<string | null>(null);
  // Swiping the pop-up sideways moves to the next or the previous vehicle: left for the next, right for the one before. The frame stays
  // put; only the vehicle drives in, from the side it was waiting on.
  const [from, setFrom] = useState<1 | -1 | undefined>(undefined);
  const step = useRef<(by: number) => void>(() => {});
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => step.current(g.dx < -60 || g.vx < -0.5 ? 1 : g.dx > 60 || g.vx > 0.5 ? -1 : 0),
    })
  ).current;
  const openFor = (id: string) => {
    setFrom(undefined);
    setOpenId(id);
  };
  const rows = vehicles
    .map((v) => ({ v, next: nextServiceFor(v.id, workshops), booking: serviceBookingFor(v.id, bookings, workshops) }))
    .filter((r) => r.next || r.booking)
    // Booked vehicles need nothing from the owner (unless a new time is waiting for an answer), so they go below the ones that do.
    .sort((a, b) => rank(a) - rank(b) || (a.next?.reminder.daysLeft ?? 999) - (b.next?.reminder.daysLeft ?? 999));
  function rank(r: { next?: ReturnType<typeof nextServiceFor>; booking?: { status: string } }) {
    if (r.booking) return r.booking.status === 'proposed' ? -1 : 2.5;
    return r.next ? ORDER[r.next.reminder.state] : 4;
  }
  // On first showing: the vehicles pop in one after another, then the late ones stay in focus (the others dim) for a few seconds, with a small nudge.
  const count = rows.length;
  const enter = useRef(new Animated.Value(0)).current;
  const focus = useRef(new Animated.Value(0)).current;
  const nudge = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!count) return;
    const total = (count - 1) * STAGGER + POP;
    const hasLate = rows.some((r) => !r.booking && (r.next?.reminder.state === 'overdue' || r.next?.reminder.state === 'due'));
    const run = Animated.sequence([
      Animated.timing(enter, { toValue: total, duration: total * 1000, easing: Easing.linear, useNativeDriver: true }),
      ...(hasLate && count > 1
        ? [
            Animated.parallel([
              Animated.timing(focus, { toValue: 1, duration: 300, useNativeDriver: true }),
              Animated.sequence([
                Animated.timing(nudge, { toValue: 1, duration: 140, useNativeDriver: true }),
                Animated.timing(nudge, { toValue: -1, duration: 140, useNativeDriver: true }),
                Animated.timing(nudge, { toValue: 0, duration: 140, useNativeDriver: true }),
              ]),
            ]),
            Animated.delay(HOLD * 1000),
            Animated.timing(focus, { toValue: 0, duration: 400, useNativeDriver: true }),
          ]
        : []),
    ]);
    run.start();
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count > 0]);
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
  const at = rows.findIndex((r) => r.v.id === openId);
  step.current = (by) => {
    const next = by ? rows[at + by] : undefined;
    if (!next) return;
    setFrom(by > 0 ? 1 : -1);
    setOpenId(next.v.id);
  };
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
  // Every vehicle shows the same rows, each of a fixed number of lines ("—" where there is nothing), so the pop-up is one size.
  const fact = (label: string, value: string, more?: string, lines = 1, garageName?: string) => (
    <View style={styles.factRow}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.flex1}>
        <ProfileName garage={garageName} style={[styles.fact, lines > 1 && { height: 22 * lines }]} numberOfLines={lines}>{value}</ProfileName>
        {more !== undefined && <Text style={styles.sub} numberOfLines={1}>{more || '—'}</Text>}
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
        {rows.map((r, i) => {
          const d = view(r);
          const late = !d.booking && (d.state === 'overdue' || d.state === 'due');
          const range = [i * STAGGER, i * STAGGER + POP];
          // Ease-out written as points, because the native driver does not take an easing function on an interpolation.
          const pop = enter.interpolate({ inputRange: EASE_IN.map((x) => range[0] + x * POP), outputRange: EASE_OUT, extrapolate: 'clamp' });
          const dim = focus.interpolate({ inputRange: [0, 1], outputRange: [1, late ? 1 : 0.4] });
          return (
            <Animated.View
              key={d.v.id}
              style={{ opacity: Animated.multiply(pop, dim), transform: [{ translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }, { translateX: late ? Animated.multiply(nudge, 6) : 0 }] }}
            >
              <Pressable style={({ pressed }) => [styles.dial, pressed && styles.pressed]} onPress={() => openFor(d.v.id)} accessibilityRole="button" accessibilityLabel={`Service of ${d.v.name}`}>
                <Due type={d.v.type} size={68} share={d.share} color={d.color} />
                <Text style={styles.name} numberOfLines={1}>{d.v.name}</Text>
                <Text style={[styles.short, { color: d.color }]} numberOfLines={1}>{d.short}</Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </ScrollView>

      <Sheet visible={!!detail} title="" noClose onClose={() => setOpenId(null)}>
        {detail && (
          <View {...swipe.panHandlers} style={webSideways} accessibilityLabel="Service reminder, swipe for another vehicle">
          <ServiceDueAlert
            key={detail.v.id}
            from={from}
            name={detail.v.name}
            plate={detail.v.plate}
            position={rows.length > 1 && (
              <View style={styles.dots}>
                {rows.map((r, i) => (
                  <View key={r.v.id} style={[styles.dot, i === at && styles.dotOn]} />
                ))}
              </View>
            )}
            type={detail.v.type}
            state={detail.booking ? 'booked' : detail.state === 'overdue' ? 'over' : detail.state ?? 'ok'}
            days={days}
            word={detail.booking ? detail.short : days === undefined ? detail.short : days < 0 ? `දින ${-days}ක් ප්‍රමාදයි` : days === 0 ? 'සේවාව අදයි' : `තව දින ${days}යි`}
            pill={detail.booking ? '📅 වෙන්කිරීම' : detail.state === 'overdue' ? '⚠ ප්‍රමාදයි' : detail.state === 'due' ? '⏰ අද' : detail.state === 'soon' ? '⏰ ළඟයි' : '✓ හොඳයි'}
            service={detail.next && serviceKindLabel(detail.next.service.kind)}
            when={detail.next && [detail.dueAt ? formatDate(detail.dueAt) : '', km(detail.next.service.nextServiceKm)].filter(Boolean).join(' හෝ ')}
            facts={detail.next && (
              <View style={styles.facts}>
                <Text style={styles.factsTitle}>අවසන් වරට</Text>
                {fact('දිනය', `${formatDate(detail.next.record.at)} · දින ${ago}කට පෙර`, km(detail.next.service.mileageKm))}
                {fact('ගරාජය', detail.next.record.garage, garage ? `★ ${garage.rating} (${garage.reviews}) · ${garage.distance} km` : 'දැනට යෙදුමෙන් වෙන් කළ නොහැක', 1, detail.next.record.garage)}
                {fact('ගෙවීම', paid ? money(paid) : '—', warrantyUntil ? (warrantyUntil > Date.now() ? `🛡️ වගකීම ${formatDate(warrantyUntil)} දක්වා` : 'වගකීම අවසන්') : 'වගකීමක් නැත')}
                {fact('සටහන', detail.next.service.notes || '—', undefined, 2)}
              </View>
            )}
          >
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
                <Text style={styles.buttonSub} numberOfLines={1}>{garage ? garage.name : 'ළඟම ගරාජ බලන්න'}</Text>
              </Pressable>
            ) : null}
          </ServiceDueAlert>
          </View>
        )}
      </Sheet>
    </View>
  );
};

// On the web a sideways finger drag belongs to the pop-up, not to the browser.
const webSideways = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none' } : null) as object | null;

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  const ink = dark ? '#8db1ff' : '#0e2a5c';
  return StyleSheet.create({
    card: { backgroundColor: Colors.bgCard, borderRadius: 20, borderWidth: 1, borderColor: outline(), ...elevation1(), paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
    heading: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, marginBottom: 6 },
    dials: { gap: 14, paddingVertical: 8 },
    dial: { width: 84, alignItems: 'center', gap: 2 },
    pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
    name: { fontSize: 13, lineHeight: 19, marginTop: 6, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    short: { fontSize: 11.5, lineHeight: 18, fontFamily: FONTS.bodySemiBold },
    flex1: { flex: 1 },
    // Which vehicle this is among those with a service, and that there are others to swipe to.
    dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.subtleBorder },
    dotOn: { width: 18, backgroundColor: ink },
    facts: { borderRadius: 16, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard, paddingHorizontal: 14, paddingVertical: 10 },
    factsTitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMuted, marginBottom: 2 },
    factRow: { flexDirection: 'row', gap: 10, paddingVertical: 5 },
    label: { width: 64, fontSize: 13, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    fact: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    button: { minHeight: 48, paddingVertical: 6, paddingHorizontal: 16, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? 'rgba(141, 177, 255, 0.16)' : '#d6e4fa', borderWidth: 1.5, borderColor: '#fcd535' },
    buttonText: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: ink },
    buttonSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: ink },
  });
});
