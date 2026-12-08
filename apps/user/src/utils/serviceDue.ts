import { SERVICE_KINDS } from '@ongarage/shared';
import { nextServiceOf, type ServiceRecord } from '../components/ServiceRecordsSheet';
import type { OwnerWorkshop } from '../context/WorkshopContext';
import type { DirectBooking } from '../types';

/** The "Service" category: a booking in it counts as the next service being arranged. */
export const SERVICE_CATEGORY_ID = '14';

/** A vehicle's next service, from the record its garage wrote at the last one. */
export const nextServiceFor = (vehicleId: string, workshops: Record<string, OwnerWorkshop>) => {
  const records: ServiceRecord[] = Object.values(workshops)
    .filter((w) => w.progress.stage === 'closed' && w.vehicleId === vehicleId && w.progress.handover?.service)
    .sort((a, b) => (b.progress.closedAt ?? 0) - (a.progress.closedAt ?? 0))
    .map((w) => ({ id: w.id, icon: '🛠️', title: '', garage: w.garageName, at: w.progress.closedAt ?? 0, amount: 0, kind: 'job' as const, service: w.progress.handover?.service }));
  return nextServiceOf(records);
};

export const serviceKindLabel = (kind: string) => SERVICE_KINDS.find((k) => k.id === kind)?.label ?? 'සේවාව';

/** The booking that already covers this vehicle's service (still waiting, or confirmed and not finished), if there is one. */
export const serviceBookingFor = (vehicleId: string, bookings: DirectBooking[], workshops: Record<string, OwnerWorkshop>) =>
  bookings.find(
    (b) => b.vehicleId === vehicleId && b.categoryId === SERVICE_CATEGORY_ID && ['requested', 'proposed', 'confirmed'].includes(b.status) && workshops[b.id]?.progress.stage !== 'closed'
  );
