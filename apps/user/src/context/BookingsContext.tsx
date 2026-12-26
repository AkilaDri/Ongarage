import { flyTo } from '../utils/fly';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { categoryInfo, DEFAULT_WARRANTY_MONTHS, marketPrice, type SosFees } from '@ongarage/shared';
import { useNotice } from './NoticeContext';
import { useVehicles } from './VehiclesContext';
import { SEED_WORKSHOP_ID, useWorkshops } from './WorkshopContext';
import { MOCK_GARAGES, SPEED_WORKS } from '../constants/mockData';
import type { DirectBooking, DirectBookingInput } from '../types';

/** What a booking's offer takes off the garage's estimate, and the work's start details with it applied. */
const withOffer = (b: DirectBooking, gross: number) => {
  const discount = b.offer?.percent ? Math.round((gross * b.offer.percent) / 100) : 0;
  return {
    discount,
    start: {
      agreedPrice: gross - discount,
      warrantyMonths: DEFAULT_WARRANTY_MONTHS + (b.offer?.warrantyMonths ?? 0),
      offer: b.offer && (discount || b.offer.warrantyMonths) ? { title: b.offer.title, icon: b.offer.icon, amount: discount } : undefined,
    },
  };
};

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
/** The garage must answer within this (same as the garage app's DIRECT_RESPONSE_MIN). */
const RESPOND_WITHIN_MS = 2 * HOUR;
/** Simulated garage reply (compressed). */
// How long the simulated garage takes to answer a booking request: 30 seconds.
const GARAGE_REPLY_MS = 30000;
const OPEN_HOUR = 8;
const CLOSE_HOUR = 17;

type BookingsState = {
  bookings: DirectBooking[];
  requestBooking: (input: DirectBookingInput) => void;
  acceptProposal: (id: string) => void;
  declineProposal: (id: string) => void;
  cancelBooking: (id: string) => void;
  /** An SOS that ends with the vehicle at the garage becomes a confirmed job, starting now. */
  addFromSos: (job: Pick<DirectBooking, 'garage' | 'categoryId' | 'vehicleId' | 'description'> & { estimate: number; sosFees: SosFees }) => string;
};

const BookingsContext = createContext<BookingsState | null>(null);

/** Seed: a brake job booked this morning; the garage's diagnosis is waiting (see WorkshopContext). */
const seedBookings = (): DirectBooking[] => {
  const at = Date.now() - 2 * HOUR;
  return [
    {
      id: SEED_WORKSHOP_ID,
      garage: SPEED_WORKS,
      categoryId: '7',
      service: 'Brake Pads',
      vehicleId: 'premio',
      preferredAt: at,
      description: 'බ්‍රේක් ගහද්දී කෑගහනවා, පෙඩලය ටිකක් පහතට යනවා.',
      doorstep: false,
      photos: [],
      voiceNotes: [],
      requestedAt: at - 20 * HOUR,
      respondBy: at - 18 * HOUR,
      status: 'confirmed',
      scheduledAt: at,
      estimate: 3800,
    },
    // Demo, with late payments switched on: the job at the garage that is owed, ready to hand over (WorkshopContext, h10).
    ...(__DEV__ && process.env.EXPO_PUBLIC_SHOW_LATE_PAYMENT === '1'
      ? [{ id: 'h10', garage: MOCK_GARAGES.find((g) => g.id === '10')!, categoryId: '7', service: 'Brake fluid', vehicleId: 'premio', preferredAt: at, description: 'බ්‍රේක් ඔයිල් මාරුව', doorstep: false, photos: [], voiceNotes: [], requestedAt: at - 20 * HOUR, respondBy: at - 18 * HOUR, status: 'confirmed' as const, scheduledAt: at, estimate: 1500 }]
      : []),
  ];
};

/**
 * Direct bookings the owner sent. Until there is a backend the garage's side is
 * simulated, following the garage app's direct-request rules: it confirms a slot in
 * working hours, otherwise proposes the next morning; the owner decides on proposals.
 */
