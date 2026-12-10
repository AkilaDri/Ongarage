/**
 * A small token that flies to where the thing now lives: a job posted for bids flies to Bids, a bid that has come in is "ready" there, a booking sent (or a bid accepted)
 * flies to Activity, a finished job flies to Activity's completed ones.  A part request flies to OnMart's Requests tab (or On Feed). `flyTo` is called where it happens (the contexts); the FlyLayer in App draws it.
 */
export type FlyKind = 'posted' | 'bidReady' | 'booked' | 'done' | 'partAsked' | 'partPosted';
type Listener = (kind: FlyKind) => void;
const listeners = new Set<Listener>();

/** How long after take-off the token has landed and its ripple has spread out (FlyLayer's 3 s timeline, plus a breath). */
const LANDS_MS = 3200;
let landsAt = 0;

/** How much longer a token is still in the air: notices wait for it, so they do not cover where it lands. */
export const flyLeft = () => Math.max(0, landsAt - Date.now());

export const flyTo = (kind: FlyKind) => {
  landsAt = Date.now() + LANDS_MS;
  listeners.forEach((l) => l(kind));
};

export const onFly = (l: Listener) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
