import { useSyncExternalStore } from 'react';
import type { LatLng } from '@ongarage/shared';

/**
 * Road distance and driving time to shops, from OpenRouteService (HeiGIT) in one matrix request per origin and shop list.
 * Without a key, or when the service fails, nothing is stored and the cards keep the straight-line distance and estimate.
 * Test use only: the key is in the app bundle (EXPO_PUBLIC_), so before launch this call moves to a backend.
 */
const KEY = process.env.EXPO_PUBLIC_ORS_API_KEY;

export type Road = { km: number; min: number };
const store = new Map<string, Road>();
const asked = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
const emit = () => {
  version += 1;
  listeners.forEach((l) => l());
};

/** Fetches the road distance and time from `origin` to each shop once (shops already asked for are skipped). */
export const loadRoadTimes = async (origin: LatLng, shops: { id: string; coords: LatLng }[]): Promise<void> => {
  if (!KEY) return;
  const key = (id: string) => `${origin.latitude.toFixed(3)},${origin.longitude.toFixed(3)}:${id}`;
  const todo = shops.filter((s) => !asked.has(key(s.id))).slice(0, 60);
  if (!todo.length) return;
  todo.forEach((s) => asked.add(key(s.id)));
  try {
    const res = await fetch('https://api.heigit.org/openrouteservice/v2/matrix/driving-car', {
      method: 'POST',
      headers: { Authorization: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locations: [[origin.longitude, origin.latitude], ...todo.map((s) => [s.coords.longitude, s.coords.latitude])],
        sources: [0],
        destinations: todo.map((_, i) => i + 1),
        metrics: ['distance', 'duration'],
        units: 'km',
      }),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { distances?: (number | null)[][]; durations?: (number | null)[][] };
    todo.forEach((s, i) => {
      const km = data.distances?.[0]?.[i];
      const sec = data.durations?.[0]?.[i];
      if (typeof km === 'number' && typeof sec === 'number') store.set(s.id, { km, min: Math.max(1, Math.round(sec / 60)) });
    });
    emit();
  } catch {
    // Let a later view try again.
    todo.forEach((s) => asked.delete(key(s.id)));
  }
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The road distance and time to a shop once known (re-renders the card when it arrives). */
export const useRoad = (shopId: string): Road | undefined => {
  useSyncExternalStore(subscribe, () => version);
  return store.get(shopId);
};
