import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PRESET, HOME_PRESETS, TILE_INFO, moveTile, type HomeLook, type HomePresetId, type HomeSize, type HomeTile, type HomeTileId } from '../constants/homeLayout';

// The garage's own Home layout, kept on the phone; the backend will keep it per garage.
const KEY = 'og.garage.homeLayout.v2';
type State = { look: HomeLook; /** The preset last chosen: what "reset" goes back to. */ base?: HomePresetId; mine?: HomeTile[]; /** The first-use question has been answered. */ asked: boolean };
const START: State = { look: DEFAULT_PRESET, asked: false };
const valid = (tiles: unknown): tiles is HomeTile[] => Array.isArray(tiles) && tiles.every((x: HomeTile) => TILE_INFO[x?.id] && ['11', '21', '12', '22'].includes(x.size));
const parse = (raw: string | null): State => {
  try {
    const v = raw ? (JSON.parse(raw) as State) : null;
    if (!v) return START;
    const mine = valid(v.mine) ? v.mine : undefined;
    const look: HomeLook = v.look === 'mine' ? (mine ? 'mine' : DEFAULT_PRESET) : HOME_PRESETS[v.look] ? v.look : DEFAULT_PRESET;
    return { look, base: v.base && HOME_PRESETS[v.base] ? v.base : undefined, mine, asked: !!v.asked };
  } catch {
    return START; // an unreadable saved layout starts again
  }
};

type Ctx = {
  look: HomeLook;
  tiles: HomeTile[];
  hasMine: boolean;
  /** True on first use, once storage has been read: ask what kind of garage this is. */
  askKind: boolean;
  editing: boolean;
  setEditing: (on: boolean) => void;
  choose: (look: HomeLook) => void;
  move: (i: number, d: -1 | 1) => void;
  setSize: (i: number, size: HomeSize) => void;
  remove: (i: number) => void;
  add: (id: HomeTileId) => void;
  /** Back to the last chosen preset's own boxes. */
  reset: () => void;
  /** The layout as it is now; calling the result puts it back (undo). */
  snapshot: () => () => void;
  missing: HomeTileId[];
};
const C = createContext<Ctx | null>(null);

export const HomeLayoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState(START);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => setState(parse(raw)))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);
  const set = useCallback((next: State) => {
    setState(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);
  const value = useMemo<Ctx>(() => {
    const tiles = state.look === 'mine' ? state.mine ?? [] : HOME_PRESETS[state.look as HomePresetId].tiles;
    // Any change to the tiles becomes the garage's own arrangement.
    const edit = (next: HomeTile[]) => set({ ...state, look: 'mine', mine: next });
    return {
      look: state.look,
      tiles,
      hasMine: !!state.mine,
      askKind: ready && !state.asked,
      editing,
      setEditing,
      choose: (look) => set({ ...state, look, base: look === 'mine' ? state.base : look, asked: true }),
      move: (i, d) => edit(moveTile(tiles, i, d)),
      setSize: (i, size) => edit(tiles.map((t, k) => (k === i ? { ...t, size } : t))),
      remove: (i) => edit(tiles.filter((_, k) => k !== i)),
      add: (id) => edit([...tiles, { id, size: '11' }]),
      reset: () => set({ ...state, look: state.base ?? DEFAULT_PRESET }),
      snapshot: () => () => set(state),
      missing: (Object.keys(TILE_INFO) as HomeTileId[]).filter((id) => !tiles.some((t) => t.id === id)),
    };
  }, [state, ready, editing, set]);
  return <C.Provider value={value}>{children}</C.Provider>;
};

export const useHomeLayout = () => {
  const c = useContext(C);
  if (!c) throw new Error('useHomeLayout outside HomeLayoutProvider');
  return c;
};
