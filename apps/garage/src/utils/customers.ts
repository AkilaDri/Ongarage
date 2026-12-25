import type { Booking, Customer } from '../types';

/** One customer the garage has finished work for, with the vehicle they last brought in. */
export type CustomerRow = {
  name: string;
  vehicle: string;
  plate: string;
  customer: Customer;
  jobs: number;
  lastVisit: number;
  /** They already have a job waiting or being worked on. */
  hasOpenJob: boolean;
  /** Their most recent booking, for opening its chat. */
  latest: Booking;
};

/** A customer is due for a service when their last completed job here was more than this many days ago and none is open now (the garage's own history; no vehicle-specific interval is stored yet). */
const DUE_DAYS = 30;
export const isDue = (r: { lastVisit: number; hasOpenJob: boolean }) => !r.hasOpenJob && Date.now() - r.lastVisit > DUE_DAYS * 86400000;

/** One row per customer name, built from the garage's bookings (completed jobs count; cancelled ones do not), latest visit first. */
export const customerRows = (bookings: Booking[]): CustomerRow[] => {
  const byName = new Map<string, { jobs: number; lastVisit: number; hasOpenJob: boolean; latest: Booking }>();
  for (const b of bookings) {
    if (b.status === 'cancelled') continue;
    const key = b.customer.name;
    const entry = byName.get(key) ?? { jobs: 0, lastVisit: 0, hasOpenJob: false, latest: b };
    if (b.scheduledAt >= entry.latest.scheduledAt) entry.latest = b;
    if (b.status === 'completed') {
      entry.jobs += 1;
      entry.lastVisit = Math.max(entry.lastVisit, b.completedAt ?? b.scheduledAt);
    } else entry.hasOpenJob = true;
    byName.set(key, entry);
  }
  return Array.from(byName.entries())
    .filter(([, e]) => e.jobs > 0)
    .map(([name, e]) => ({ name, vehicle: e.latest.vehicle.name, plate: e.latest.vehicle.plate, customer: e.latest.customer, jobs: e.jobs, lastVisit: e.lastVisit, hasOpenJob: e.hasOpenJob, latest: e.latest }))
    .sort((a, b) => b.lastVisit - a.lastVisit);
};
