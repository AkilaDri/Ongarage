import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGarage } from './GarageContext';
import { DEFAULT_PRESET, HOME_PRESETS, TILE_INFO, moveTile, type HomeLook, type HomePresetId, type HomeSize, type HomeTile, type HomeTileId } from '../constants/homeLayout';

// The garage's own Home layout, kept on the phone; the backend will keep it per garage.
const KEY = 'og.garage.homeLayout.v2';
type State = { look: HomeLook; /** The preset last chosen: what "reset" goes back to. */ base?: HomePresetId; mine?: HomeTile[]; /** Whether the owner gives whole jobs to others; undefined until asked. It is kept apart from the layout. */ delegates?: boolean; /** The day "take SOS?" was last answered with no. */ noSosDay?: string };
const START: State = { look: DEFAULT_PRESET };
const valid = (tiles: unknown): tiles is HomeTile[] => Array.isArray(tiles) && tiles.every((x: HomeTile) => TILE_INFO[x?.id] && ['11', '21', '12', '22'].includes(x.size));
const parse = (raw: string | null): State => {
  try {
    const v = raw ? (JSON.parse(raw) as State) : null;
    if (!v) return START;
    const mine = valid(v.mine) ? v.mine : undefined;
    const look: HomeLook = v.look === 'mine' ? (mine ? 'mine' : DEFAULT_PRESET) : HOME_PRESETS[v.look] ? v.look : DEFAULT_PRESET;
    return { look, base: v.base && HOME_PRESETS[v.base] ? v.base : undefined, mine, delegates: typeof v.delegates === 'boolean' ? v.delegates : undefined, noSosDay: typeof v.noSosDay === 'string' ? v.noSosDay : undefined };
  } catch {
    return START; // an unreadable saved layout starts again
  }
};

type Ctx = {
  look: HomeLook;
  tiles: HomeTile[];
  hasMine: boolean;
  /** True once storage has been read and the question is unanswered: ask what kind of garage this is. */
  askKind: boolean;
  delegates: boolean;
  setKind: (delegates: boolean) => void;
  /** "Take SOS?" was already answered with no today. */
  sosAskDone: boolean;
  dismissSosAsk: () => void;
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
  // SOS follows the chosen kind: a one-person garage is never asked who goes.
  const { setOwnerOnly } = useGarage();
  useEffect(() => setOwnerOnly(state.delegates === false), [state.delegates, setOwnerOnly]);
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
      askKind: ready && state.delegates === undefined,
      delegates: !!state.delegates,
      setKind: (delegates) => {
        const base: HomePresetId = delegates ? 'team' : 'solo';
        set({ ...state, delegates, base, look: state.look === 'mine' ? 'mine' : base });
      },
      sosAskDone: state.noSosDay === new Date().toDateString(),
      dismissSosAsk: () => set({ ...state, noSosDay: new Date().toDateString() }),
      editing,
      setEditing,
      // Choosing a preset also answers the question, so the kind can be changed later.
      choose: (look) => set(look === 'mine' ? { ...state, look } : { ...state, look, base: look, delegates: look === 'team' }),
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
