import { useEffect, useState } from 'react';
import { etaMinutes, type LatLng } from '@ongarage/shared';

/**
 * The road line and driving time from the garage to a breakdown, from OpenRouteService (HeiGIT), asked once per pair.
 * Without a key, or when the service fails, there is no line (the map draws a straight dashed one) and the time is the estimate.
 * Test use only: the key is in the app bundle (EXPO_PUBLIC_), so before launch this call moves to a backend.
 * Only the approximate breakdown spot is ever sent.
 */
const KEY = process.env.EXPO_PUBLIC_ORS_API_KEY;

export type Route = { points: LatLng[]; min: number };
const kept = new Map<string, Promise<Route | null>>();

const load = (from: LatLng, to: LatLng): Promise<Route | null> => {
  const at = (c: LatLng) => `${c.longitude.toFixed(5)},${c.latitude.toFixed(5)}`;
  const key = `${at(from)}:${at(to)}`;
  let route = kept.get(key);
  if (!route) {
    route = !KEY
      ? Promise.resolve(null)
      : fetch(`https://api.heigit.org/openrouteservice/v2/directions/driving-car?start=${at(from)}&end=${at(to)}`, {
          headers: { Authorization: KEY },
        })
          .then(async (res) => {
            if (!res.ok) throw new Error(String(res.status));
            const data = (await res.json()) as { features?: { geometry: { coordinates: [number, number][] }; properties: { summary?: { duration?: number } } }[] };
            const f = data.features?.[0];
            const sec = f?.properties.summary?.duration;
            if (!f || typeof sec !== 'number') throw new Error('no route');
            return { points: f.geometry.coordinates.map(([longitude, latitude]) => ({ longitude, latitude })), min: Math.max(1, Math.round(sec / 60)) };
          })
          .catch(() => {
            kept.delete(key); // asked again the next time
            return null;
          });
    kept.set(key, route);
  }
  return route;
};

/** The road route once it arrives (null until then, or when there is none), and the minutes to show meanwhile. */
export const useRoute = (from: LatLng, to: LatLng | null, km: number): { points: LatLng[] | null; min: number } => {
  const [found, setFound] = useState<{ key: string; route: Route | null } | null>(null);
  const key = to ? `${from.latitude},${from.longitude}:${to.latitude},${to.longitude}` : '';
  useEffect(() => {
    if (!to) return;
    let on = true;
    load(from, to).then((route) => on && setFound({ key, route }));
    return () => {
      on = false;
    };
  }, [key]);
  const route = found?.key === key ? found.route : null;
  return { points: route?.points ?? null, min: route?.min ?? etaMinutes(km) };
};

/** The point a share (0 to 1) of the way along a line. */
export const pointAlong = (line: LatLng[], share: number): LatLng => {
  const legs = line.slice(1).map((p, i) => Math.hypot(p.latitude - line[i].latitude, p.longitude - line[i].longitude));
  let left = Math.max(0, Math.min(1, share)) * legs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < legs.length; i++) {
    if (left <= legs[i] && legs[i] > 0) {
      const k = left / legs[i];
      return { latitude: line[i].latitude + (line[i + 1].latitude - line[i].latitude) * k, longitude: line[i].longitude + (line[i + 1].longitude - line[i].longitude) * k };
    }
    left -= legs[i];
  }
  return line[line.length - 1];
};
