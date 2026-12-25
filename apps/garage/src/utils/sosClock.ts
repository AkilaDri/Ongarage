import { REQUEST_TTL_MS } from '../context/GarageContext';

/** The one SOS clock: m:ss left to answer before the request is given to another garage (REQUEST_TTL_MS; the backend must confirm the real limit). */
export const sosTimeLeft = (requestedAt: number, now: number) => {
  const s = Math.max(0, Math.round((requestedAt + REQUEST_TTL_MS - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