export const BookingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { notify } = useNotice();
  const { startWorkshop } = useWorkshops();
  const [bookings, setBookings] = useState<DirectBooking[]>(seedBookings);
  const live = useRef(bookings);
  live.current = bookings;

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const patch = useCallback((id: string, change: Partial<DirectBooking>) => setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...change } : b))), []);

  // Something just sent must not be hidden by the vehicle filter on Bids and Activity.
  const { setShowAllVehicles } = useVehicles();
  const requestBooking = useCallback(
    (input: DirectBookingInput) => {
      const now = Date.now();
      const booking: DirectBooking = { ...input, id: `db-${now}`, requestedAt: now, respondBy: now + RESPOND_WITHIN_MS, status: 'requested' };
      setBookings((prev) => [booking, ...prev]);
      setShowAllVehicles(true);
      flyTo('booked');
      // (The booking form shows its own "sent" message box, so no banner here.)

      timers.current.push(
        setTimeout(() => {
          const b = live.current.find((x) => x.id === booking.id);
          if (!b || b.status !== 'requested') return;
          const estimate = marketPrice(b.categoryId);
          const hour = new Date(b.preferredAt).getHours();
          if (hour >= OPEN_HOUR && hour < CLOSE_HOUR) {
            const priced = withOffer(b, estimate);
            patch(b.id, { status: 'confirmed', scheduledAt: b.preferredAt, estimate, discount: priced.discount || undefined, garageNote: b.doorstep ? undefined : 'පැමිණීමට පෙර අමතන්න.' });
            startWorkshop({ id: b.id, garageId: b.garage.id, garageName: b.garage.name, categoryId: b.categoryId, ...priced.start, scheduledAt: b.preferredAt, doorstep: b.doorstep, vehicleId: b.vehicleId, subService: b.service, partType: b.partType, protectedJob: b.garage.level === 'premier', stays: b.stays });
            notify({
              icon: '✅',
              title: `${b.garage.name} වෙන්කිරීම තහවුරු කළා`,
              body: b.doorstep ? 'නියමිත වේලාවට ගරාජය ඔබ වෙත පැමිණේ.' : 'ගරාජයේ ස්ථානය සහ දුරකථන අංකය “ක්‍රියාකාරකම්” හි ඇත.',
              tone: 'success',
            });
          } else {
            const next = new Date(b.preferredAt + (hour >= CLOSE_HOUR ? 24 * HOUR : 0));
            next.setHours(9, 0, 0, 0);
            patch(b.id, { status: 'proposed', proposal: { at: next.getTime(), estimate, note: 'එම වේලාවේ ගරාජය වසා ඇත.' } });
            notify({ icon: '🕘', title: `${b.garage.name} වෙනත් වේලාවක් යෝජනා කළා`, body: 'පිළිගන්න හෝ වෙනත් ගරාජයක් තෝරන්න.', tone: 'primary' });
          }
        }, GARAGE_REPLY_MS)
      );
    },
    [notify, patch, startWorkshop]
  );

  const acceptProposal = useCallback(
    (id: string) => {
      const b = live.current.find((x) => x.id === id);
      if (!b?.proposal) return;
      const priced = withOffer(b, b.proposal.estimate);
      patch(id, { status: 'confirmed', scheduledAt: b.proposal.at, estimate: b.proposal.estimate, discount: priced.discount || undefined });
      startWorkshop({ id, garageId: b.garage.id, garageName: b.garage.name, categoryId: b.categoryId, ...priced.start, scheduledAt: b.proposal.at, doorstep: b.doorstep, vehicleId: b.vehicleId, subService: b.service, partType: b.partType, protectedJob: b.garage.level === 'premier', stays: b.stays });
      notify({ icon: '✅', title: 'වෙන්කිරීම තහවුරුයි', body: `${b.garage.name} · ${categoryInfo(b.categoryId).name}`, tone: 'success' });
    },
    [notify, patch, startWorkshop]
  );
  const declineProposal = useCallback((id: string) => patch(id, { status: 'declined', declineReason: 'ඔබ යෝජිත වේලාව ප්‍රතික්ෂේප කළා' }), [patch]);
  const cancelBooking = useCallback((id: string) => patch(id, { status: 'cancelled' }), [patch]);

  const addFromSos = useCallback<BookingsState['addFromSos']>(
    ({ sosFees, ...job }) => {
      const now = Date.now();
      const id = `db-sos-${now}`;
      setBookings((prev) => [{ ...job, id, preferredAt: now, doorstep: false, photos: [], voiceNotes: [], requestedAt: now, respondBy: now, status: 'confirmed', scheduledAt: now }, ...prev]);
      setShowAllVehicles(true);
      startWorkshop({ id, garageId: job.garage.id, garageName: job.garage.name, categoryId: job.categoryId, agreedPrice: job.estimate, warrantyMonths: DEFAULT_WARRANTY_MONTHS, scheduledAt: now, doorstep: false, vehicleId: job.vehicleId, sosFees });
      return id;
    },
    [setShowAllVehicles, startWorkshop]
  );

  // An unanswered request lapses, so the owner can go elsewhere.
  useEffect(() => {
    const t = setInterval(() => {
      const now = Date.now();
      setBookings((prev) => (prev.some((b) => b.status === 'requested' && b.respondBy <= now) ? prev.map((b) => (b.status === 'requested' && b.respondBy <= now ? { ...b, status: 'expired' } : b)) : prev));
    }, 30000);
    return () => clearInterval(t);
  }, []);

  return <BookingsContext.Provider value={{ bookings, requestBooking, acceptProposal, declineProposal, cancelBooking, addFromSos }}>{children}</BookingsContext.Provider>;
};

export const useBookings = () => {
  const ctx = useContext(BookingsContext);
  if (!ctx) throw new Error('useBookings must be used inside BookingsProvider');
  return ctx;
};
