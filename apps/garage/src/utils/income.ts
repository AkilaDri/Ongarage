import type { Booking } from '../types';

/** What a completed job has earned: its price, except a fee left by an owner's cancellation, which counts only once received. */
export const earnedOf = (b: Booking) => (b.ownerCancelFee ? b.progress?.payment?.received ?? 0 : b.price);
