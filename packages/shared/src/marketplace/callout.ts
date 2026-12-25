// The SOS call-out fee (owner's rule): what the technician is paid for travelling to the breakdown, due even when no repair is
// needed. It is never a platform fee. One formula for every app, so the figure an owner is shown is the figure that is charged.

/** The fee inside the first kilometre (OnGarage approved). */
export const CALLOUT_BASE_FEE = 500;
/** Added for every further kilometre, or part of one. */
export const CALLOUT_FEE_PER_KM = 250;
/** The distance the base fee covers. */
export const CALLOUT_BASE_KM = 1;

export const calloutFeeFor = (km: number): number => CALLOUT_BASE_FEE + Math.max(0, Math.ceil(km) - CALLOUT_BASE_KM) * CALLOUT_FEE_PER_KM;
