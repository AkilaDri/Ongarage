import { useSyncExternalStore } from 'react';

// The shops the garage saved with the heart (kept in memory for now; the owner's keeps them on the phone). `hintSeen` is the one-time tip about the heart.
type State = { ids: string[]; hintSeen: boolean };
let state: State = { ids: [], hintSeen: false };
const listeners = new Set<() => void>();
const publish = (change: Partial<State>) => {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
};
export const markShopHintSeen = () => publish({ hintSeen: true });
export const toggleSavedShop = (id: string) => {
  const has = state.ids.includes(id);
  publish({ ids: has ? state.ids.filter((x) => x !== id) : [id, ...state.ids], hintSeen: true });
  return !has;
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const read = () => state;
export const useSavedShops = () => useSyncExternalStore(subscribe, read, read);
