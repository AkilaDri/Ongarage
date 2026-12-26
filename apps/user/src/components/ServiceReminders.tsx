import { useEffect, useRef } from 'react';
import { SERVICE_KINDS } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';
import { useNotice } from '../context/NoticeContext';
import { useWorkshops } from '../context/WorkshopContext';
import { formatDate } from '../utils/format';
import { nextServiceFor, serviceBookingFor } from '../utils/serviceDue';
import { useBookings } from '../context/BookingsContext';

/**
 * Reminds the owner, once when the app opens, of every vehicle whose next service is near (within 14 days or 500 km), due or
 * overdue, from the record its garage wrote at the last service. Shows nothing itself. `hold` waits while the page on screen
 * already shows the next service (Account), so the pop-up never covers it, and while an SOS is open.
 */
export const ServiceReminders: React.FC<{ hold?: boolean }> = ({ hold }) => {
  const { vehicles } = useVehicles();
  const { workshops } = useWorkshops();
  const { notify } = useNotice();
  const { bookings } = useBookings();
  const told = useRef(new Set<string>());

  useEffect(() => {
    if (hold) return;
    const timer = setTimeout(() => {
      for (const v of vehicles) {
        // Nothing to remind when a service is already booked.
        if (told.current.has(v.id) || serviceBookingFor(v.id, bookings, workshops)) continue;
        const next = nextServiceFor(v.id, workshops);
        if (!next || next.reminder.state === 'ok') continue;
        told.current.add(v.id);
        const when = [next.service.nextServiceAt ? formatDate(next.service.nextServiceAt) : '', next.service.nextServiceKm ? `${next.service.nextServiceKm.toLocaleString('en-US')} km` : ''].filter(Boolean).join(' · ');
        notify({
          icon: '🔔',
          title: next.reminder.state === 'overdue' ? `${v.name}: ඊළඟ සේවාව ප්‍රමාදයි` : `${v.name}: ඊළඟ සේවාව ළඟයි`,
          body: `${SERVICE_KINDS.find((k) => k.id === next.service.kind)?.label ?? 'සේවාව'} · ${when} — “Service” ප්‍රවර්ගයෙන් වෙන් කරන්න.`,
          tone: next.reminder.state === 'overdue' ? 'danger' : 'primary',
        });
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [hold, vehicles, workshops, bookings, notify]);

  return null;
};
