// The SOS call-out fee (owner's rule): what the technician is paid for travelling to the breakdown, due even when no repair is
// needed. It is never a platform fee. One formula for every app, so the figure an owner is shown is the figure that is charged.

/** The fee inside the first kilometre (OnGarage approved). */
export const CALLOUT_BASE_FEE = 500;
/** Added for every further kilometre, or part of one. */
export const CALLOUT_FEE_PER_KM = 250;
/** The distance the base fee covers. */
export const CALLOUT_BASE_KM = 1;

/** The farthest a garage or technician can be sent for an SOS (owner's rule, 2026-12-26). Beyond it the owner is offered towing. */
export const SOS_MAX_KM = 25;

export const sosInReach = (km: number): boolean => km <= SOS_MAX_KM;

export const calloutFeeFor = (km: number): number => CALLOUT_BASE_FEE + Math.max(0, Math.ceil(km) - CALLOUT_BASE_KM) * CALLOUT_FEE_PER_KM;
