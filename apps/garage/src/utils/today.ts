import type { Booking, DirectRequest, TeamMember } from '../types';

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/** The vehicle is in the workshop now. */
export const inShop = (b: Booking) => b.status !== 'completed' && b.status !== 'cancelled' && !!b.progress?.receivedAt && b.progress.stage !== 'closed';

/** A day with a booking or a workshop job on it: bookings lead on Home. Without one, SOS leads. */
export const isBusyDay = (bookings: Booking[], directs: DirectRequest[], now: number) =>
  bookings.some((b) => b.status !== 'completed' && b.status !== 'cancelled' && (sameDay(b.scheduledAt, now) || inShop(b))) ||
  directs.some((d) => d.status === 'new' && sameDay(d.preferredAt, now));

export type MemberNow = 'sos' | 'work' | 'free';
export const memberNow = (m: TeamMember, bookings: Booking[], onSosIds: string[]): MemberNow =>
  onSosIds.includes(m.id) ? 'sos' : bookings.some((b) => inShop(b) && b.assignedTechId === m.id) ? 'work' : 'free';

export const firstName = (m: TeamMember) => m.name.split(' ')[0];

/** Who to send to an SOS: a free road-help mechanic first, then anyone free. */
export const freeForSos = (team: TeamMember[], bookings: Booking[], onSosIds: string[]) => {
  const free = team.filter((m) => memberNow(m, bookings, onSosIds) === 'free');
  return free.find((m) => m.role === 'මාර්ග සහාය') ?? free[0];
};
