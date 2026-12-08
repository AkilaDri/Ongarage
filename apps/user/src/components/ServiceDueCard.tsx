import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, themedStyles, VehicleIcon3D } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';
import { useWorkshops } from '../context/WorkshopContext';
import { useBookings } from '../context/BookingsContext';
import { MOCK_GARAGES } from '../constants/mockData';
import { openBookingFor } from '../utils/bookingBridge';
import { nextServiceFor, SERVICE_CATEGORY_ID, serviceBookingFor, serviceKindLabel } from '../utils/serviceDue';
import { formatDate } from '../utils/format';
import { elevation1, outline } from '../utils/material';

/** How many vehicles show before the rest are folded. */
const SHOWN = 3;
const ORDER = { overdue: 0, due: 1, soon: 2, ok: 3 };
const BOOKING_TEXT = { requested: '⏳ බලාපොරොත්තු', proposed: '⚠️ නව වෙලාවක්', confirmed: '✓ වෙන් කළා' } as const;

/**
 * Every vehicle's next service in one place, the most urgent first, so the owner need not open each vehicle to find out.
 * A vehicle with a service booking shows that booking in place of the button.
 */
export const ServiceDueCard: React.FC<{ onViewBooking: () => void; /** For a vehicle whose last garage is no longer listed. */ onFindGarage: (vehicleId: string) => void }> = ({ onViewBooking, onFindGarage }) => {
  const { vehicles } = useVehicles();
  const { workshops } = useWorkshops();
  const { bookings } = useBookings();
  const [all, setAll] = useState(false);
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
  const shown = all ? rows : rows.slice(0, SHOWN);

  return (
    <View style={styles.card} accessibilityLabel="Upcoming services">
      <Text style={styles.heading}>{urgent ? `ඊළඟ සේවා · ${urgent}ක් ඉක්මනින්` : 'ඊළඟ සේවා'}</Text>
      {shown.map(({ v, next, booking }, i) => {
        const state = next?.reminder.state;
        const garage = next && MOCK_GARAGES.find((g) => g.name === next.record.garage);
        const bookedAt = booking && (booking.scheduledAt ?? booking.proposal?.at ?? booking.preferredAt);
        const due = !state ? '' : state === 'soon' ? `දින ${next?.reminder.daysLeft ?? '—'}කින්` : state === 'due' ? 'අද' : state === 'overdue' ? 'ප්‍රමාදයි' : next?.service.nextServiceAt ? formatDate(next.service.nextServiceAt) : 'හරි';
        return (
          <View key={v.id} style={[styles.row, i > 0 && styles.line]}>
            <VehicleIcon3D type={v.type} size={30} />
            <View style={styles.flex1}>
              <Text style={styles.name} numberOfLines={1}>{v.name}</Text>
              {booking && bookedAt ? (
                <Text style={styles.sub} numberOfLines={1}>{formatDate(bookedAt)} · {booking.garage.name}</Text>
              ) : (
                <Text style={[styles.due, state === 'soon' && styles.dueSoon, (state === 'due' || state === 'overdue') && styles.dueLate]} numberOfLines={1}>{due}</Text>
              )}
            </View>
            {booking ? (
              <Pressable style={[styles.pill, styles.booked, booking.status !== 'confirmed' && styles.bookedWait]} onPress={onViewBooking} accessibilityRole="button" accessibilityLabel={`Service booking for ${v.name}`}>
                <Text style={styles.bookedText}>{BOOKING_TEXT[booking.status as keyof typeof BOOKING_TEXT]} ›</Text>
              </Pressable>
            ) : state !== 'ok' && next ? (
              <Pressable
                style={[styles.pill, styles.button]}
                onPress={() => (garage ? openBookingFor(garage.id, SERVICE_CATEGORY_ID, { vehicleId: v.id, service: serviceKindLabel(next.service.kind) }) : onFindGarage(v.id))}
                accessibilityRole="button"
                accessibilityLabel={garage ? `Book the service for ${v.name}` : `Find a garage for ${v.name}`}
              >
                <Text style={styles.buttonText}>{garage ? 'වෙන් කරන්න' : 'ගරාජ බලන්න'}</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
      {rows.length > SHOWN && (
        <Pressable style={[styles.more, styles.line]} onPress={() => setAll(!all)} accessibilityRole="button" accessibilityLabel={all ? 'Show fewer vehicles' : 'Show all vehicles'}>
          <Text style={styles.moreText}>{all ? 'අඩුවෙන් පෙන්වන්න ⌃' : `තව ${rows.length - SHOWN}ක් බලන්න ⌄`}</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  const ink = dark ? '#8db1ff' : '#1e3a8a';
  return StyleSheet.create({
    flex1: { flex: 1 },
    card: { backgroundColor: Colors.bgCard, borderRadius: 20, borderWidth: 1, borderColor: outline(), ...elevation1(), paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
    heading: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, marginBottom: 4 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 6 },
    line: { borderTopWidth: 1, borderTopColor: Colors.borderColor },
    name: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    due: { fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    dueSoon: { color: dark ? '#fbbf24' : '#b45309' },
    dueLate: { color: Colors.errorText },
    pill: { minHeight: 44, minWidth: 104, paddingHorizontal: 14, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    button: { backgroundColor: dark ? 'rgba(141, 177, 255, 0.16)' : '#dbeafe', borderWidth: 1.5, borderColor: '#facc15' },
    buttonText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: ink },
    booked: { backgroundColor: 'rgba(16, 185, 129, 0.14)' },
    bookedWait: { backgroundColor: 'rgba(245, 158, 11, 0.14)' },
    bookedText: { fontSize: 12, lineHeight: 19, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    more: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    moreText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: ink },
  });
});
