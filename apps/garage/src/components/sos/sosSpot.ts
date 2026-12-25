import { offsetCoordinate, type LatLng } from '@ongarage/shared';
import type { SOSRequest } from '../../types';

/** A stable number in [0, 1) from a text and a salt (FNV-1a), so a request always lands on the same spot. */
const hashUnit = (text: string, salt: number) => {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
};

/**
 * Where a request is drawn before accept: a fixed spot up to about 300 m from the
 * true location, so the exact address is not shown. Same spot every time.
 */
export const approxLocation = (r: SOSRequest): LatLng =>
  offsetCoordinate(r.location.coords, 0.3 * Math.sqrt(hashUnit(r.id, 1)), 360 * hashUnit(r.id, 2));
