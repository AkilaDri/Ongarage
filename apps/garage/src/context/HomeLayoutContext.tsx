import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEFAULT_PRESET, HOME_PRESETS, TILE_INFO, moveTile, nextSize, type HomePresetId, type HomeTile, type HomeTileId } from '../constants/homeLayout';

// The garage's own Home layout. Kept for the session (and in the browser's storage on the web); the backend will keep it per garage.
const KEY = 'og.garage.homeLayout';
const load = (): { preset: HomePresetId; tiles: HomeTile[] } => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (raw) {
      const v = JSON.parse(raw);
      if (v && HOME_PRESETS[v.preset as HomePresetId] && Array.isArray(v.tiles) && v.tiles.every((x: HomeTile) => TILE_INFO[x.id] && ['11', '21', '12', '22'].includes(x.size))) return v;
    }
  } catch {
    // an unreadable saved layout falls back to the preset
  }
  return { preset: DEFAULT_PRESET, tiles: HOME_PRESETS[DEFAULT_PRESET].tiles };
};
const save = (v: { preset: HomePresetId; tiles: HomeTile[] }) => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    // storage may be unavailable
  }
};

type Ctx = {
  preset: HomePresetId;
  tiles: HomeTile[];
  editing: boolean;
  setEditing: (on: boolean) => void;
  choosePreset: (p: HomePresetId) => void;
  move: (i: number, d: -1 | 1) => void;
  resize: (i: number) => void;
  remove: (i: number) => void;
  add: (id: HomeTileId) => void;
  missing: HomeTileId[];
};
const C = createContext<Ctx | null>(null);

export const HomeLayoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState(load);
  const [editing, setEditing] = useState(false);
  const set = useCallback((next: { preset: HomePresetId; tiles: HomeTile[] }) => {
    setState(next);
    save(next);
  }, []);
  const value = useMemo<Ctx>(
    () => ({
      preset: state.preset,
      tiles: state.tiles,
      editing,
      setEditing,
      choosePreset: (p) => set({ preset: p, tiles: HOME_PRESETS[p].tiles }),
      move: (i, d) => set({ ...state, tiles: moveTile(state.tiles, i, d) }),
      resize: (i) => set({ ...state, tiles: state.tiles.map((t, k) => (k === i ? { ...t, size: nextSize(t.size) } : t)) }),
      remove: (i) => set({ ...state, tiles: state.tiles.filter((_, k) => k !== i) }),
      add: (id) => set({ ...state, tiles: [...state.tiles, { id, size: '11' }] }),
      missing: (Object.keys(TILE_INFO) as HomeTileId[]).filter((id) => !state.tiles.some((t) => t.id === id)),
    }),
    [state, editing, set]
  );
  return <C.Provider value={value}>{children}</C.Provider>;
};

export const useHomeLayout = () => {
  const c = useContext(C);
  if (!c) throw new Error('useHomeLayout outside HomeLayoutProvider');
  return c;
};
